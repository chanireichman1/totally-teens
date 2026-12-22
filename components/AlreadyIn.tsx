'use client';
import Link from 'next/link';
import { useClerk, useUser } from '@clerk/nextjs';

/** On the login page: if this browser is still logged in, say so instead of jumping straight in. */
export default function AlreadyIn({ children }: { children: React.ReactNode }) {
  const { isLoaded, user } = useUser();
  const { signOut } = useClerk();
  if (!isLoaded) return null;
  if (!user) return <>{children}</>;
  return (
    <div className="card" style={{ maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 14, textAlign: 'center', padding: 32 }}>
      <h2 className="display" style={{ margin: 0, fontWeight: 400, fontSize: 28, color: 'var(--navy)' }}>You&apos;re still logged in</h2>
      <p style={{ margin: 0, color: 'var(--ink2)' }}>This browser remembers <b>{user.primaryEmailAddress?.emailAddress}</b>.</p>
      <Link href="/go" className="btn btn-pink">Continue as this email</Link>
      <button type="button" className="btn btn-ghost" onClick={() => signOut({ redirectUrl: '/sign-in' })}>Log out and use a different email</button>
    </div>
  );
}
