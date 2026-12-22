import { SignIn } from '@clerk/nextjs';
import Link from 'next/link';
import AlreadyIn from '@/components/AlreadyIn';

export default function Page() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexWrap: 'wrap', background: '#fff' }}>
      <div className="dots" style={{ flex: '1 1 480px', minWidth: 0, background: 'var(--hot-soft)', padding: '48px 6%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 28 }}>
        <Link href="/"><img src="/img/logo.png" alt="Totally Teens home" style={{ height: 76 }} /></Link>
        <h1 className="display" style={{ fontSize: 56, lineHeight: 1, color: 'var(--pink)' }}>Welcome <span className="script" style={{ color: 'var(--navy)' }}>back!</span></h1>
        <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6, color: 'var(--ink2)', maxWidth: 460 }}>Parents, staff and applicants all log in here. Enter your email and we&apos;ll send you a 6-digit code. No password to remember.</p>
        <img src="/img/g1.jpg" alt="The whole camp together" style={{ width: '100%', maxWidth: 560, borderRadius: 24, border: '8px solid #fff', boxShadow: '0 20px 40px rgba(31,42,107,.16)' }} />
      </div>
      <div style={{ flex: '1 1 440px', minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <AlreadyIn><SignIn
          routing="path" path="/sign-in" forceRedirectUrl="/go" signUpForceRedirectUrl="/go"
          appearance={{
            variables: { colorPrimary: '#E5177E', fontFamily: 'Raleway, sans-serif', borderRadius: '14px', fontSize: '15px' },
            elements: { card: { boxShadow: '0 16px 40px rgba(31,42,107,.12)', border: '1px solid #E6E9F4' }, headerTitle: { fontFamily: 'Lilita One, sans-serif', fontWeight: 400, fontSize: '28px', color: '#27378F' }, formButtonPrimary: { borderRadius: '999px', fontWeight: 700, textTransform: 'none' } },
          }}
        /></AlreadyIn>
      </div>
    </div>
  );
}
