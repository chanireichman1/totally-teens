import Link from 'next/link';
import { SubmitButton } from '@/components/Feedback';
import RemoveButton from '@/components/RemoveButton';
import { getActiveSeason, listSeasons, GRADES, shortGrade } from '@/lib/data';
import { seasonLinked } from '@/lib/admin';
import { seasonBudget } from '@/lib/budget';
import ScheduleBoard, { type BoardItem } from '@/components/ScheduleBoard';
import { saveActivity, copyScheduleFrom, duplicateActivity, saveTask, saveItem, saveExpense } from '../actions';
import DayPlan from './DayPlan';
import { dayLabel, nis } from '@/lib/format';

const TYPES = ['Regular day', 'Trip day', 'Theme day', 'Overnight', 'Evening event'];
const TONE: Record<string, string> = { 'Trip day': '#E5177E', 'Theme day': '#F08A3C', Overnight: '#27378F', 'Evening event': '#E6B800', 'Regular day': '#5FB8DE' };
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

export default async function Schedule({ searchParams }: { searchParams: Promise<{ edit?: string; new?: string; view?: string; day?: string }> }) {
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

  const view = sp.view === 'calendar' ? 'calendar' : 'day';
  const campDays = weeks.flat().filter((d) => d >= ([season.fields['TT Start'], season.fields['Beyond Start']].filter(Boolean).sort()[0] || '') && d <= ([season.fields['TT End'], season.fields['Beyond End']].filter(Boolean).sort().reverse()[0] || '9'));
  const todayIso = iso(new Date());
  const day = sp.day && campDays.includes(sp.day) ? sp.day : campDays.find((d) => d >= todayIso) || campDays[0];
  const close = `/admin/schedule?${new URLSearchParams({ ...(view === 'calendar' ? { view } : {}), ...(day && view === 'day' ? { day } : {}) })}`;
  const plan = items.map((i) => ({
    id: i.id, title: i.fields.Activity as string, date: (i.fields.Date || null) as string | null, start: i.fields.Start, end: i.fields.End, type: i.fields.Type, who: i.fields.Who || [], planning: i.fields['Planning Status'],
    parents: i.fields['Notes for Parents'], cost: budget?.perActivity(i.id) || 0,
    tasks: linked(tasks, i.id).map((t) => ({ id: t.id, name: t.fields.Task as string, done: t.fields.Status === 'Done', due: t.fields.Due, owner: t.fields.Owner })),
    shop: linked(shopping, i.id).map((x) => ({ id: x.id, name: x.fields.Item as string, status: (x.fields.Status || 'To buy') as string })),
  }));

  return (
    <>
      <div className="ahead">
        <div><span className="script">{name}</span><h1>Schedule</h1>
          <p>{view === 'day' ? 'Each camp day is a list of activities. Every activity carries its own tasks and shopping, so you can see at a glance what is ready.' : 'Drag activities between days. Click one to edit it.'}</p></div>
        <div className="acts">
          <span className="pill pill-pink">Activities cost {nis(total)}</span>
          {prev.length > 0 && items.length === 0 && (
            <form action={copyScheduleFrom} style={{ display: 'flex', gap: 8 }}>
              <select name="season" style={{ padding: 10, borderRadius: 10, border: '1px solid var(--field)' }}>{prev.map((o) => <option key={o.id} value={o.id}>{o.fields.Season}</option>)}</select>
              <button className="btn btn-ghost">Copy last year&apos;s schedule</button>
            </form>
          )}
          <div className="tabs"><a href={`/admin/schedule${day ? `?day=${day}` : ''}`} className={view === 'day' ? 'on' : ''}>Day by day</a><a href="/admin/schedule?view=calendar" className={view === 'calendar' ? 'on' : ''}>Calendar</a></div>
        </div>
      </div>

      {weeks.length === 0 ? <p className="card muted">Set the camp dates in Settings to see the schedule.</p> : view === 'day' ? (
        <DayPlan days={campDays} day={day!} items={plan} today={todayIso} />
      ) : (
        <ScheduleBoard weeks={weeks} items={board} editId={edit?.id} today={todayIso} first={[season.fields['TT Start'], season.fields['Beyond Start']].filter(Boolean).sort()[0] || ''} last={[season.fields['TT End'], season.fields['Beyond End']].filter(Boolean).sort().reverse()[0] || ''} />
      )}

      {open && (
        <>
          <Link href={close} scroll={false} aria-label="Close" style={{ position: 'fixed', inset: 0, background: 'rgba(20,28,74,.25)', zIndex: 39 }} />
          <aside className="drawer" key={edit?.id || sp.new}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0 }}>{edit ? 'Edit activity' : 'New activity'}</h2>
              <Link href={close} scroll={false} className="btn btn-ghost btn-sm">Close</Link>
            </div>
            <form action={saveActivity} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <input type="hidden" name="back" value={close} />
              <input type="hidden" name="id" value={edit?.id || ''} />
              <div className="sec">
                <label className="f">What is it?<input name="activity" defaultValue={e.Activity} required autoFocus={!edit} placeholder="e.g. Boating trip, Master Chef day" /></label>
                <label className="f">Which day?
                  <select name="date" defaultValue={e.Date || ''}>
                    <option value="">💡 Just an idea for now (no day yet)</option>
                    {campDays.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
                    {e.Date && !campDays.includes(e.Date) && <option value={e.Date}>{dayLabel(e.Date)} (outside camp dates)</option>}
                  </select></label>
                <div className="fgrid">
                  <label className="f">Starts<input name="start" defaultValue={e.Start} placeholder="9:30" /></label>
                  <label className="f">Ends<input name="end" defaultValue={e.End} placeholder="3:00" /></label>
                </div>
              </div>
              <div className="sec">
                <b>Kind of activity</b>
                <div className="chipset">{TYPES.map((t) => <label key={t} style={{ ['--tone' as any]: TONE[t] }}><input type="radio" name="type" value={t} defaultChecked={(e.Type || 'Regular day') === t} /><span className="dot" />{t}</label>)}</div>
                <b>Who&apos;s going</b>
                <div className="chipset">{[...GRADES, 'Staff'].map((g) => <label key={g}><input type="checkbox" name="who" value={g} defaultChecked={(e.Who || []).includes(g)} />{shortGrade(g) || g}</label>)}<span className="muted" style={{ fontSize: 12.5, alignSelf: 'center' }}>none picked = everyone</span></div>
                <b>How sure is it?</b>
                <div className="chipset">{['Idea', 'Maybe', 'Confirmed', 'Booked'].map((p) => <label key={p}><input type="radio" name="planning" value={p} defaultChecked={(e['Planning Status'] || (e.Date ? 'Confirmed' : 'Idea')) === p} />{p}</label>)}</div>
              </div>
              <div className="sec">
                <label className="f">What parents see<textarea name="parents" rows={2} defaultValue={e['Notes for Parents']} placeholder="Bring a towel and change of clothes." /></label>
                <label className="check" style={{ fontSize: 14 }}><input type="checkbox" name="reminder" defaultChecked={!!e['Post Reminder Day Before']} /> Remind parents the day before</label>
                <label className="f">Staff-only notes<textarea name="staffNotes" rows={2} defaultValue={e['Staff Notes']} /></label>
              </div>
              <details className="sec" open={!!e.Cost}>
                <summary style={{ fontWeight: 700, cursor: 'pointer', fontSize: 14 }}>Cost of the activity {e.Cost ? `· ₪${e.Cost}` : '(tickets, venue…)'}</summary>
                <div className="fgrid">
                  <label className="f">Cost (₪)<input name="cost" type="number" defaultValue={e.Cost ?? ''} /></label>
                  <label className="f">Cost is<select name="basis" defaultValue={e['Cost Basis'] || 'Total'}><option>Total</option><option>Per camper</option></select></label>
                </div>
              </details>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <SubmitButton className="btn btn-pink" done="Activity saved">{edit ? 'Save changes' : 'Add activity'}</SubmitButton>
                {edit && <RemoveButton table="Schedule" id={edit.id} what={`"${edit.fields.Activity}"`} label="Remove activity" after={close} />}
              </div>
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
                        <RemoveButton table="Tasks" id={x.id} what="this task" label="×" className="xbtn" />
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
                        <RemoveButton table="To Order" id={x.id} what="this item" label="×" className="xbtn" />
                      </form>
                    ))}
                    <form action={saveItem} className="add"><input type="hidden" name="schedule" value={edit.id} /><input name="item" placeholder="Item" required /><input name="cost" type="number" placeholder="₪" style={{ flex: '0 0 70px' }} /><select name="basis" style={{ flex: '0 0 96px' }}><option>Total</option><option>Per camper</option></select><button className="btn btn-ghost btn-sm">Add</button></form>
                  </div>
                  <div className="mini">
                    <h3>Other costs <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>(bus, guide, food…)</span></h3>
                    {ex.map((x) => <div key={x.id} className="rowi"><span>{x.fields.Expense} <span className="muted">· {x.fields.Category}</span></span><b>₪{(x.fields.Amount || 0).toLocaleString()}{x.fields['Cost Basis'] === 'Per camper' ? '/girl' : ''}</b><RemoveButton table="Expenses" id={x.id} what="this cost" label="×" className="xbtn" /></div>)}
                    <form action={saveExpense} className="add"><input type="hidden" name="schedule" value={edit.id} /><input type="hidden" name="date" value={edit.fields.Date || ''} /><input name="expense" placeholder="e.g. Bus" required /><select name="category" defaultValue="Transport" style={{ flex: '0 0 110px' }}>{CATS.map((c) => <option key={c}>{c}</option>)}</select><input name="amount" type="number" placeholder="₪" style={{ flex: '0 0 70px' }} /><button className="btn btn-ghost btn-sm">Add</button></form>
                  </div>
                  <form action={duplicateActivity}><input type="hidden" name="id" value={edit.id} /><SubmitButton className="btn btn-ghost btn-sm" done="Copied as an idea">Make a copy</SubmitButton></form>
                </>
              );
            })()}
          </aside>
        </>
      )}
    </>
  );
}
