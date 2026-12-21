import Link from 'next/link';
import { getActiveSeason, listSeasons, GRADES, shortGrade } from '@/lib/data';
import { seasonLinked } from '@/lib/admin';
import { seasonBudget } from '@/lib/budget';
import ScheduleBoard, { type BoardItem } from '@/components/ScheduleBoard';
import { saveActivity, copyScheduleFrom, duplicateActivity, saveTask, saveItem, saveExpense } from '../actions';
import { dayLabel, nis } from '@/lib/format';

const TYPES = ['Regular day', 'Trip day', 'Theme day', 'Overnight', 'Evening event'];
const CATS = ['Staff', 'Location', 'Transport', 'Food', 'Insurance', 'Printing & media', 'Prizes & gifts', 'Activity', 'Supplies', 'Other'];
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Camp days (Sunday–Friday) grouped into weeks. */
function campWeeks(starts: (string | undefined)[], ends: (string | undefined)[]) {
  const s = starts.filter(Boolean).sort()[0];
  const e = ends.filter(Boolean).sort().reverse()[0];
  if (!s || !e) return [];
  const d = new Date(s + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - d.getUTCDay()); // back to Sunday
  const end = new Date(e + 'T12:00:00Z');
  const weeks: string[][] = [];
  while (d <= end) {
    const w: string[] = [];
    for (let i = 0; i < 6; i++) { w.push(iso(d)); d.setUTCDate(d.getUTCDate() + 1); }
    d.setUTCDate(d.getUTCDate() + 1); // skip Shabbos
    weeks.push(w);
  }
  return weeks;
}

