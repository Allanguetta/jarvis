import { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { createStorage, StorageService } from '../services/storage.js';

declare module 'fastify' {
  interface FastifyInstance {
    storage: StorageService;
  }
}

async function storagePlugin(fastify: FastifyInstance) {
  const storage = createStorage();
  fastify.decorate('storage', storage);
  fastify.log.info(`Storage initialized: ${storage.constructor.name}`);
}

export default fp(storagePlugin);
