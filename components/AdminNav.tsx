'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserButton } from '@clerk/nextjs';

const ITEMS = [
  ['/admin', 'Overview'], ['/admin/registrations', 'Registrations'], ['/admin/families', 'Families'], ['/admin/payments', 'Payments'], ['/admin/schedule', 'Schedule'], ['/admin/announcements', 'Announcements'],
  ['/admin/photos', 'Photos'], ['/admin/staff', 'Staff'], ['/admin/shopping', 'Shopping'], ['/admin/tasks', 'Tasks'], ['/admin/seasons', 'Seasons & settings'],
];

export default function AdminNav({ season }: { season: string }) {
  const path = usePathname();
  return (
    <aside className="sidebar">
      <Link href="/"><img src="/img/logo.png" alt="Totally Teens home" style={{ height: 48 }} /></Link>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.2, color: '#A9B1D9' }}>ACTIVE SEASON<div style={{ fontSize: 15, letterSpacing: 0, color: '#fff', marginTop: 6 }}>{season}</div></div>
      <nav>
        {ITEMS.map(([href, label]) => <Link key={href} href={href} className={path === href ? 'active' : ''}>{label}</Link>)}
        <a href="https://airtable.com/appKnI7HLOpDMlcfb" target="_blank" rel="noreferrer">Open Airtable ↗</a>
      </nav>
      <div style={{ marginTop: 'auto' }}><UserButton /></div>
    </aside>
  );
}
