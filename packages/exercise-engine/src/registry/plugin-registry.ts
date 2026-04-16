import type { ExercisePlugin } from '../types/plugin.js';
import type { ExerciseType } from '../types/exercise.js';

const registry = new Map<string, ExercisePlugin<unknown, unknown>>();

export function registerPlugin<TConfig, TAnswer>(
  plugin: ExercisePlugin<TConfig, TAnswer>,
): void {
  if (registry.has(plugin.type)) {
    console.warn(`[ExerciseEngine] Plugin "${plugin.type}" is already registered — overwriting.`);
  }
  registry.set(plugin.type, plugin as ExercisePlugin<unknown, unknown>);
}

export function resolvePlugin<TConfig = unknown, TAnswer = unknown>(
  type: string,
): ExercisePlugin<TConfig, TAnswer> {
  const plugin = registry.get(type);
  if (!plugin) {
    throw new Error(
      `[ExerciseEngine] No plugin registered for exercise type "${type}". ` +
        `Did you call registerDefaults() or registerPlugin()?`,
    );
  }
  return plugin as ExercisePlugin<TConfig, TAnswer>;
}

export function listRegisteredTypes(): ExerciseType[] {
  return Array.from(registry.keys()) as ExerciseType[];
}

export function isRegistered(type: string): boolean {
  return registry.has(type);
}

export function clearRegistry(): void {
  registry.clear();
}
