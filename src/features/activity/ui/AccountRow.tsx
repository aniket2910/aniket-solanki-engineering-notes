import { useState } from 'react';
import { Button } from '../../../design-system/Button';
import { TextInput } from '../../../design-system/form/Field';
import { IconButton } from '../../../design-system/IconButton';
import { readUser, SITE } from '../model/sites';
import { disconnect } from '../model/state';
import type { Account, Site } from '../model/types';
import { activityDoc, addAccount, sync, useBusy } from '../store';

const ago = (iso: string) => {
  const min = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  return min < 1 ? 'just now' : min < 60 ? `${min} min ago` : min < 1440 ? `${Math.round(min / 60)} h ago` : `${Math.round(min / 1440)} days ago`;
};

/** One site: type a username to connect it, or see when it was last read. */
export function AccountRow({ site, account, guess }: { site: Site; account?: Account; guess: string }) {
  const [text, setText] = useState(guess);
  const [problem, setProblem] = useState('');
  const busy = useBusy().includes(site);
  const { label, shares } = SITE[site];

  const add = async () => {
    setProblem('');
    try {
      await addAccount(site, readUser(site, text));
    } catch (err) {
      setProblem(err instanceof Error ? err.message : 'It could not be connected.');
    }
  };
  const remove = () => window.confirm(`Remove ${label} and everything read from it? Your ${label} account is not changed.`) && activityDoc.update(disconnect(site));

  return (
    <li className="flex flex-col gap-3 border-b border-line py-5 first:pt-0 last:border-0">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-ink">{label}</h3>
          <p className="text-sm text-ink-3">{account ? `${account.user} · ${busy ? 'reading…' : account.syncedAt ? `read ${ago(account.syncedAt)}` : 'not read yet'}` : shares}</p>
        </div>
        {account && (
          <div className="flex shrink-0 gap-1">
            <IconButton icon="reset" label={`Read ${label} again`} disabled={busy} onClick={() => void sync(account)} />
            <IconButton icon="trash" label={`Remove ${label}`} disabled={busy} onClick={remove} />
          </div>
        )}
      </div>
      {!account && (
        <div className="flex gap-2">
          <TextInput aria-label={`${label} username`} placeholder="Username or profile link" autoCapitalize="none" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), text.trim() && !busy && void add())} />
          <Button variant="primary" className="shrink-0" disabled={busy || !text.trim()} onClick={() => void add()}>{busy ? 'Reading…' : 'Connect'}</Button>
        </div>
      )}
      {(problem || account?.problem) && <p role="alert" className="text-sm text-danger">{problem || `Last try: ${account?.problem} What was read before is still here.`}</p>}
    </li>
  );
}
