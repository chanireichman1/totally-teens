import { getActiveSeason } from '@/lib/data';
import { seasonLinked } from '@/lib/admin';
import { nis } from '@/lib/format';
import { saveItem } from '../actions';

const STATUSES = ['To buy', 'Ordered', 'Arrived'];
const sel = { padding: 6, borderRadius: 8, border: '1px solid var(--field)' };

export default async function Shopping() {
  const season = await getActiveSeason();
  if (!season) return <h1 className="page-title">No active season</h1>;
  const items = await seasonLinked('To Order', season.fields.Season, [{ field: 'Item' }]);
  const total = items.reduce((a, i) => a + (i.fields.Cost || 0), 0);
  const left = items.filter((i) => i.fields.Status !== 'Arrived').reduce((a, i) => a + (i.fields.Cost || 0), 0);

  return (
    <>
      <h1 className="page-title" style={{ fontSize: 40 }}>Shopping list</h1>
      <div className="kpis">
        {STATUSES.map((st) => <div key={st} className="kpi"><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>{st}</span><b>{items.filter((i) => (i.fields.Status || 'To buy') === st).length}</b></div>)}
        <div className="kpi"><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Budget</span><b>{total.toLocaleString()}</b><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>NIS · {nis(left)} not arrived</span></div>
      </div>

      <form action={saveItem} className="card" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', padding: '18px 22px' }}>
        <label className="f" style={{ flex: 2, minWidth: 200 }}>Item<input name="item" required placeholder="e.g. Tie-dye kits" /></label>
        <label className="f" style={{ width: 90 }}>Qty<input name="qty" type="number" /></label>
        <label className="f" style={{ width: 110 }}>Cost (NIS)<input name="cost" type="number" /></label>
        <label className="f" style={{ flex: 2, minWidth: 200 }}>Notes<input name="notes" placeholder="Store, link, for which day…" /></label>
        <button className="btn btn-pink">Add item</button>
      </form>

      {STATUSES.map((st) => {
        const group = items.filter((i) => (i.fields.Status || 'To buy') === st);
        return (
          <section key={st} className="card" style={{ padding: 0 }}>
            <h2 style={{ margin: 0, padding: '18px 22px 0' }}>{st} <span className="muted" style={{ fontSize: 16 }}>({group.length})</span></h2>
            {group.length === 0 ? <p className="muted" style={{ padding: '0 22px 18px' }}>Nothing here.</p> : (
              <div className="tbl-wrap"><table className="tbl">
                <thead><tr><th>ITEM</th><th>QTY</th><th>COST</th><th>NOTES</th><th>STATUS</th></tr></thead>
                <tbody>{group.map((i) => (
                  <tr key={i.id} style={{ opacity: st === 'Arrived' ? 0.6 : 1 }}>
                    <td style={{ fontWeight: 700, textDecoration: st === 'Arrived' ? 'line-through' : 'none' }}>{i.fields.Item}</td>
                    <td>{i.fields.Quantity ?? '—'}</td><td>{i.fields.Cost ? nis(i.fields.Cost) : '—'}</td>
                    <td className="muted" style={{ fontSize: 13 }}>{i.fields.Notes || ''}</td>
                    <td>
                      <form action={saveItem} style={{ display: 'flex', gap: 6 }}>
                        <input type="hidden" name="id" value={i.id} />
                        <select name="status" defaultValue={st} style={sel}>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
                        <button className="btn btn-ghost btn-sm">Set</button>
                      </form>
                    </td>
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