export default async function Schedule({ searchParams }: { searchParams: Promise<{ edit?: string; new?: string }> }) {
  const sp = await searchParams;
  const season = await getActiveSeason();
  if (!season) return <h1 className="page-title">No active season</h1>;
  const name = season.fields.Season;
  const [budget, tasks, others] = await Promise.all([seasonBudget(), seasonLinked('Tasks', name), listSeasons()]);
  const items = budget?.schedule || [];
  const shopping = budget?.shopping || [];
  const expenses = budget?.expenses || [];
  const linked = <T extends { id: string; fields: Record<string, any> }>(rows: T[], id: string) => rows.filter((r) => (r.fields.Schedule || []).includes(id));

  const board: BoardItem[] = items.map((i) => ({
    id: i.id, title: i.fields.Activity, date: i.fields.Date || null, start: i.fields.Start, end: i.fields.End, type: i.fields.Type,
    who: i.fields.Who || [], planning: i.fields['Planning Status'], cost: budget?.perActivity(i.id) || (i.fields.Cost ? (i.fields['Cost Basis'] === 'Per camper' ? i.fields.Cost * (budget?.girls || 0) : i.fields.Cost) : 0),
    tasks: linked(tasks, i.id).length, openTasks: linked(tasks, i.id).filter((t) => t.fields.Status !== 'Done').length,
    shop: linked(shopping, i.id).filter((x) => x.fields.Status !== 'Arrived').length,
  }));
  const weeks = campWeeks([season.fields['TT Start'], season.fields['Beyond Start']], [season.fields['TT End'], season.fields['Beyond End']]);
  const edit = items.find((i) => i.id === sp.edit);
  const open = !!edit || !!sp.new;
  const e: Record<string, any> = edit?.fields || { Date: sp.new && sp.new !== 'idea' ? sp.new : '', Start: '9:30', End: '3:00', Who: [] };
  const prev = others.filter((x) => x.id !== season.id && (x.fields.Schedule || []).length);
  const total = items.reduce((a, i) => a + (budget?.perActivity(i.id) || 0), 0);

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 className="page-title" style={{ fontSize: 40 }}>Schedule</h1>
          <p className="muted" style={{ margin: '4px 0 0' }}>Drag activities between days. Click one to edit it, its tasks, shopping and costs. Changes show on bunk pages right away.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="pill pill-blue">Activities cost {nis(total)}</span>
          {prev.length > 0 && items.length === 0 && (
            <form action={copyScheduleFrom} style={{ display: 'flex', gap: 8 }}>
              <select name="season" style={{ padding: 10, borderRadius: 10, border: '1px solid var(--field)' }}>{prev.map((o) => <option key={o.id} value={o.id}>{o.fields.Season}</option>)}</select>
              <button className="btn btn-ghost">Copy last year&apos;s schedule</button>
            </form>
          )}
          <Link href="/admin/schedule?new=idea" scroll={false} className="btn btn-pink">New activity</Link>
        </div>
      </div>

      {weeks.length === 0 ? <p className="card muted">Set the camp dates in Seasons &amp; settings to see the calendar.</p> : (
        <ScheduleBoard weeks={weeks} items={board} editId={edit?.id} today={iso(new Date())} first={[season.fields['TT Start'], season.fields['Beyond Start']].filter(Boolean).sort()[0] || ''} last={[season.fields['TT End'], season.fields['Beyond End']].filter(Boolean).sort().reverse()[0] || ''} />
      )}

      {open && (
        <>
          <Link href="/admin/schedule" scroll={false} aria-label="Close" style={{ position: 'fixed', inset: 0, background: 'rgba(20,28,74,.25)', zIndex: 39 }} />
          <aside className="drawer" key={edit?.id || sp.new}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0 }}>{edit ? 'Edit activity' : 'New activity'}</h2>
              <Link href="/admin/schedule" scroll={false} className="btn btn-ghost btn-sm">Close</Link>
            </div>
            <form action={saveActivity} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input type="hidden" name="id" value={edit?.id || ''} />
              <label className="f">Title<input name="activity" defaultValue={e.Activity} required autoFocus={!edit} /></label>
              <div className="fgrid">
                <label className="f">Date <span className="muted" style={{ fontWeight: 400 }}>(empty = idea)</span><input name="date" type="date" defaultValue={e.Date || ''} /></label>
                <label className="f">Type<select name="type" defaultValue={e.Type || 'Regular day'}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
                <label className="f">Start<input name="start" defaultValue={e.Start} /></label>
                <label className="f">End<input name="end" defaultValue={e.End} /></label>
              </div>
              <fieldset className="f" style={{ border: 0, padding: 0, margin: 0 }}><legend style={{ marginBottom: 8 }}>Who&apos;s going (none = everyone)</legend>
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>{[...GRADES, 'Staff'].map((g) => <label key={g} className="check" style={{ fontSize: 14 }}><input type="checkbox" name="who" value={g} defaultChecked={(e.Who || []).includes(g)} /> {shortGrade(g)}</label>)}</div>
              </fieldset>
              <div className="fgrid">
                <label className="f">Activity cost (₪)<input name="cost" type="number" defaultValue={e.Cost ?? ''} placeholder="Tickets, venue…" /></label>
                <label className="f">Cost is<select name="basis" defaultValue={e['Cost Basis'] || 'Total'}><option>Total</option><option>Per camper</option></select></label>
              </div>
              <label className="f">Planning status<select name="planning" defaultValue={e['Planning Status'] || (e.Date ? 'Confirmed' : 'Idea')}><option>Idea</option><option>Maybe</option><option>Confirmed</option><option>Booked</option></select></label>
              <label className="f">Notes for parents<textarea name="parents" rows={3} defaultValue={e['Notes for Parents']} /></label>
              <label className="f">Staff-only notes<textarea name="staffNotes" rows={2} defaultValue={e['Staff Notes']} /></label>
              <label className="check" style={{ fontSize: 14 }}><input type="checkbox" name="reminder" defaultChecked={!!e['Post Reminder Day Before']} /> Remind parents the day before</label>
              <div style={{ display: 'flex', gap: 8 }}><button className="btn btn-pink">Save</button></div>
            </form>

            {edit && (() => {
              const t = linked(tasks, edit.id), sh = linked(shopping, edit.id), ex = linked(expenses, edit.id);
              return (
                <>
                  <div style={{ background: 'var(--sky)', borderRadius: 14, padding: '12px 16px', display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                    <span>Total for this activity</span><span>{nis(budget?.perActivity(edit.id))}</span>
                  </div>
                  <div className="mini">
                    <h3>Tasks</h3>
                    {t.map((x) => (
                      <form key={x.id} action={saveTask} className="rowi">
                        <input type="hidden" name="id" value={x.id} />
                        <span style={{ textDecoration: x.fields.Status === 'Done' ? 'line-through' : 'none' }}>{x.fields.Task}{x.fields.Due ? <span className="muted"> · {dayLabel(x.fields.Due)}</span> : null}</span>
                        <button className="btn btn-ghost btn-sm" name="status" value={x.fields.Status === 'Done' ? 'To do' : 'Done'}>{x.fields.Status === 'Done' ? 'Undo' : 'Done'}</button>
                      </form>
                    ))}
                    <form action={saveTask} className="add"><input type="hidden" name="schedule" value={edit.id} /><input name="task" placeholder="Add a task, e.g. Book bus" required /><input name="due" type="date" style={{ flex: '0 0 140px' }} /><button className="btn btn-ghost btn-sm">Add</button></form>
                  </div>
                  <div className="mini">
                    <h3>Shopping</h3>
                    {sh.map((x) => (
                      <form key={x.id} action={saveItem} className="rowi">
                        <input type="hidden" name="id" value={x.id} />
                        <span>{x.fields.Item}{x.fields.Cost ? <span className="muted"> · ₪{x.fields.Cost}{x.fields['Cost Basis'] === 'Per camper' ? '/girl' : ''}</span> : null}</span>
                        <select name="status" defaultValue={x.fields.Status || 'To buy'} style={{ padding: 4, borderRadius: 8, border: '1px solid var(--field)' }}><option>To buy</option><option>Ordered</option><option>Arrived</option></select>
                        <button className="btn btn-ghost btn-sm">Set</button>
                      </form>
                    ))}
                    <form action={saveItem} className="add"><input type="hidden" name="schedule" value={edit.id} /><input name="item" placeholder="Item" required /><input name="cost" type="number" placeholder="₪" style={{ flex: '0 0 70px' }} /><select name="basis" style={{ flex: '0 0 96px' }}><option>Total</option><option>Per camper</option></select><button className="btn btn-ghost btn-sm">Add</button></form>
                  </div>
                  <div className="mini">
                    <h3>Other costs <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>(bus, guide, food…)</span></h3>
                    {ex.map((x) => <div key={x.id} className="rowi"><span>{x.fields.Expense} <span className="muted">· {x.fields.Category}</span></span><b>₪{(x.fields.Amount || 0).toLocaleString()}{x.fields['Cost Basis'] === 'Per camper' ? '/girl' : ''}</b></div>)}
                    <form action={saveExpense} className="add"><input type="hidden" name="schedule" value={edit.id} /><input type="hidden" name="date" value={edit.fields.Date || ''} /><input name="expense" placeholder="e.g. Bus" required /><select name="category" defaultValue="Transport" style={{ flex: '0 0 110px' }}>{CATS.map((c) => <option key={c}>{c}</option>)}</select><input name="amount" type="number" placeholder="₪" style={{ flex: '0 0 70px' }} /><button className="btn btn-ghost btn-sm">Add</button></form>
                  </div>
                  <form action={duplicateActivity}><input type="hidden" name="id" value={edit.id} /><button className="btn btn-ghost btn-sm">Duplicate activity</button></form>
                </>
              );
            })()}
          </aside>
        </>
      )}
    </>
  );
}
