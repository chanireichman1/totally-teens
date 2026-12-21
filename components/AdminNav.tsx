'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserButton } from '@clerk/nextjs';

const GROUPS: [string, [string, string][]][] = [
  ['', [['/admin', 'Overview']]],
  ['CAMPERS', [['/admin/registrations', 'Registrations'], ['/admin/families', 'Families'], ['/admin/payments', 'Payments']]],
  ['PLANNING', [['/admin/schedule', 'Schedule'], ['/admin/tasks', 'Tasks'], ['/admin/shopping', 'Shopping'], ['/admin/budget', 'Budget']]],
  ['TEAM & PARENTS', [['/admin/staff', 'Staff'], ['/admin/announcements', 'Announcements'], ['/admin/photos', 'Photos']]],
  ['', [['/admin/seasons', 'Seasons & settings']]],
];

export default function AdminNav({ season }: { season: string }) {
  const path = usePathname();
  return (
    <aside className="sidebar">
      <Link href="/"><img src="/img/logo.png" alt="Totally Teens home" style={{ height: 48 }} /></Link>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.2, color: '#A9B1D9' }}>ACTIVE SEASON<div style={{ fontSize: 15, letterSpacing: 0, color: '#fff', marginTop: 6 }}>{season}</div></div>
      <nav>
        {GROUPS.map(([g, items], i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {g && <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.2, color: '#7F88B8', margin: '10px 0 2px 12px' }}>{g}</span>}
            {items.map(([href, label]) => <Link key={href} href={href} className={path === href ? 'active' : ''}>{label}</Link>)}
          </div>
        ))}
        <a href="https://airtable.com/appKnI7HLOpDMlcfb" target="_blank" rel="noreferrer">Open Airtable ↗</a>
      </nav>
      <div style={{ marginTop: 'auto' }}><UserButton /></div>
    </aside>
  );
}
