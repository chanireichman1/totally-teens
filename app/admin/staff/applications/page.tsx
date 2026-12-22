import Link from 'next/link';
import Avatar from '@/components/Avatar';
import PrintButton from '@/components/PrintButton';
import { SubmitButton } from '@/components/Feedback';
import { seasonStaff, STAFF_ROLES } from '@/lib/admin';
import { staffPhoto } from '@/lib/photos';
import { staffDecision } from '../../actions';
import { fmtDate } from '@/lib/format';

// Used while hiring: every staff application, newest decisions first.
export default async function StaffApplications({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const sp = await searchParams;
  const st = await seasonStaff();
  if (!st) return <h1 className="page-title">No active season</h1>;
  const show = sp.show || 'review';
  const order = ['Submitted', 'Under review', 'Accepted', 'Declined'];
  const filtered = st.rows.filter((r) => show === 'all' || (show === 'review' ? ['Submitted', 'Under review'].includes(r.app.fields.Status) : r.app.fields.Status === show))
    .sort((a, b) => order.indexOf(a.app.fields.Status) - order.indexOf(b.app.fields.Status));
  const n = (s: string) => st.rows.filter((r) => r.app.fields.Status === s).length;
  const tabs: [string, string, number][] = [['review', 'To review', st.toReview.length], ['Accepted', 'Accepted', n('Accepted')], ['Declined', 'Declined', n('Declined')], ['all', 'All', st.rows.length]];
  const sel = { padding: 7, borderRadius: 8, border: '1px solid var(--field)' } as const;

  return (
    <>
      <div className="ahead">
        <div><span className="script">Hiring</span><h1>Staff applications</h1><p>Accepting someone opens the staff portal for her. Giving her a bunk shows her to that bunk&apos;s parents.</p></div>
        <div className="acts no-print"><PrintButton label="Print applications" /></div>
      </div>
      <div className="tabs no-print" style={{ alignSelf: 'flex-start' }}>{tabs.map(([v, l, c]) => <a key={v} href={`?show=${v}`} className={show === v ? 'on' : ''}>{l} <span className="muted">{c}</span></a>)}</div>
      {filtered.length === 0 && <p className="card muted">{show === 'review' ? 'All caught up. No applications waiting.' : 'Nothing here.'} Staff apply at totally-teens.netlify.app/staff</p>}
      {filtered.map(({ app, person, bunk }) => {
        const f = app.fields, p = person?.fields || {};
        const pill = f.Status === 'Accepted' ? 'pill-green' : f.Status === 'Declined' ? 'pill-gray' : f.Status === 'Under review' ? 'pill-blue' : 'pill-pink';
        return (
          <section key={app.id} className="card" style={{ gap: 14 }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
              <Avatar name={p['Full Name']} photo={staffPhoto(p, 120)} size={58} />
              <div style={{ flex: 1, minWidth: 220 }}>
                <Link href={`/admin/staff/${person?.id}`} className="namelink" style={{ fontSize: 19 }}>{p['Full Name']}</Link>
                <p className="muted" style={{ margin: '3px 0 0', fontSize: 14 }}>Applied as <b style={{ color: 'var(--navy)' }}>{f.Position}</b>{p['School / Seminary'] ? ` · ${p['School / Seminary']}` : ''} · {p.Phone} · {p['Login Email']}{f['Submitted At'] ? ` · ${fmtDate(String(f['Submitted At']).slice(0, 10))}` : ''}</p>
                <div style={{ display: 'flex', gap: 4, marginTop: 6, flexWrap: 'wrap' }}>{(p['Good At'] || []).map((g: string) => <span key={g} className="chip pink">{g}</span>)}{f['Available All Dates'] === 'No' && <span className="pill pill-yellow" style={{ fontSize: 12 }}>Away: {f['Dates Away'] || 'some days'}</span>}</div>
              </div>
              <span className={`pill ${pill}`}>{f.Status}</span>
            </div>
            <div className="fgrid" style={{ fontSize: 14, lineHeight: 1.6 }}>
              <div><b style={{ fontSize: 12, letterSpacing: 1, color: 'var(--muted)' }}>EXPERIENCE</b><p style={{ margin: '2px 0 0' }}>{f.Experience || '—'}</p></div>
              <div><b style={{ fontSize: 12, letterSpacing: 1, color: 'var(--muted)' }}>WHY TOTALLY TEENS</b><p style={{ margin: '2px 0 0' }}>{f['Why Totally Teens'] || '—'}</p></div>
              <div className="span2"><b style={{ fontSize: 12, letterSpacing: 1, color: 'var(--muted)' }}>REFERENCES</b><p style={{ margin: '2px 0 0' }}>{f['Reference 1 Name and Phone'] || '—'} · {f['Reference 2 Name and Phone'] || '—'}</p></div>
            </div>
            <div className="no-print" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', borderTop: '1px solid #EEF0F7', paddingTop: 14 }}>
              <form action={staffDecision} style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                <input type="hidden" name="app" value={app.id} />
                <select name="position" defaultValue={f.Position} style={sel} aria-label="Role">{STAFF_ROLES.map((r) => <option key={r}>{r}</option>)}</select>
                <select name="bunk" defaultValue={bunk?.id || ''} style={sel} aria-label="Bunk"><option value="">No bunk</option>{st.bunks.map((b) => <option key={b.id} value={b.id}>{b.fields['Bunk Name']}</option>)}</select>
                {f.Status !== 'Accepted' && <SubmitButton className="btn btn-pink btn-sm" name="status" value="Accepted" done="Accepted">Accept</SubmitButton>}
                {f.Status === 'Accepted' && <SubmitButton className="btn btn-ghost btn-sm">Save role & bunk</SubmitButton>}
                {f.Status === 'Submitted' && <button className="btn btn-ghost btn-sm" name="status" value="Under review">Mark under review</button>}
                {f.Status !== 'Declined' && <button className="btn btn-ghost btn-sm" name="status" value="Declined">Decline</button>}
                {f.Status === 'Declined' && <button className="btn btn-ghost btn-sm" name="status" value="Under review">Reconsider</button>}
              </form>
            </div>
          </section>
        );
      })}
    </>
  );
}
