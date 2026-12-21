import AutoSelect from '@/components/AutoSelect';
import { getActiveSeason } from '@/lib/data';
import { seasonLinked } from '@/lib/admin';
import Link from 'next/link';
import { fmtDate } from '@/lib/format';
import { saveTask } from '../actions';

const STATUSES = ['To do', 'In progress', 'Done'];
const sel = { padding: 6, borderRadius: 8, border: '1px solid var(--field)' };

export default async function Tasks({ searchParams }: { searchParams: Promise<{ owner?: string }> }) {
  const sp = await searchParams;
  const season = await getActiveSeason();
  if (!season) return <h1 className="page-title">No active season</h1>;
  const [all, acts] = await Promise.all([seasonLinked('Tasks', season.fields.Season, [{ field: 'Due' }]), seasonLinked('Schedule', season.fields.Season, [{ field: 'Date' }])]);
  const actFor = (ids?: string[]) => acts.find((a) => (ids || []).includes(a.id));
  const owners = [...new Set(all.map((t) => t.fields.Owner).filter(Boolean))] as string[];
  const tasks = all.filter((t) => !sp.owner || t.fields.Owner === sp.owner);
  const today = new Date().toISOString().slice(0, 10);
  const overdue = tasks.filter((t) => t.fields.Status !== 'Done' && t.fields.Due && t.fields.Due < today).length;

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <h1 className="page-title" style={{ fontSize: 40 }}>Tasks</h1>
        <form style={{ display: 'flex', gap: 6 }}>
          <select name="owner" defaultValue={sp.owner || ''} style={sel}><option value="">Everyone</option>{owners.map((o) => <option key={o}>{o}</option>)}</select>
          <button className="btn btn-ghost btn-sm">Filter</button>
        </form>
      </div>
      {overdue > 0 && <div className="notice" style={{ background: '#FDE7E7', color: '#A1201A' }}>{overdue} task{overdue > 1 ? 's are' : ' is'} overdue.</div>}

      <form action={saveTask} className="card" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', padding: '18px 22px' }}>
        <label className="f" style={{ flex: 3, minWidth: 220 }}>Task<input name="task" required placeholder="e.g. Book buses for trip day" /></label>
        <label className="f" style={{ width: 160 }}>Due<input name="due" type="date" /></label>
        <label className="f" style={{ width: 160 }}>Owner<input name="owner" placeholder="Chani" list="owners" /><datalist id="owners">{owners.map((o) => <option key={o} value={o} />)}</datalist></label>
        <label className="f" style={{ flex: 2, minWidth: 200 }}>For activity (optional)<select name="schedule"><option value="">Not linked</option>{acts.map((a) => <option key={a.id} value={a.id}>{a.fields.Date ? `${fmtDate(a.fields.Date)} · ` : 'Idea · '}{a.fields.Activity}</option>)}</select></label>
        <label className="f" style={{ flex: 2, minWidth: 180 }}>Notes<input name="notes" /></label>
        <button className="btn btn-pink">Add task</button>
      </form>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px,100%), 1fr))', gap: 18, alignItems: 'start' }}>
        {STATUSES.map((st) => {
          const col = tasks.filter((t) => (t.fields.Status || 'To do') === st);
          return (
            <section key={st} className="card" style={{ gap: 10 }}>
              <h2 style={{ margin: 0 }}>{st} <span className="muted" style={{ fontSize: 16 }}>({col.length})</span></h2>
              {col.length === 0 && <p className="muted" style={{ margin: 0 }}>Nothing here.</p>}
              {col.map((t) => {
                const late = st !== 'Done' && t.fields.Due && t.fields.Due < today;
                return (
                  <div key={t.id} style={{ border: '1px solid #EEF0F7', borderRadius: 12, padding: 12, display: 'flex', flexDirection: 'column', gap: 6, opacity: st === 'Done' ? 0.6 : 1 }}>
                    <strong style={{ textDecoration: st === 'Done' ? 'line-through' : 'none' }}>{t.fields.Task}</strong>
                    <div style={{ display: 'flex', gap: 8, fontSize: 13, flexWrap: 'wrap' }}>
                      {t.fields.Due && <span className={`pill ${late ? 'pill-red' : 'pill-gray'}`}>{late ? 'Overdue · ' : 'Due '}{fmtDate(t.fields.Due)}</span>}
                      {t.fields.Owner && <span className="pill pill-blue">{t.fields.Owner}</span>}
                      {(() => { const a = actFor(t.fields.Schedule); return a ? <Link href={`/admin/schedule?edit=${a.id}`} className="pill pill-gray" style={{ textDecoration: 'none' }}>↳ {a.fields.Activity}</Link> : null; })()}
                    </div>
                    {t.fields.Notes && <span className="muted" style={{ fontSize: 13 }}>{t.fields.Notes}</span>}
                    <form action={saveTask} style={{ display: 'flex', gap: 6 }}>
                      <input type="hidden" name="id" value={t.id} />
                      <AutoSelect name="status" defaultValue={st} style={sel} aria-label="Status">{STATUSES.map((x) => <option key={x}>{x}</option>)}</AutoSelect>
                    </form>
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>
    </>
  );
}
