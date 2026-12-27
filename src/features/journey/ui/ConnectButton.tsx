import { useState } from 'react';
import { Button } from '../../../design-system/Button';
import { Icon } from '../../../design-system/Icon';
import { activityDoc, useActivity, useBusy } from '../../activity/store';
import { AccountsDrawer } from '../../activity/ui/AccountsDrawer';

/** Opens the coding accounts. It says so when none is connected, and when one needs a look. */
export function ConnectButton() {
  const [open, setOpen] = useState(false);
  const { accounts } = useActivity();
  const busy = useBusy().length > 0;
  const ready = activityDoc.useStatus() === 'ready';
  const text = !accounts.length ? 'Connect GitHub, LeetCode and more' : busy ? 'Reading…' : accounts.some((a) => a.problem) ? 'Accounts need a look' : 'Coding accounts';
  if (!ready) return null; // nothing to connect to without the app server
  return (
    <>
      <Button variant={accounts.length ? 'secondary' : 'primary'} onClick={() => setOpen(true)}><Icon name="link" size={15} />{text}</Button>
      <AccountsDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}
