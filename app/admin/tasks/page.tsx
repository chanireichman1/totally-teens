import AutoSelect from '@/components/AutoSelect';
import RemoveButton from '@/components/RemoveButton';
import { SubmitButton } from '@/components/Feedback';
import { getActiveSeason } from '@/lib/data';
import { seasonLinked } from '@/lib/admin';
import Link from 'next/link';
import { fmtDate, actHref } from '@/lib/format';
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
      <div className="ahead">
        <div><span className="script">Planning</span><h1>Tasks</h1><p>Everything to get done before and during camp. Tasks linked to an activity also show on that day in the schedule.</p></div>
        <div className="acts">
          <div className="tabs"><a href="?" className={!sp.owner ? 'on' : ''}>Everyone</a>{owners.map((o) => <a key={o} href={`?owner=${encodeURIComponent(o)}`} className={sp.owner === o ? 'on' : ''}>{o}</a>)}</div>
        </div>
      </div>
      {overdue > 0 && <div className="notice" style={{ background: '#FDE7E7', color: '#A1201A' }}>{overdue} task{overdue > 1 ? 's are' : ' is'} overdue.</div>}

      <form action={saveTask} className="card" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', padding: '18px 22px' }}>
        <label className="f" style={{ flex: 3, minWidth: 220 }}>New task<input name="task" required placeholder="e.g. Book buses for trip day" /></label>
        <label className="f" style={{ width: 160 }}>Due<input name="due" type="date" /></label>
        <label className="f" style={{ width: 150 }}>Who<input name="owner" placeholder="Chani" list="owners" /><datalist id="owners">{owners.map((o) => <option key={o} value={o} />)}</datalist></label>
        <label className="f" style={{ flex: 2, minWidth: 200 }}>For activity (optional)<select name="schedule"><option value="">Not linked</option>{acts.map((a) => <option key={a.id} value={a.id}>{a.fields.Date ? `${fmtDate(a.fields.Date)} · ` : 'Idea · '}{a.fields.Activity}</option>)}</select></label>
        <SubmitButton className="btn btn-pink" done="Task added">Add task</SubmitButton>
      </form>

      {STATUSES.map((st) => {
        const col = tasks.filter((t) => (t.fields.Status || 'To do') === st);
        return (
          <section key={st} className="card" style={{ padding: 0 }}>
            <h2 style={{ margin: 0, padding: '18px 22px 0' }}>{st} <span className="muted" style={{ fontSize: 16 }}>· {col.length}</span></h2>
            {col.length === 0 ? <p className="muted" style={{ padding: '0 22px 18px' }}>Nothing here.</p> : (
              <div className="tbl-wrap"><table className="tbl">
                <thead><tr><th>TASK</th><th>DUE</th><th>WHO</th><th>FOR ACTIVITY</th><th>NOTES</th><th>STATUS</th><th></th></tr></thead>
                <tbody>{col.map((t) => {
                  const late = st !== 'Done' && t.fields.Due && t.fields.Due < today;
                  const a = actFor(t.fields.Schedule);
                  return (
                    <tr key={t.id} style={{ opacity: st === 'Done' ? 0.6 : 1 }}>
                      <td style={{ fontWeight: 700, textDecoration: st === 'Done' ? 'line-through' : 'none' }}>{t.fields.Task}</td>
                      <td>{t.fields.Due ? <span className={`pill ${late ? 'pill-red' : 'pill-gray'}`}>{late ? 'Overdue · ' : ''}{fmtDate(t.fields.Due)}</span> : <span className="muted">—</span>}</td>
                      <td>{t.fields.Owner ? <Link href={`?owner=${encodeURIComponent(t.fields.Owner)}`} className="chip">{t.fields.Owner}</Link> : <span className="muted">—</span>}</td>
                      <td>{a ? <Link className="namelink" href={actHref(a)}>{a.fields.Activity}</Link> : <span className="muted">—</span>}</td>
                      <td className="muted" style={{ fontSize: 13 }}>{t.fields.Notes || ''}</td>
                      <td><form action={saveTask}><input type="hidden" name="id" value={t.id} /><AutoSelect name="status" defaultValue={st} style={sel} aria-label="Status">{STATUSES.map((x) => <option key={x}>{x}</option>)}</AutoSelect></form></td>
                      <td style={{ textAlign: 'right' }}><RemoveButton table="Tasks" id={t.id} what="this task" label="×" className="xbtn" /></td>
                    </tr>
                  );
                })}</tbody>
              </table></div>
            )}
          </section>
        );
      })}
    </>
  );
}
