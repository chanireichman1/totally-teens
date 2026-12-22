import Link from 'next/link';
import { notFound } from 'next/navigation';
import AutoSelect from '@/components/AutoSelect';
import RecordPayment from '@/components/RecordPayment';
import StatusSteps from '@/components/StatusSteps';
import { SubmitButton } from '@/components/Feedback';
import { seasonRegistrations, seasonLinked, medical } from '@/lib/admin';
import { shortGrade } from '@/lib/data';
import { setRegistration } from '../../actions';
import { nis, fmtDate } from '@/lib/format';

export default async function CamperProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await seasonRegistrations();
  const row = data?.rows.find((r) => r.reg.id === id);
  if (!data || !row) notFound();
  const { reg, camper, family, bunk } = row;
  const f = reg.fields, c = camper?.fields || {}, fam = family?.fields || {};
  const payments = (await seasonLinked('Payments', data.season.fields.Season, [{ field: 'Date', direction: 'desc' }])).filter((p) => (p.fields.Registration || []).includes(reg.id));
  const sisters = data.rows.filter((r) => r.family?.id === family?.id && r.reg.id !== reg.id);
  const med = medical(c['Allergies / Medical Info']);
  const tel = (p?: string) => (p ? <a href={`tel:${String(p).replace(/[^\d+]/g, '')}`}>{p}</a> : <span className="muted">—</span>);
  const Item = ({ k, v }: { k: string; v: React.ReactNode }) => <div><dt>{k}</dt><dd>{v || <span className="muted">—</span>}</dd></div>;

  return (
    <>
      <Link href="/admin/registrations" className="no-print" style={{ fontWeight: 700, fontSize: 14 }}>← Applications</Link>
      <div className="profile">
        <aside className="side">
          <span style={{ width: 96, height: 96, borderRadius: '50%', background: '#fff', border: '4px solid #fff', boxShadow: '0 4px 14px rgba(31,42,107,.15)', display: 'grid', placeItems: 'center', fontFamily: 'var(--display)', fontSize: 38, color: 'var(--pink)' }}>{String(c['Camper Name'] || '?')[0]}</span>
          <h2 style={{ margin: '6px 0 0', fontSize: 24 }}>{c['Camper Name']}</h2>
          <span className="role" style={{ fontSize: 12, fontWeight: 800, letterSpacing: .8, color: 'var(--pink)' }}>{f.Program} · {shortGrade(f.Grade)} GRADE</span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}><span className={`chip${f['New or Returning'] === 'Returning' ? ' pink' : ''}`}>{f['New or Returning'] || 'New'}</span>{med && <span className="pill pill-red">Medical</span>}</div>
          <dl>
            <Item k="Bunk" v={
              <form action={setRegistration}><input type="hidden" name="reg" value={reg.id} />
                <AutoSelect name="bunk" defaultValue={bunk?.id || ''} style={{ padding: 8, borderRadius: 8, border: '1px solid var(--field)', width: '100%' }} aria-label="Bunk">
                  <option value="">No bunk yet</option>{data.bunks.map((b) => <option key={b.id} value={b.id}>{b.fields['Bunk Name']}</option>)}
                </AutoSelect>{bunk && <Link href={`/admin/campers?bunk=${bunk.id}`} style={{ fontSize: 13, fontWeight: 700, display: 'inline-block', marginTop: 6 }}>See her bunk →</Link>}</form>} />
            <Item k="School" v={c.School} />
            <Item k="Her phone" v={c['Camper Cell'] && tel(c['Camper Cell'])} />
            <Item k="T.Z." v={c['T.Z. Number']} />
            <Item k="Applied" v={fmtDate(String(f['Submitted At'] || reg.createdTime).slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' })} />
          </dl>
        </aside>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <section className="card" style={{ gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0 }}>Status & payment</h2>
              <RecordPayment reg={reg} deposit={data.season.fields['Deposit Per Girl'] || 500} />
            </div>
            <StatusSteps status={f.Status} depositPaid={f['Deposit Paid']} />
            <div className="kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <div className="kpi" style={{ boxShadow: 'none', background: 'var(--bg)' }}><span className="lbl">Price</span><b style={{ fontSize: 24 }}>{nis(f.Price)}</b></div>
              <div className="kpi" style={{ boxShadow: 'none', background: '#E3F5EA' }}><span className="lbl">Paid</span><b style={{ fontSize: 24 }}>{nis(f['Amount Paid'])}</b></div>
              <div className="kpi" style={{ boxShadow: 'none', background: (f.Balance || 0) > 0 ? '#FDE7E7' : 'var(--bg)' }}><span className="lbl">Owes</span><b style={{ fontSize: 24 }}>{nis(f.Balance)}</b></div>
            </div>
            {payments.length > 0 && <div className="tbl-wrap"><table className="tbl"><tbody>{payments.map((p) => <tr key={p.id}><td>{fmtDate(p.fields.Date, { day: 'numeric', month: 'short', year: 'numeric' })}</td><td>{p.fields.Type}</td><td>{p.fields.Method}</td><td style={{ textAlign: 'right', fontWeight: 700 }}>{nis(p.fields.Amount)}</td></tr>)}</tbody></table></div>}
          </section>

          <div className="row" style={{ gap: 20 }}>
            <section className="card" style={{ flex: '1 1 300px', gap: 10 }}>
              <h2 style={{ margin: 0 }}>Family</h2>
              <dl className="profile" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, margin: 0 }}>
                <Item k="Family" v={<Link className="namelink" href={`/admin/families?q=${encodeURIComponent(fam['Family Name'] || '')}`}>{fam['Family Name']}</Link>} />
                <Item k="Login email" v={fam['Login Email']} />
                <Item k="Mother" v={<>{fam['Mother Name']} {tel(fam['Mother Phone'])}</>} />
                <Item k="Father" v={<>{fam['Father Name']} {tel(fam['Father Phone'])}</>} />
                <Item k="Home phone" v={fam['Home Phone'] && tel(fam['Home Phone'])} />
                <Item k="Address" v={fam.Address} />
              </dl>
              {sisters.length > 0 && <p style={{ margin: 0, fontSize: 14 }}><b>Sisters:</b> {sisters.map((s, i) => <span key={s.reg.id}>{i ? ', ' : ''}<Link className="namelink" href={`/admin/camper/${s.reg.id}`}>{s.camper?.fields['Camper Name']}</Link></span>)}</p>}
            </section>
            <section className="card" style={{ flex: '1 1 300px', gap: 10 }}>
              <h2 style={{ margin: 0 }}>Health & safety</h2>
              <dl className="profile" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, margin: 0 }}>
                <div style={{ gridColumn: 'span 2' }}><dt>Allergies / medical</dt><dd>{med ? <span className="pill pill-red" style={{ whiteSpace: 'normal' }}>{med}</span> : 'None'}</dd></div>
                <Item k="Kupat cholim" v={c['Kupat Cholim']} />
                <Item k="Doctor" v={c['Doctor Name and Number']} />
                <Item k="Emergency contact" v={c['Emergency Contact Name and Relationship']} />
                <Item k="Emergency phone" v={c['Emergency Contact Phone'] && tel(c['Emergency Contact Phone'])} />
                <Item k="T-shirt" v={c['T-shirt Size']} />
                <Item k="Sweatshirt" v={c['Sweatshirt Size']} />
              </dl>
            </section>
          </div>

          <section className="card" style={{ gap: 10 }}>
            <h2 style={{ margin: 0 }}>About her</h2>
            <dl className="profile" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, margin: 0 }}>
              <Item k="Favorite activities" v={Array.isArray(c['Favorite Activities']) ? c['Favorite Activities'].join(', ') : c['Favorite Activities']} />
              <Item k="Special talents" v={c['Special Talents']} />
              <Item k="Favorite food" v={c['Favorite Food']} />
              <Item k="Favorite song / singer" v={c['Favorite Song/Singer']} />
              <Item k="Heard about us" v={c['How Did You Hear About Us']} />
              <Item k="Favorite last year" v={c['Favorite Activity Last Year']} />
            </dl>
          </section>

          <section className="card" style={{ gap: 12 }}>
            <h2 style={{ margin: 0 }}>Your notes</h2>
            <form action={setRegistration} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input type="hidden" name="reg" value={reg.id} />
              <label className="f">Only you see these<textarea name="notes" rows={3} defaultValue={f['Admin Notes'] || ''} placeholder="Friends she wants in her bunk, things to remember…" /></label>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><SubmitButton className="btn btn-pink btn-sm">Save notes</SubmitButton></div>
            </form>
            <form action={setRegistration} style={{ display: 'flex', gap: 10, alignItems: 'center', borderTop: '1px solid #EEF0F7', paddingTop: 12 }}>
              <input type="hidden" name="reg" value={reg.id} />
              {f.Status === 'Cancelled'
                ? <><span className="muted" style={{ fontSize: 14 }}>This application is cancelled.</span><button className="btn btn-ghost btn-sm" name="status" value={f['Deposit Paid'] ? 'In' : 'Application submitted'}>Restore it</button></>
                : <><span className="muted" style={{ fontSize: 14 }}>Not coming after all?</span><button className="btn btn-ghost btn-sm" name="status" value="Cancelled">Mark as cancelled</button></>}
            </form>
          </section>
        </div>
      </div>
    </>
  );
}
