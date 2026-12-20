import Link from 'next/link';
import { getActiveSeason, listSeasons, byIds, GRADES, shortGrade } from '@/lib/data';
import { saveActivity, copyScheduleFrom } from '../actions';
import { dayLabel } from '@/lib/format';

const TYPES = ['Regular day', 'Trip day', 'Theme day', 'Overnight', 'Evening event'];
const COLOR: Record<string, string> = { 'Trip day': 'var(--pink)', 'Theme day': 'var(--orange)', Overnight: 'var(--navy)', 'Evening event': 'var(--yellow)', 'Regular day': '#8CD3EE' };

export default async function Schedule({ searchParams }: { searchParams: Promise<{ edit?: string; date?: string }> }) {
  const sp = await searchParams;
  const season = await getActiveSeason();
  if (!season) return <h1 className="page-title">No active season</h1>;
  const items = (await byIds('Schedule', season.fields.Schedule || [])).sort((a, b) => String(a.fields.Date).localeCompare(String(b.fields.Date)) || String(a.fields.Start || '').localeCompare(String(b.fields.Start || '')));
  const days = [...new Set(items.map((i) => i.fields.Date as string))];
  const edit = items.find((i) => i.id === sp.edit);
  const e = edit?.fields || { Date: sp.date || season.fields['TT Start'], Start: '9:30', End: '3:00', Who: [] };
  const others = (await listSeasons()).filter((x) => x.id !== season.id && (x.fields.Schedule || []).length);

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div><h1 className="page-title" style={{ fontSize: 40 }}>Schedule</h1><p className="muted" style={{ margin: '4px 0 0' }}>Changes show on bunk pages right away.</p></div>
        {others.length > 0 && items.length === 0 && (
          <form action={copyScheduleFrom} style={{ display: 'flex', gap: 8 }}>
            <select name="season" style={{ padding: 10, borderRadius: 10, border: '1px solid var(--field)' }}>{others.map((o) => <option key={o.id} value={o.id}>{o.fields.Season}</option>)}</select>
            <button className="btn btn-ghost">Copy last year&apos;s schedule</button>
          </form>
        )}
      </div>
      <div className="row">
        <div className="main-col" style={{ gap: 14 }}>
          {days.length === 0 && <p className="card muted">No activities yet. Add the first one →</p>}
          {days.map((d) => (
            <section key={d} className="card" style={{ padding: '18px 22px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}><b>{dayLabel(d)}</b><Link href={`/admin/schedule?date=${d}`} style={{ fontSize: 13, fontWeight: 700 }}>+ Add</Link></div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {items.filter((i) => i.fields.Date === d).map((i) => (
                  <Link key={i.id} href={`/admin/schedule?edit=${i.id}`} style={{ textDecoration: 'none', color: 'inherit', display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 14px', borderRadius: 12, background: i.id === sp.edit ? 'var(--sky)' : '#F6F7FB', borderLeft: `4px solid ${COLOR[i.fields.Type] || '#8CD3EE'}` }}>
                    <span><b>{i.fields.Activity}</b> <span className="muted" style={{ fontSize: 13 }}>· {(i.fields.Who || []).length ? (i.fields.Who as string[]).map(shortGrade).join(', ') : 'All'}</span></span>
                    <span className="muted" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>{i.fields.Start}–{i.fields.End} · {i.fields['Planning Status']}</span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
        <form action={saveActivity} className="card side-col" key={edit?.id || sp.date || 'new'} style={{ gap: 14, position: 'sticky', top: 20 }}>
          <h2 style={{ margin: 0 }}>{edit ? 'Edit activity' : 'New activity'}</h2>
          <input type="hidden" name="id" value={edit?.id || ''} />
          <label className="f">Title<input name="activity" defaultValue={e.Activity} required /></label>
          <div className="fgrid">
            <label className="f">Date<input name="date" type="date" defaultValue={e.Date} required /></label>
            <label className="f">Type<select name="type" defaultValue={e.Type || 'Regular day'}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label className="f">Start<input name="start" defaultValue={e.Start} /></label>
            <label className="f">End<input name="end" defaultValue={e.End} /></label>
          </div>
          <fieldset className="f" style={{ border: 0, padding: 0, margin: 0 }}><legend style={{ marginBottom: 8 }}>Who&apos;s going (none = everyone)</legend>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>{[...GRADES, 'Staff'].map((g) => <label key={g} className="check" style={{ fontSize: 14 }}><input type="checkbox" name="who" value={g} defaultChecked={(e.Who || []).includes(g)} /> {shortGrade(g)}</label>)}</div>
          </fieldset>
          <label className="f">Notes for parents<textarea name="parents" rows={3} defaultValue={e['Notes for Parents']} /></label>
          <label className="f">Staff-only notes<textarea name="staffNotes" rows={2} defaultValue={e['Staff Notes']} /></label>
          <label className="f">Planning status<select name="planning" defaultValue={e['Planning Status'] || 'Confirmed'}><option>Idea</option><option>Maybe</option><option>Confirmed</option><option>Booked</option></select></label>
          <label className="check" style={{ fontSize: 14 }}><input type="checkbox" name="reminder" defaultChecked={!!e['Post Reminder Day Before']} /> Remind parents the day before</label>
          <div style={{ display: 'flex', gap: 8 }}><button className="btn btn-pink">Save</button>{edit && <Link href="/admin/schedule" className="btn btn-ghost">Cancel</Link>}</div>
        </form>
      </div>
    </>
  );
}
