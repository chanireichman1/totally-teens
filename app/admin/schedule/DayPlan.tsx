import Link from 'next/link';
import { SubmitButton } from '@/components/Feedback';
import RemoveButton from '@/components/RemoveButton';
import { quickActivity, scheduleIdea, saveTask, saveItem } from '../actions';
import { nis } from '@/lib/format';

export type PlanItem = {
  id: string; title: string; date: string | null; start?: string; end?: string; type?: string; who: string[]; planning?: string; parents?: string; cost: number;
  tasks: { id: string; name: string; done: boolean; due?: string; owner?: string }[];
  shop: { id: string; name: string; status: string }[];
};

const TYPES = ['Regular day', 'Trip day', 'Theme day', 'Overnight', 'Evening event'];
const TONE: Record<string, string> = { 'Trip day': '#E5177E', 'Theme day': '#F08A3C', Overnight: '#27378F', 'Evening event': '#E6B800', 'Regular day': '#5FB8DE' };
const NEXT: Record<string, string> = { 'To buy': 'Ordered', Ordered: 'Arrived', Arrived: 'To buy' };
const wk = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', o);
const short = (g: string) => g.replace(' Grade', '').replace(' (Beyond!)', '');
const t2m = (t?: string) => { const m = String(t || '').match(/(\d{1,2}):?(\d{2})?/); if (!m) return 9999; let h = +m[1]; if (h < 8) h += 12; return h * 60 + (+m[2] || 0); };

/** What still needs doing for a set of activities. */
function openCount(list: PlanItem[]) {
  return list.reduce((a, i) => a + i.tasks.filter((t) => !t.done).length + i.shop.filter((x) => x.status !== 'Arrived').length, 0);
}

