import { describe, it, expect, beforeEach } from 'vitest';
import {
  registerPlugin,
  resolvePlugin,
  listRegisteredTypes,
  isRegistered,
  clearRegistry,
} from '../../registry/plugin-registry.js';
import { MultipleChoicePlugin } from '../../plugins/multiple-choice/index.js';

describe('PluginRegistry', () => {
  beforeEach(() => {
    clearRegistry();
  });

  it('registers and resolves a plugin', () => {
    registerPlugin(MultipleChoicePlugin);
    const resolved = resolvePlugin('multiple-choice');
    expect(resolved.type).toBe('multiple-choice');
  });

  it('lists registered types', () => {
    registerPlugin(MultipleChoicePlugin);
    expect(listRegisteredTypes()).toContain('multiple-choice');
  });

  it('returns false for unregistered type', () => {
    expect(isRegistered('nonexistent')).toBe(false);
  });

  it('returns true for registered type', () => {
    registerPlugin(MultipleChoicePlugin);
    expect(isRegistered('multiple-choice')).toBe(true);
  });

  it('throws for unregistered plugin resolution', () => {
    expect(() => resolvePlugin('unknown-type')).toThrow();
  });

  it('clears all registrations', () => {
    registerPlugin(MultipleChoicePlugin);
    clearRegistry();
    expect(listRegisteredTypes()).toHaveLength(0);
  });
});
