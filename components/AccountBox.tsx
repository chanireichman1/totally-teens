'use client';
import { useClerk, useUser } from '@clerk/nextjs';

/** Shows who is logged in, with a clear Log out button. */
export default function AccountBox({ dark }: { dark?: boolean }) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const email = user?.primaryEmailAddress?.emailAddress;
  if (!user) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
      <span style={{ color: dark ? '#A9B1D9' : 'var(--muted)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={email}>{email}</span>
      <button type="button" onClick={() => signOut({ redirectUrl: '/' })} className={dark ? 'side-link' : 'btn btn-ghost btn-sm'} style={dark ? { background: 'rgba(255,255,255,.08)', border: 0, cursor: 'pointer', font: 'inherit', fontSize: 13 } : undefined}>Log out</button>
    </div>
  );
}
