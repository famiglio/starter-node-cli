/**
 * @file Tests the starter CLI argument parsing, formatting, and runner behavior.
 */

import { describe, expect, it } from 'vitest';

import {
  formatGreeting,
  HELP_TEXT,
  parseCliArgs,
  readPackageVersion,
  runCli,
} from '../src/cli.js';

/**
 * Creates in-memory stdout and stderr buffers for testing `runCli`.
 */
function createBufferIo() {
  let stdout = '';
  let stderr = '';

  return {
    io: {
      stdout: {
        write(chunk: string): void {
          stdout += chunk;
        },
      },
      stderr: {
        write(chunk: string): void {
          stderr += chunk;
        },
      },
    },
    readStdout: () => stdout,
    readStderr: () => stderr,
  };
}

describe('formatGreeting', () => {
  it('returns the default greeting for the supplied name', () => {
    expect(formatGreeting('Ada')).toBe('Hello, Ada!');
  });

  it('supports a custom greeting and uppercase formatting', () => {
    expect(formatGreeting('Ada', 'Hi', true)).toBe('HI, ADA!');
  });

  it('preserves whitespace and accepts an empty name', () => {
    expect(formatGreeting(' Ada ')).toBe('Hello,  Ada !');
    expect(formatGreeting('')).toBe('Hello, !');
  });
});

describe('parseCliArgs', () => {
  it('defaults to greeting world when no arguments are passed', () => {
    expect(parseCliArgs([])).toEqual({
      kind: 'greet',
      name: 'world',
      greeting: 'Hello',
      isUppercase: false,
    });
  });

  it('parses positional name and short or long flags', () => {
    expect(parseCliArgs(['Ada', '-g', 'Hey', '-u'])).toEqual({
      kind: 'greet',
      name: 'Ada',
      greeting: 'Hey',
      isUppercase: true,
    });

    expect(
      parseCliArgs(['--greeting', 'Welcome', '--uppercase', 'Grace']),
    ).toEqual({
      kind: 'greet',
      name: 'Grace',
      greeting: 'Welcome',
      isUppercase: true,
    });
  });

  it('returns help and version actions when requested', () => {
    expect(parseCliArgs(['--help'])).toEqual({ kind: 'help' });
    expect(parseCliArgs(['-h'])).toEqual({ kind: 'help' });
    expect(parseCliArgs(['--version'])).toEqual({ kind: 'version' });
    expect(parseCliArgs(['-v'])).toEqual({ kind: 'version' });
  });

  it('rejects unknown options, extra positionals, and blank greetings', () => {
    expect(() => parseCliArgs(['--unknown'])).toThrow('Invalid arguments:');
    expect(() => parseCliArgs(['Ada', 'Grace'])).toThrow(
      'Unexpected positional argument: Grace',
    );
    expect(() => parseCliArgs(['--greeting', ' '.repeat(3)])).toThrow(
      'Option --greeting must not be empty',
    );
  });
});

describe('readPackageVersion', () => {
  it('reads the semantic version from package.json', () => {
    expect(readPackageVersion()).toBe('0.0.0');
  });
});

describe('runCli', () => {
  it('prints help text and returns 0 for --help', () => {
    const buffers = createBufferIo();
    const exitCode = runCli(['--help'], buffers.io);

    expect(exitCode).toBe(0);
    expect(buffers.readStdout()).toBe(`${HELP_TEXT}\n`);
    expect(buffers.readStderr()).toBe('');
  });

  it('prints the package version and returns 0 for --version', () => {
    const buffers = createBufferIo();
    const exitCode = runCli(['--version'], buffers.io);

    expect(exitCode).toBe(0);
    expect(buffers.readStdout()).toBe('0.0.0\n');
    expect(buffers.readStderr()).toBe('');
  });

  it('prints the formatted greeting and returns 0 for greet mode', () => {
    const buffers = createBufferIo();
    const exitCode = runCli(
      ['Ada', '--greeting', 'Hi', '--uppercase'],
      buffers.io,
    );

    expect(exitCode).toBe(0);
    expect(buffers.readStdout()).toBe('HI, ADA!\n');
    expect(buffers.readStderr()).toBe('');
  });

  it('writes the error message to stderr and returns 1 on invalid input', () => {
    const buffers = createBufferIo();
    const exitCode = runCli(['--unknown'], buffers.io);

    expect(exitCode).toBe(1);
    expect(buffers.readStdout()).toBe('');
    expect(buffers.readStderr()).toMatch(/^Error: Invalid arguments:/);
  });
});
