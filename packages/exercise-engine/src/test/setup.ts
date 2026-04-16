import '@testing-library/jest-dom';
import { clearRegistry } from '../registry/plugin-registry.js';
import { registerDefaults } from '../registry/register-defaults.js';

// Re-register plugins before each test file to ensure a clean state
beforeAll(() => {
  clearRegistry();
  registerDefaults();
});
