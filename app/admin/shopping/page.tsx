import AutoSelect from '@/components/AutoSelect';
import { getActiveSeason } from '@/lib/data';
import { seasonLinked } from '@/lib/admin';
import Link from 'next/link';
import { nis, fmtDate, actHref } from '@/lib/format';
import RemoveButton from '@/components/RemoveButton';
import { SubmitButton } from '@/components/Feedback';
import { saveItem } from '../actions';

const STATUSES = ['To buy', 'Ordered', 'Arrived'];
const sel = { padding: 6, borderRadius: 8, border: '1px solid var(--field)' };

export default async function Shopping() {
  const season = await getActiveSeason();
  if (!season) return <h1 className="page-title">No active season</h1>;
  const [items, acts] = await Promise.all([seasonLinked('To Order', season.fields.Season, [{ field: 'Item' }]), seasonLinked('Schedule', season.fields.Season, [{ field: 'Date' }])]);
  const actName = (ids?: string[]) => acts.find((a) => (ids || []).includes(a.id));
  const actOptions = acts.map((a) => <option key={a.id} value={a.id}>{a.fields.Date ? `${fmtDate(a.fields.Date)} · ` : 'Idea · '}{a.fields.Activity}</option>);
  const total = items.reduce((a, i) => a + (i.fields.Cost || 0), 0);
  const left = items.filter((i) => i.fields.Status !== 'Arrived').reduce((a, i) => a + (i.fields.Cost || 0), 0);

  return (
    <>
      <div className="ahead"><div><span className="script">Planning</span><h1>Shopping list</h1><p>Everything to buy. Items linked to an activity also show on that day in the schedule.</p></div></div>
      <div className="kpis">
        {STATUSES.map((st) => <div key={st} className="kpi"><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>{st}</span><b>{items.filter((i) => (i.fields.Status || 'To buy') === st).length}</b></div>)}
        <div className="kpi"><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Budget</span><b>{nis(total)}</b><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>{nis(left)} not arrived</span></div>
      </div>

      <form action={saveItem} className="card" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', padding: '18px 22px' }}>
        <label className="f" style={{ flex: 2, minWidth: 200 }}>Item<input name="item" required placeholder="e.g. Tie-dye kits" /></label>
        <label className="f" style={{ width: 90 }}>Qty<input name="qty" type="number" /></label>
        <label className="f" style={{ width: 110 }}>Cost (₪)<input name="cost" type="number" /></label>
        <label className="f" style={{ width: 130 }}>Cost is<select name="basis"><option>Total</option><option>Per camper</option></select></label>
        <label className="f" style={{ flex: 2, minWidth: 200 }}>For activity (optional)<select name="schedule"><option value="">Not linked</option>{actOptions}</select></label>
        <label className="f" style={{ flex: 2, minWidth: 200 }}>Notes<input name="notes" placeholder="Store, link, for which day…" /></label>
        <SubmitButton className="btn btn-pink" done="Added to the list">Add item</SubmitButton>
      </form>

      {STATUSES.map((st) => {
        const group = items.filter((i) => (i.fields.Status || 'To buy') === st);
        return (
          <section key={st} className="card" style={{ padding: 0 }}>
            <h2 style={{ margin: 0, padding: '18px 22px 0' }}>{st} <span className="muted" style={{ fontSize: 16 }}>({group.length})</span></h2>
            {group.length === 0 ? <p className="muted" style={{ padding: '0 22px 18px' }}>Nothing here.</p> : (
              <div className="tbl-wrap"><table className="tbl">
                <thead><tr><th>ITEM</th><th>FOR ACTIVITY</th><th>QTY</th><th>COST</th><th>NOTES</th><th>STATUS</th><th></th></tr></thead>
                <tbody>{group.map((i) => (
                  <tr key={i.id} style={{ opacity: st === 'Arrived' ? 0.6 : 1 }}>
                    <td style={{ fontWeight: 700, textDecoration: st === 'Arrived' ? 'line-through' : 'none' }}>{i.fields.Item}</td>
                    <td>{(() => { const a = actName(i.fields.Schedule); return a ? <Link className="namelink" href={actHref(a)}>{a.fields.Activity}</Link> : <span className="muted">—</span>; })()}</td>
                    <td>{i.fields.Quantity ?? '—'}</td><td>{i.fields.Cost ? `${nis(i.fields.Cost)}${i.fields['Cost Basis'] === 'Per camper' ? ' /girl' : ''}` : '—'}</td>
                    <td className="muted" style={{ fontSize: 13 }}>{i.fields.Notes || ''}</td>
                    <td>
                      <form action={saveItem} style={{ display: 'flex', gap: 6 }}>
                        <input type="hidden" name="id" value={i.id} />
                        <AutoSelect name="status" defaultValue={st} style={sel} aria-label="Status">{STATUSES.map((x) => <option key={x}>{x}</option>)}</AutoSelect>
                      </form>
                    </td>
                    <td style={{ textAlign: 'right' }}><RemoveButton table="To Order" id={i.id} what="this item" label="×" className="xbtn" /></td>
                  </tr>
                ))}</tbody>
              </table></div>
            )}
          </section>
        );
      })}
    </>
  );
}
