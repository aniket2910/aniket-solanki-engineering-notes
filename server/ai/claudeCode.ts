// Claude Code in headless mode, on your Claude subscription: no API key needed if you are logged in.
// It runs in a temp folder with only the web tools (or none), no MCP servers and no saved session.

import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { AiError, jsonIn, type Ask, type Provider } from './provider.ts';

const LOGGED_OUT = 'Claude Code is not logged in on this machine. Run "claude auth login" once in a terminal, then try again.';

type Result = { is_error?: boolean; result?: string; structured_output?: unknown };

function run(args: string[], input: string, signal?: AbortSignal, timeout = 6 * 60_000): Promise<string> {
  // Without ANTHROPIC_API_KEY, the CLI uses your subscription login instead of API billing.
  const { ANTHROPIC_API_KEY: _drop, ...env } = process.env;
  return new Promise((resolve, reject) => {
    const child = spawn('claude', args, { cwd: tmpdir(), env, stdio: ['pipe', 'pipe', 'pipe'], timeout, signal });
    let out = '';
    let err = '';
    child.stdout.on('data', (c: Buffer) => (out += c.toString()));
    child.stderr.on('data', (c: Buffer) => (err += c.toString()));
    child.on('error', (e) => reject(new AiError(`Could not start Claude Code (${e.message}). Is the claude command installed?`)));
    child.on('close', (code) => (code === 0 || out ? resolve(out) : reject(new AiError(err.trim().slice(0, 300) || `Claude Code exited with ${code}`))));
    child.stdin.end(input);
  });
}

export function claudeCodeProvider(model: string): Provider {
  return {
    by: `claude-code${model ? ` · ${model}` : ''}`,
    web: true,
    async ask({ system, prompt, schema, web, signal, timeoutMs }: Ask) {
      const tools = web ? ['WebSearch', 'WebFetch'] : [''];
      const args = ['-p', '--output-format', 'json', '--json-schema', JSON.stringify(schema), '--system-prompt', system, '--strict-mcp-config', '--no-session-persistence'];
      if (model) args.push('--model', model);
      if (web) args.push('--allowedTools', ...tools);
      args.push('--tools', ...tools);
      const raw = await run(args, prompt, signal, timeoutMs);
      let r: Result;
      try {
        r = JSON.parse(raw) as Result;
      } catch {
        throw new AiError(`Claude Code replied with something unexpected: ${raw.slice(0, 200)}`);
      }
      if (r.is_error) throw new AiError(/not logged in|\/login/i.test(r.result ?? '') ? LOGGED_OUT : (r.result ?? 'Claude Code reported an error.'));
      return { data: r.structured_output ?? jsonIn(r.result ?? ''), sources: [] };
    },
  };
}
