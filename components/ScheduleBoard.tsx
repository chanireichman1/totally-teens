'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { moveActivity } from '@/app/admin/actions';

export type BoardItem = {
  id: string; title: string; date: string | null; start?: string; end?: string; type?: string; who: string[];
  planning?: string; cost: number; openTasks: number; tasks: number; shop: number;
};

const COLOR: Record<string, string> = { 'Trip day': 'var(--pink)', 'Theme day': 'var(--orange)', Overnight: 'var(--navy)', 'Evening event': 'var(--yellow)', 'Regular day': '#8CD3EE' };
const dayName = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const short = (g: string) => g.replace(' Grade', '').replace(' (Beyond!)', '');

export default function ScheduleBoard({ weeks, items: initial, editId, today, first, last }: { weeks: string[][]; items: BoardItem[]; editId?: string; today: string; first: string; last: string }) {
  const [items, setItems] = useState(initial);
  const [over, setOver] = useState<string | null>(null);
  const [, start] = useTransition();
  const router = useRouter();

  function drop(date: string | null, e: React.DragEvent) {
    e.preventDefault();
    setOver(null);
    const id = e.dataTransfer.getData('text/plain');
    const it = items.find((i) => i.id === id);
    if (!it || it.date === date) return;
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, date, planning: date ? x.planning : 'Idea' } : x)));
    start(async () => { await moveActivity(id, date); router.refresh(); });
  }
  const zone = (key: string, date: string | null) => ({
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setOver(key); },
    onDragLeave: () => setOver((o) => (o === key ? null : o)),
    onDrop: (e: React.DragEvent) => drop(date, e),
  });

  const card = (i: BoardItem) => (
    <Link key={i.id} href={`/admin/schedule?edit=${i.id}`} scroll={false} draggable
      onDragStart={(e) => { e.dataTransfer.setData('text/plain', i.id); e.dataTransfer.effectAllowed = 'move'; }}
      className={`acard${editId === i.id ? ' on' : ''}`} style={{ borderLeftColor: COLOR[i.type || ''] || '#8CD3EE' }}
      title="Drag to another day, or click to edit">
      <b>{i.title}</b>
      <span className="muted">{[i.start && `${i.start}${i.end ? `–${i.end}` : ''}`, i.who.length ? i.who.map(short).join(', ') : 'All'].filter(Boolean).join(' · ')}</span>
      <span className="chips">
        {i.planning && i.planning !== 'Confirmed' && <em className={i.planning === 'Booked' ? 'ok' : ''}>{i.planning}</em>}
        {i.cost > 0 && <em>₪{i.cost.toLocaleString()}</em>}
        {i.tasks > 0 && <em className={i.openTasks ? 'warn' : 'ok'}>{i.openTasks ? `${i.openTasks} task${i.openTasks > 1 ? 's' : ''} open` : 'tasks done'}</em>}
        {i.shop > 0 && <em>{i.shop} to buy</em>}
      </span>
    </Link>
  );

  const ideas = items.filter((i) => !i.date);
  const inRange = new Set(weeks.flat());
  const outside = [...new Set(items.filter((i) => i.date && !inRange.has(i.date)).map((i) => i.date!))].sort();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className={`card ideas${over === 'ideas' ? ' over' : ''}`} {...zone('ideas', null)}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Ideas &amp; not scheduled yet</h2>
          <Link href="/admin/schedule?new=idea" scroll={false} style={{ fontWeight: 700, fontSize: 14 }}>+ Add idea</Link>
        </div>
        <div className="ideas-row">
          {ideas.map(card)}
          {ideas.length === 0 && <p className="muted" style={{ margin: 0, fontSize: 14 }}>Drag an activity here to unschedule it.</p>}
        </div>
      </section>

      {weeks.map((w, wi) => (
        <section key={wi} className="week">
          {w.map((d) => (
            <div key={d} className={`day${over === d ? ' over' : ''}${d === today ? ' today' : ''}${d < first || d > last ? ' off' : ''}`} {...zone(d, d)}>
              <div className="dayhead"><b>{dayName(d)}</b><Link href={`/admin/schedule?new=${d}`} scroll={false} aria-label={`Add activity on ${dayName(d)}`}>+</Link></div>
              {items.filter((i) => i.date === d).sort((a, b) => String(a.start || '').localeCompare(String(b.start || ''))).map(card)}
            </div>
          ))}
        </section>
      ))}
      {outside.length > 0 && (
        <section className="card"><h2 style={{ margin: 0, fontSize: 18 }}>Outside camp dates</h2>
          {outside.map((d) => <div key={d} style={{ marginTop: 10 }}><b>{dayName(d)}</b><div className="ideas-row">{items.filter((i) => i.date === d).map(card)}</div></div>)}
        </section>
      )}
    </div>
  );
}
