import { writeFile, readFile, unlink, mkdir } from 'fs/promises';
import { resolve } from 'path';
import { env } from '../config/env.js';

export interface StorageService {
  upload(key: string, buffer: Buffer, contentType: string): Promise<string>;
  download(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
  getUrl(key: string): string;
}

/**
 * Cloudflare R2 storage (S3-compatible).
 */
class R2Storage implements StorageService {
  private client: any;
  private bucket: string;
  private publicUrl: string;

  constructor() {
    this.bucket = env.R2_BUCKET_NAME;
    this.publicUrl = env.R2_PUBLIC_URL;
  }

  private async getClient() {
    if (!this.client) {
      const { S3Client } = await import('@aws-sdk/client-s3');
      this.client = new S3Client({
        region: 'auto',
        endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: env.R2_ACCESS_KEY_ID,
          secretAccessKey: env.R2_SECRET_ACCESS_KEY,
        },
      });
    }
    return this.client;
  }

  async upload(key: string, buffer: Buffer, contentType: string): Promise<string> {
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await this.getClient();
    await client.send(new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    }));
    return this.getUrl(key);
  }

  async download(key: string): Promise<Buffer> {
    const { GetObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await this.getClient();
    const response = await client.send(new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    }));
    const chunks: Uint8Array[] = [];
    for await (const chunk of response.Body) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }

  async delete(key: string): Promise<void> {
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await this.getClient();
    await client.send(new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: key,
    }));
  }

  getUrl(key: string): string {
    if (this.publicUrl) return `${this.publicUrl}/${key}`;
    return `https://${this.bucket}.${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${key}`;
  }
}

/**
 * Local disk storage (fallback when R2 is not configured).
 */
class LocalStorage implements StorageService {
  private baseDir: string;

  constructor() {
    this.baseDir = resolve(process.cwd(), 'uploads');
  }

  async upload(key: string, buffer: Buffer, _contentType: string): Promise<string> {
    const filePath = resolve(this.baseDir, key);
    const dir = resolve(filePath, '..');
    await mkdir(dir, { recursive: true });
    await writeFile(filePath, buffer);
    return filePath;
  }

  async download(key: string): Promise<Buffer> {
    const filePath = resolve(this.baseDir, key);
    return readFile(filePath);
  }

  async delete(key: string): Promise<void> {
    const filePath = resolve(this.baseDir, key);
    try {
      await unlink(filePath);
    } catch {
      // File may not exist
    }
  }

  getUrl(key: string): string {
    return resolve(this.baseDir, key);
  }
}

/**
 * Create the appropriate storage service based on configuration.
 */
export function createStorage(): StorageService {
  if (env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY) {
    return new R2Storage();
  }
  return new LocalStorage();
}
