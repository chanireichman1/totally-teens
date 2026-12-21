import { seasonRegistrations, seasonLinked } from '@/lib/admin';
import { shortGrade } from '@/lib/data';
import { statusPill } from '@/components/StatusSteps';
import { nis, fmtDate } from '@/lib/format';
import { recordPayment } from '../actions';

export default async function Payments({ searchParams }: { searchParams: Promise<{ show?: string; method?: string }> }) {
  const sp = await searchParams;
  const data = await seasonRegistrations();
  if (!data) return <h1 className="page-title">No active season</h1>;
  const { season, active } = data;
  const payments = await seasonLinked('Payments', season.fields.Season, [{ field: 'Date', direction: 'desc' }]);

  const expected = active.reduce((a, r) => a + (r.reg.fields.Price || 0), 0);
  const collected = active.reduce((a, r) => a + (r.reg.fields['Amount Paid'] || 0), 0);
  const outstanding = active.reduce((a, r) => a + (r.reg.fields.Balance || 0), 0);
  const noDeposit = active.filter((r) => !r.reg.fields['Deposit Paid']);
  const byMethod = ['Cash', 'Online', 'Bank transfer', 'Bit', 'Check'].map((m) => ({ m, sum: payments.filter((p) => p.fields.Method === m).reduce((a, p) => a + (p.fields.Amount || 0), 0) })).filter((x) => x.sum > 0);

  const show = sp.show || 'owes';
  const owing = active
    .filter((r) => (show === 'deposit' ? !r.reg.fields['Deposit Paid'] : show === 'paid' ? (r.reg.fields.Balance || 0) <= 0 : (r.reg.fields.Balance || 0) > 0))
    .sort((a, b) => (b.reg.fields.Balance || 0) - (a.reg.fields.Balance || 0));
  const log = payments.filter((p) => !sp.method || p.fields.Method === sp.method);
  const sel = { padding: 6, borderRadius: 8, border: '1px solid var(--field)' };

  return (
    <>
      <h1 className="page-title" style={{ fontSize: 40 }}>Payments</h1>
      <div className="kpis">
        <div className="kpi"><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Expected</span><b>{expected.toLocaleString()}</b><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>NIS · {active.length} girls</span></div>
        <div className="kpi"><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Collected</span><b>{collected.toLocaleString()}</b><span style={{ fontSize: 13, color: '#17663D', fontWeight: 700 }}>{expected ? Math.round((collected / expected) * 100) : 0}% of expected</span></div>
        <div className="kpi"><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Outstanding</span><b>{outstanding.toLocaleString()}</b><span style={{ fontSize: 13, color: '#A1201A', fontWeight: 700 }}>NIS still owed</span></div>
        <div className="kpi"><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Deposits pending</span><b>{noDeposit.length}</b><span style={{ fontSize: 13, color: '#7A5600', fontWeight: 700 }}>{nis(noDeposit.length * (season.fields['Deposit Per Girl'] || 0))}</span></div>
      </div>

      <section className="card" style={{ padding: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 22px 0', flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0 }}>Balances</h2>
          <div className="tabs">
            {[['owes', 'Owes money'], ['deposit', 'No deposit yet'], ['paid', 'Paid in full']].map(([k, l]) => <a key={k} href={`?show=${k}`} className={show === k ? 'on' : ''}>{l}</a>)}
          </div>
        </div>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>CAMPER</th><th>FAMILY</th><th>GRADE</th><th>STATUS</th><th>PRICE</th><th>PAID</th><th>OWES</th><th>RECORD PAYMENT</th></tr></thead>
          <tbody>{owing.map(({ reg, camper, family }) => {
            const f = reg.fields;
            return (
              <tr key={reg.id}>
                <td style={{ fontWeight: 700 }}>{camper?.fields['Camper Name']}</td>
                <td>{family?.fields['Family Name']}<div className="muted" style={{ fontSize: 12 }}>{family?.fields['Mother Phone']}</div></td>
                <td>{shortGrade(f.Grade)}</td>
                <td>{statusPill(f.Status, f['Deposit Paid'])}</td>
                <td>{nis(f.Price)}</td><td>{nis(f['Amount Paid'])}</td>
                <td style={{ fontWeight: 700, color: (f.Balance || 0) > 0 ? '#A1201A' : '#17663D' }}>{nis(f.Balance)}</td>
                <td>
                  <form action={recordPayment} style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <input type="hidden" name="reg" value={reg.id} />
                    <select name="type" defaultValue={f['Deposit Paid'] ? 'Balance' : 'Deposit'} style={sel}><option>Deposit</option><option>Balance</option><option>Other</option></select>
                    <input name="amount" type="number" placeholder={String(f['Deposit Paid'] ? f.Balance || '' : season.fields['Deposit Per Girl'] || '')} style={{ ...sel, width: 80 }} />
                    <select name="method" style={sel}><option>Cash</option><option>Online</option><option>Bank transfer</option><option>Bit</option><option>Check</option></select>
                    <button className="btn btn-navy btn-sm">Record</button>
                  </form>
                </td>
              </tr>
            );
          })}</tbody>
        </table></div>
        {owing.length === 0 && <p className="muted" style={{ padding: 24 }}>Nobody here.</p>}
      </section>

      <section className="card" style={{ padding: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 22px 0', flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0 }}>Payment log</h2>
          <span className="muted" style={{ fontSize: 13 }}>{byMethod.map((x) => `${x.m} ${nis(x.sum)}`).join(' · ')}</span>
          <form style={{ display: 'flex', gap: 6 }}><input type="hidden" name="show" value={show} /><select name="method" defaultValue={sp.method || ''} style={sel}><option value="">All methods</option><option>Cash</option><option>Online</option><option>Bank transfer</option><option>Bit</option><option>Check</option></select><button className="btn btn-ghost btn-sm">Filter</button></form>
        </div>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>DATE</th><th>FOR</th><th>TYPE</th><th>METHOD</th><th style={{ textAlign: 'right' }}>AMOUNT</th></tr></thead>
          <tbody>{log.map((p) => (
            <tr key={p.id}><td>{fmtDate(p.fields.Date)}</td><td style={{ fontWeight: 700 }}>{p.fields.Reference}</td><td>{p.fields.Type}</td><td>{p.fields.Method}</td><td style={{ textAlign: 'right', fontWeight: 700 }}>{nis(p.fields.Amount)}</td></tr>
          ))}</tbody>
        </table></div>
        {log.length === 0 && <p className="muted" style={{ padding: 24 }}>No payments yet.</p>}
      </section>
    </>
  );
}