export default function DayPlan({ days, day, items, today }: { days: string[]; day: string; items: PlanItem[]; today: string }) {
  const onDay = items.filter((i) => i.date === day).sort((a, b) => t2m(a.start) - t2m(b.start));
  const ideas = items.filter((i) => !i.date);
  const open = openCount(onDay);
  const idx = days.indexOf(day);
  const weeks: string[][] = [];
  days.forEach((d) => { const w = new Date(d + 'T12:00:00').getDay(); if (!weeks.length || w === 0 || weeks.at(-1)!.length === 0) weeks.push([]); weeks.at(-1)!.push(d); });

  return (
    <div className="plan">
      <aside className="plan-days">
        {weeks.map((w, wi) => (
          <div key={wi} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="side-group" style={{ margin: '6px 0 2px 6px', color: 'var(--muted)' }}>WEEK {wi + 1}</span>
            {w.map((d) => {
              const list = items.filter((i) => i.date === d);
              const left = openCount(list);
              const state = !list.length ? 'empty' : left ? 'todo' : 'ready';
              return (
                <Link key={d} href={`/admin/schedule?day=${d}`} scroll={false} className={`pday${d === day ? ' on' : ''}${d === today ? ' today' : ''}`}>
                  <span className="pdate"><b>{wk(d, { day: 'numeric' })}</b>{wk(d, { weekday: 'short' })}</span>
                  <span className="pinfo">{list.length ? list.map((i) => i.title.replace(/\s*\(TEST.*?\)/, '')).join(' · ') : 'Nothing planned'}</span>
                  <span className={`pdot ${state}`} title={state === 'ready' ? 'All set' : state === 'todo' ? `${left} open` : 'Empty'}>{state === 'ready' ? '✓' : state === 'todo' ? left : ''}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </aside>

      <div className="plan-main">
        <div className="dayhero">
          <div>
            <span className="script" style={{ fontSize: 18, color: 'var(--pink)' }}>Day {idx + 1} of {days.length}{day === today ? ' · today' : ''}</span>
            <h2>{wk(day, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
            <p className="muted" style={{ margin: '4px 0 0' }}>{onDay.length ? `${onDay.length} ${onDay.length === 1 ? 'activity' : 'activities'}` : 'No activities yet'} · {open ? <b style={{ color: 'var(--pink-dark)' }}>{open} things still open</b> : onDay.length ? <b style={{ color: '#17663D' }}>everything is ready ✓</b> : 'add the first one below'}</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {idx > 0 && <Link href={`/admin/schedule?day=${days[idx - 1]}`} scroll={false} className="btn btn-ghost btn-sm">‹ Previous day</Link>}
            {idx < days.length - 1 && <Link href={`/admin/schedule?day=${days[idx + 1]}`} scroll={false} className="btn btn-ghost btn-sm">Next day ›</Link>}
          </div>
        </div>

        <div className="timeline">
          {onDay.map((i) => {
            const tDone = i.tasks.filter((t) => t.done).length, sDone = i.shop.filter((x) => x.status === 'Arrived').length;
            const all = i.tasks.length + i.shop.length, done = tDone + sDone;
            return (
              <article key={i.id} className="titem" style={{ ['--tone' as any]: TONE[i.type || ''] || '#5FB8DE' }}>
                <div className="ttime"><b>{i.start || '—'}</b>{i.end && <span>{i.end}</span>}</div>
                <div className="tcard">
                  <div className="thead">
                    <div style={{ minWidth: 0 }}>
                      <span className="ttype">{i.type || 'Activity'}{i.who.length ? ` · ${i.who.map(short).join(', ')}` : ' · everyone'}</span>
                      <h3><Link href={`/admin/schedule?day=${day}&edit=${i.id}`} scroll={false} className="tlink">{i.title}</Link></h3>
                      {i.parents && <p className="muted" style={{ margin: '2px 0 0', fontSize: 13.5 }}>Parents see: {i.parents}</p>}
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
                      {i.planning && i.planning !== 'Confirmed' && <span className={`pill ${i.planning === 'Booked' ? 'pill-green' : 'pill-yellow'}`}>{i.planning}</span>}
                      {i.cost > 0 && <span className="pill pill-gray">{nis(i.cost)}</span>}
                      {all > 0 && <span className={`pill ${done === all ? 'pill-green' : 'pill-pink'}`}>{done}/{all} ready</span>}
                      <span className="tactions">
                        <Link href={`/admin/schedule?day=${day}&edit=${i.id}`} scroll={false} className="btn btn-ghost btn-sm">✎ Edit</Link>
                        <RemoveButton table="Schedule" id={i.id} what={`"${i.title}"`} />
                      </span>
                    </div>
                  </div>
                  <div className="tlists">
                    <div>
                      <h4>Tasks <span>{tDone}/{i.tasks.length}</span></h4>
                      {i.tasks.map((t) => (
                        <form key={t.id} action={saveTask} className={`tick${t.done ? ' done' : ''}`}>
                          <input type="hidden" name="id" value={t.id} />
                          <button name="status" value={t.done ? 'To do' : 'Done'} aria-label={t.done ? 'Mark not done' : 'Mark done'}>{t.done ? '✓' : ''}</button>
                          <span style={{ flex: 1 }}>{t.name}{(t.owner || t.due) && <em>{[t.owner, t.due && wk(t.due, { month: 'short', day: 'numeric' })].filter(Boolean).join(' · ')}</em>}</span>
                          <RemoveButton table="Tasks" id={t.id} what="this task" label="×" className="xbtn" />
                        </form>
                      ))}
                      <form action={saveTask} className="addline"><input type="hidden" name="schedule" value={i.id} /><input name="task" placeholder="+ Add a task" required aria-label="New task" /><SubmitButton className="btn btn-ghost btn-sm" done="Task added">Add</SubmitButton></form>
                    </div>
                    <div>
                      <h4>Shopping <span>{sDone}/{i.shop.length}</span></h4>
                      {i.shop.map((x) => (
                        <form key={x.id} action={saveItem} className={`tick${x.status === 'Arrived' ? ' done' : ''}`}>
                          <input type="hidden" name="id" value={x.id} />
                          <button name="status" value={NEXT[x.status] || 'Ordered'} aria-label={`Mark ${NEXT[x.status]}`}>{x.status === 'Arrived' ? '✓' : x.status === 'Ordered' ? '•' : ''}</button>
                          <span style={{ flex: 1 }}>{x.name}<em className={x.status === 'Ordered' ? 'ord' : ''}>{x.status}</em></span>
                          <RemoveButton table="To Order" id={x.id} what="this item" label="×" className="xbtn" />
                        </form>
                      ))}
                      <form action={saveItem} className="addline"><input type="hidden" name="schedule" value={i.id} /><input name="item" placeholder="+ Add something to buy" required aria-label="New shopping item" /><SubmitButton className="btn btn-ghost btn-sm" done="Added to shopping">Add</SubmitButton></form>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}

          <article className="titem add" style={{ ['--tone' as any]: '#C9CFE6' }}>
            <div className="ttime"><b>+</b></div>
            <form action={quickActivity} className="tcard quick">
              <input type="hidden" name="date" value={day} />
              <b style={{ flex: '1 1 100%', fontSize: 14, color: 'var(--navy)' }}>Add an activity to {wk(day, { weekday: 'long', month: 'short', day: 'numeric' })}</b>
              <input name="activity" placeholder="What is it? e.g. Pizza party" required aria-label="Activity" style={{ flex: '1 1 240px' }} />
              <input name="start" placeholder="From 9:30" aria-label="Start time" style={{ width: 100 }} />
              <input name="end" placeholder="To 3:00" aria-label="End time" style={{ width: 100 }} />
              <select name="type" aria-label="Type">{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
              <SubmitButton className="btn btn-pink btn-sm" done="Activity added">Add activity</SubmitButton>
            </form>
          </article>
        </div>

        {ideas.length > 0 && (
          <section className="card" style={{ gap: 10, display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ margin: 0 }}>Ideas waiting for a day</h3>
            {ideas.map((i) => (
              <form key={i.id} action={scheduleIdea} className="idea">
                <input type="hidden" name="id" value={i.id} /><input type="hidden" name="date" value={day} />
                <span><b>{i.title}</b><span className="muted"> · {i.type}{i.tasks.length + i.shop.length ? ` · ${i.tasks.length + i.shop.length} linked` : ''}</span></span>
                <Link href={`/admin/schedule?day=${day}&edit=${i.id}`} scroll={false} className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Edit</Link>
                <RemoveButton table="Schedule" id={i.id} what={`"${i.title}"`} label="×" className="xbtn" />
                <SubmitButton className="btn btn-ghost btn-sm" done="Added to the day">Put on {wk(day, { weekday: 'short', day: 'numeric' })}</SubmitButton>
              </form>
            ))}
          </section>
        )}
        <div style={{ display: 'flex', gap: 10 }}>
          <Link href={`/admin/schedule?day=${day}&new=${day}`} scroll={false} className="btn btn-ghost btn-sm">+ Activity with all the details</Link>
          <Link href={`/admin/schedule?day=${day}&new=idea`} scroll={false} className="btn btn-ghost btn-sm">💡 Save an idea for later</Link>
        </div>
      </div>
    </div>
  );
}
