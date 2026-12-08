import type { UserConfig } from '@commitlint/types';

const config: UserConfig = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      [
        'app',
        'chat',
        'docs-api',
        'pdf',
        'chunker',
        'db',
        'ollama',
        'llm',
        'ui',
        'deps',
        'readme',
        'spec',
      ],
    ],
    'subject-case': [2, 'always', 'lower-case'],
  },
};

export default config;
