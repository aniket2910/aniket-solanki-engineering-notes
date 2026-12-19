import { useRef, useState } from 'react';
import { Button } from '../../../design-system/Button';
import { exportProgress, importProgress } from '../progress/actions';
import { today } from '../progress/dates';

/** Progress lives in this browser; a JSON file moves it to another one. V1 backups import too. */
export function BackupButtons() {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportProgress()], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `dsa-progress-${today()}.json` });
    a.click();
    URL.revokeObjectURL(url);
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setMessage(importProgress(await file.text()) ? 'Backup restored.' : 'That file is not a progress backup.');
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="ghost" onClick={download}>
        Export backup
      </Button>
      <Button variant="ghost" onClick={() => input.current?.click()}>
        Import backup
      </Button>
      <input ref={input} type="file" accept="application/json" hidden onChange={(e) => upload(e.target.files?.[0])} />
      {message && <span className="text-xs text-ink-3">{message}</span>}
    </div>
  );
}
