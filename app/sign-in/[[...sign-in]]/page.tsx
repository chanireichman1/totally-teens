import { SignIn } from '@clerk/nextjs';
import Link from 'next/link';

export default function Page() {
  return (
    <div className="page" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 24, padding: 24 }}>
      <Link href="/"><img src="/img/logo.png" alt="Totally Teens home" style={{ height: 72 }} /></Link>
      <p style={{ margin: 0, fontSize: 17, color: 'var(--ink2)', textAlign: 'center', maxWidth: 420 }}>Enter your email. We'll send you a code — no password needed.</p>
      <SignIn routing="path" path="/sign-in" forceRedirectUrl="/go" signUpForceRedirectUrl="/go" />
    </div>
  );
}
