// Apps opened from Finder or the Dock get a bare PATH (/usr/bin:/bin:/usr/sbin:/sbin), so the
// `claude` CLI and `ollama` the AI features call would not be found. Ask your login shell for its PATH.

import { execFile } from 'node:child_process';

const MARK = '__ENGINEERING_NOTES_PATH__';

function shellPath(shell: string): Promise<string | undefined> {
  return new Promise((resolve) => {
    // Markers around the value, so anything your shell's startup files print is ignored.
    execFile(shell, ['-ilc', `printf '${MARK}%s${MARK}' "$PATH"`], { timeout: 5000 }, (err, stdout) => {
      resolve(err ? undefined : stdout.split(MARK)[1]);
    });
  });
}

/** Puts the login shell's PATH first, keeping what the app already had. On failure, changes nothing. */
export async function loadShellPath() {
  if (process.platform !== 'darwin') return;
  const found = await shellPath(process.env.SHELL || '/bin/zsh');
  if (!found) return;
  const parts = [...found.split(':'), ...(process.env.PATH ?? '').split(':')].filter(Boolean);
  process.env.PATH = [...new Set(parts)].join(':');
}
