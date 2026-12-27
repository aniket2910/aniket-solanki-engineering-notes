import { Drawer } from '../../../design-system/Drawer';
import { useTracker } from '../../tracker/store/useTracker';
import { SITE, SITES } from '../model/sites';
import { useActivity } from '../store';
import { AccountRow } from './AccountRow';

/** Connect the places you write code. Only public profiles are read, so no password or key is asked for. */
export function AccountsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { accounts } = useActivity();
  const links = useTracker().data.profile.links;
  const guess = (site: (typeof SITES)[number]) => links.map((l) => SITE[site].link.exec(l.url)?.[1]).find(Boolean) ?? '';
  return (
    <Drawer open={open} title="Your coding accounts" onClose={onClose}>
      <p className="text-sm text-ink-3">Add your username and each day you practise or push code joins your journey and your streak. Only your public profile is read, so there is no password. It is saved in your own database and read again every few hours while the app is open.</p>
      <ul>{SITES.map((site) => <AccountRow key={site} site={site} account={accounts.find((a) => a.site === site)} guess={guess(site)} />)}</ul>
    </Drawer>
  );
}
