#!/usr/bin/env node
/**
 * @file Command-line entry point for the starter CLI. Writes to stdout and
 * stderr and sets `process.exitCode` when invoked directly.
 */

import { runCli } from './cli.js';

if (import.meta.main) {
  try {
    const exitCode = runCli(process.argv.slice(2));
    if (exitCode !== 0) {
      process.exitCode = exitCode;
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error: ${message}\n`);
    process.exitCode = 1;
  }
}
