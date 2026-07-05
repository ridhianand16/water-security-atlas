/**
 * env.ts — load the git-ignored `.env` at repo root, once, at startup.
 *
 * Side-effect module: import it before anything reads process.env. Uses Node's built-in
 * `process.loadEnvFile` (no dependency). An explicitly-exported variable wins over the
 * file, so `KEY=… npm run pipeline` still overrides `.env`. The `.env` file holds secrets
 * (the data.gov.in API key) and is git-ignored — it is never committed (technology.md §13).
 *
 * This is what lets a future session run `npm run pipeline` with no manual export.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { API_KEY_ENV, REPO_ROOT } from './canon.ts';

const envPath = join(REPO_ROOT, '.env');
if (!process.env[API_KEY_ENV] && existsSync(envPath)) {
  try {
    process.loadEnvFile(envPath);
  } catch {
    // Malformed .env — leave process.env as-is; Stage 0 will report a clear missing-key error.
  }
}
