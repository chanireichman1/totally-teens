'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import AccountBox from './AccountBox';

type Counts = { apps: number; pending: number; campers: number; staff: number; review: number; tasks: number };

export default function AdminNav({ season, counts }: { season: string; counts: Counts }) {
  const path = usePathname();
  const router = useRouter();
  const groups: [string, [string, string, number?, boolean?][]][] = [
    ['', [['/admin', 'Overview'], ['/admin/insights', 'Year over year']]],
    ['REGISTRATION', [['/admin/registrations', 'Applications', counts.pending, true], ['/admin/families', 'Families'], ['/admin/payments', 'Payments']]],
    ['CAMP', [['/admin/campers', 'Campers', counts.campers], ['/admin/staff', 'Staff', counts.staff]]],
    ['HIRING', [['/admin/staff/applications', 'Staff applications', counts.review, true]]],
    ['PLANNING', [['/admin/schedule', 'Schedule'], ['/admin/tasks', 'Tasks', counts.tasks], ['/admin/shopping', 'Shopping'], ['/admin/budget', 'Budget']]],
    ['PARENTS', [['/admin/announcements', 'Announcements'], ['/admin/photos', 'Photos']]],
  ];
  const isOn = (href: string) => href === '/admin' ? path === href : path === href || (path.startsWith(href + '/') && !(href === '/admin/staff' && path.startsWith('/admin/staff/applications')));
  return (
    <aside className="sidebar no-print">
      <Link href="/admin"><img src="/img/logo.png" alt="Totally Teens" style={{ height: 50 }} /></Link>
      <Link href="/admin/seasons" className="season-chip" title="Change season and settings">
        <span>SEASON</span><b>{season}</b><i>Switch ›</i>
      </Link>
      <form onSubmit={(e) => { e.preventDefault(); const q = new FormData(e.currentTarget).get('q'); router.push(`/admin/registrations?q=${encodeURIComponent(String(q || ''))}`); }}>
        <input name="q" className="side-search" placeholder="Find a camper or family…" aria-label="Search campers" />
      </form>
      <nav>
        {groups.map(([g, items], i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {g && <span className="side-group">{g}</span>}
            {items.map(([href, label, n, hot]) => (
              <Link key={href} href={href} className={isOn(href) ? 'active' : ''}>
                {label}{!!n && <span className={`badge${hot ? ' hot' : ''}`}>{n}</span>}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Link href="/admin/seasons" className={`side-link${path === '/admin/seasons' ? ' on' : ''}`}>⚙ Settings</Link>
        <a href="https://airtable.com/appKnI7HLOpDMlcfb" target="_blank" rel="noreferrer" className="side-link">Open Airtable ↗</a>
        <AccountBox dark />
      </div>
    </aside>
  );
}
