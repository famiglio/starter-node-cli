/**
 * @file Parses command-line arguments and runs the starter CLI without
 * side effects on import.
 */

import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

/**
 * Writable stream interface used by the CLI for output and errors.
 */
export interface WritableOutput {
  /**
   * Writes a text chunk to the output stream.
   * @param chunk The text to write.
   */
  write(chunk: string): unknown;
}

/**
 * Output streams injected into the CLI runner.
 */
export interface CliIo {
  /**
   * Standard output stream for normal CLI messages.
   */
  stdout: WritableOutput;
  /**
   * Standard error stream for error messages.
   */
  stderr: WritableOutput;
}

/**
 * Parsed action selected from command-line arguments.
 */
export type CliAction =
  | { kind: 'help' }
  | { kind: 'version' }
  | { kind: 'greet'; name: string; greeting: string; isUppercase: boolean };

/**
 * Usage message printed when `--help` or `-h` is passed.
 */
export const HELP_TEXT: string = [
  'Usage: my-cli [options] [name]',
  '',
  'Greet a user from the command line.',
  '',
  'Options:',
  '  -g, --greeting <text>  Greeting word to use (default: "Hello")',
  '  -u, --uppercase        Print the greeting in uppercase',
  '  -v, --version          Show the CLI version',
  '  -h, --help             Show this help message',
].join('\n');

/**
 * Formats a greeting for the supplied name.
 * @param name Target name to greet.
 * @param greeting Greeting word to prepend.
 * @param isUppercase Whether to convert the result to uppercase.
 * @returns The formatted greeting line.
 */
export function formatGreeting(
  name: string,
  greeting = 'Hello',
  isUppercase = false,
): string {
  const message = `${greeting}, ${name}!`;
  return isUppercase ? message.toUpperCase() : message;
}

/**
 * Reads the package version from the repository `package.json`.
 * @returns The semantic version string declared in `package.json`.
 */
export function readPackageVersion(): string {
  const packageUrl = new URL('../package.json', import.meta.url);
  let raw: string;
  try {
    raw = readFileSync(packageUrl, 'utf8');
  } catch (error: unknown) {
    throw new Error('Could not read package.json', { cause: error });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error: unknown) {
    throw new Error('Could not parse package.json', { cause: error });
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('version' in parsed) ||
    typeof parsed.version !== 'string' ||
    parsed.version.length === 0
  ) {
    throw new Error('package.json is missing a valid version string');
  }

  return parsed.version;
}

/**
 * Parses and validates CLI arguments into a typed action.
 * @param args Command-line arguments excluding `node` and the script path.
 * @returns The parsed CLI action.
 */
export function parseCliArgs(args: readonly string[]): CliAction {
  let parsed: ReturnType<typeof parseArgs>;
  try {
    parsed = parseArgs({
      args: [...args],
      allowPositionals: true,
      strict: true,
      options: {
        help: { type: 'boolean', short: 'h', default: false },
        version: { type: 'boolean', short: 'v', default: false },
        greeting: { type: 'string', short: 'g' },
        uppercase: { type: 'boolean', short: 'u', default: false },
      },
    });
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid arguments: ${detail}`, { cause: error });
  }

  if (parsed.values['help'] === true) {
    return { kind: 'help' };
  }

  if (parsed.values['version'] === true) {
    return { kind: 'version' };
  }

  if (parsed.positionals.length > 1) {
    const extra = parsed.positionals.slice(1).join(' ');
    throw new Error(`Unexpected positional argument: ${extra}`);
  }

  const rawGreeting = parsed.values['greeting'];
  let greeting = 'Hello';
  if (typeof rawGreeting === 'string') {
    const trimmed = rawGreeting.trim();
    if (trimmed.length === 0) {
      throw new Error('Option --greeting must not be empty');
    }
    greeting = trimmed;
  }

  const name = parsed.positionals[0] ?? 'world';
  const isUppercase = parsed.values['uppercase'] === true;

  return { kind: 'greet', name, greeting, isUppercase };
}

/**
 * Runs the CLI with the given arguments and output streams.
 * @param args Command-line arguments excluding `node` and the script path.
 * @param io Output streams for stdout and stderr.
 * @returns Exit code (`0` on success, `1` on error).
 */
export function runCli(args: readonly string[], io?: CliIo): number {
  const streams: CliIo = io ?? {
    stdout: process.stdout,
    stderr: process.stderr,
  };

  try {
    const action = parseCliArgs(args);

    switch (action.kind) {
      case 'help': {
        streams.stdout.write(`${HELP_TEXT}\n`);
        return 0;
      }
      case 'version': {
        streams.stdout.write(`${readPackageVersion()}\n`);
        return 0;
      }
      case 'greet': {
        const line = formatGreeting(
          action.name,
          action.greeting,
          action.isUppercase,
        );
        streams.stdout.write(`${line}\n`);
        return 0;
      }
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    streams.stderr.write(`Error: ${message}\n`);
    return 1;
  }
}
