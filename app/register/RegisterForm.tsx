'use client';
import { useActionState, useRef, useState } from 'react';
import { submitApplication } from './actions';

export type Daughter = { id?: string; first: string; last: string; school: string; medical: string; tshirt: string; sweat: string; grade: string; registered?: boolean; returning?: boolean; aged?: boolean };
type Fam = Record<'familyName' | 'motherName' | 'motherPhone' | 'motherEmail' | 'fatherName' | 'fatherPhone' | 'address' | 'homePhone', string>;

const SCHOOLS = ['Bais Yakov Harama', 'Mishkenot Daat', 'Bais Yakov Rama Gimmel', 'Bais Yakov Derech Emuna (Gimmel 2)', 'Darkei Rachel', 'Ohel Chasia (Telz Stone)', 'Other'];
const SIZES = ['12', '14', '16', '18', 'Y (XS)', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
const KUPOT = ['מאוחדת', 'מכבי', 'כללית', 'לאומית'];
const GRADES = [['6th Grade', '6th grade'], ['7th Grade', '7th grade'], ['8th Grade (Beyond!)', '8th grade · Beyond']];
const nis = (n: number) => `₪${n.toLocaleString('en-US')}`;

export default function RegisterForm({ season, family, daughters: initial, returning }: { season: { name: string; tt: number; beyond: number; deposit: number; details: string }; family: Fam; daughters: Daughter[]; returning: boolean }) {
  const [state, action, pending] = useActionState(submitApplication, {} as { error?: string });
  const [daughters, setDaughters] = useState<(Daughter & { include: boolean; open: boolean })[]>(
    initial.length
      ? initial.map((d) => ({ ...d, include: !d.registered && !d.aged && !!d.grade, open: false }))
      : [{ first: '', last: family.familyName, school: '', medical: '', tshirt: '', sweat: '', grade: '', include: true, open: true }],
  );
  const set = (i: number, patch: Partial<Daughter & { include: boolean; open: boolean }>) => setDaughters((ds) => ds.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  const chosen = daughters.filter((d) => d.include && !d.registered);
  const price = (g: string) => (g.startsWith('8') ? season.beyond : g ? season.tt : 0);
  const total = chosen.reduce((a, d) => a + price(d.grade), 0);
  const [step, setStep] = useState(1);
  const box = useRef<HTMLDivElement>(null);
  // Check the fields on this step before moving on.
  const next = () => {
    const els = Array.from(box.current?.querySelectorAll<HTMLInputElement>(`[data-step="${step}"] input, [data-step="${step}"] select, [data-step="${step}"] textarea`) || []);
    for (const el of els) if (!el.checkValidity()) { el.reportValidity(); return; }
    if (step === 2 && chosen.length === 0) { alert('Choose at least one daughter to register.'); return; }
    setStep(step + 1); window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const STEPS = ['Family', 'Your daughters', 'Agree & send'];

  return (
    <form action={action} className="page-body" onKeyDown={(e) => { if (e.key === 'Enter' && step < 3 && (e.target as HTMLElement).tagName !== 'TEXTAREA') { e.preventDefault(); next(); } }}>
      <div>
        <h1 className="page-title">{season.name} application</h1>
        <p style={{ margin: '4px 0 0', fontSize: 17, color: 'var(--ink2)' }}>{returning ? 'Welcome back! Your details from last year are filled in.' : 'One form for your whole family. Add each daughter below.'}</p>
      </div>
      <ol className="steps" style={{ maxWidth: 720 }}>{STEPS.map((l, i) => <li key={l} className={i + 1 < step ? 'done' : i + 1 === step ? 'now' : 'todo'} style={{ cursor: i + 1 < step ? 'pointer' : undefined }} onClick={() => i + 1 < step && setStep(i + 1)}>{i + 1} · {l}{i + 1 < step ? ' ✓' : ''}</li>)}</ol>

      <div className="row">
        <div className="main-col" ref={box}>
          <section className="card" data-step="1" style={{ display: step === 1 ? undefined : 'none' }}>
            <h2>Family details</h2>
            <div className="fgrid">
              <label className="f span2">Family last name<input name="familyName" defaultValue={family.familyName} required /></label>
              <label className="f">Mother&apos;s name<input name="motherName" defaultValue={family.motherName} required /></label>
              <label className="f">Mother&apos;s cell<input name="motherPhone" type="tel" pattern="[0-9+()\- ]{9,}" title="Numbers only, e.g. 054-123-4567" defaultValue={family.motherPhone} required /></label>
              <label className="f">Father&apos;s name<input name="fatherName" defaultValue={family.fatherName} /></label>
              <label className="f">Father&apos;s cell<input name="fatherPhone" type="tel" pattern="[0-9+()\- ]{9,}" title="Numbers only, e.g. 054-123-4567" defaultValue={family.fatherPhone} /></label>
              <label className="f">Address<input name="address" defaultValue={family.address} required /></label>
              <label className="f">Home phone<input name="homePhone" type="tel" pattern="[0-9+()\- ]{9,}" title="Numbers only, e.g. 054-123-4567" defaultValue={family.homePhone} /></label>
              <label className="f span2">Email for updates<input name="motherEmail" type="email" defaultValue={family.motherEmail} /></label>
            </div>
          </section>

          <input type="hidden" name="count" value={daughters.length} />
          <div data-step="2" style={{ display: step === 2 ? 'flex' : 'none', flexDirection: 'column', gap: 24 }}>
          {daughters.map((d, i) => (
            <section key={i} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18, opacity: d.registered ? 0.7 : 1 }}>
              <input type="hidden" name={`d${i}_id`} value={d.id || ''} />
              <input type="hidden" name={`d${i}_include`} value={d.include && !d.registered ? 'on' : ''} />
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <div>
                  <h2 style={{ margin: 0 }}>{d.first ? `${d.first} ${d.last}` : 'New daughter'}</h2>
                  {d.returning && <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>{d.registered ? `Already registered for ${season.name}` : d.aged ? 'Finished 8th grade last year' : 'Returning camper'}</p>}
                </div>
                {d.returning && !d.registered && (
                  <label className="check" style={{ fontWeight: 700 }}><input type="checkbox" checked={d.include} onChange={(e) => set(i, { include: e.target.checked })} /> Register for {season.name}</label>
                )}
              </div>
              {d.include && !d.registered && (
                <>
                  <fieldset style={{ border: 0, margin: 0, padding: 0 }} className="f">
                    <legend style={{ marginBottom: 8 }}>Grade she&apos;s finishing</legend>
                    <div className="seg">
                      {GRADES.map(([val, label]) => (
                        <label key={val}><input type="radio" name={`d${i}_grade`} value={val} checked={d.grade === val} onChange={() => set(i, { grade: val })} required /><span>{label}</span></label>
                      ))}
                    </div>
                  </fieldset>
                  {d.grade && <p className="notice" style={{ background: 'var(--cream)', margin: 0 }}>{d.grade.startsWith('8') ? 'Totally Teens Beyond' : 'Totally Teens'} · {nis(price(d.grade))}</p>}
                  {(!d.returning || d.open) ? (
                    <div className="fgrid">
                      <label className="f">First name<input name={`d${i}_first`} value={d.first} onChange={(e) => set(i, { first: e.target.value })} required /></label>
                      <label className="f">Last name<input name={`d${i}_last`} value={d.last} onChange={(e) => set(i, { last: e.target.value })} /></label>
                      <label className="f">School<select name={`d${i}_school`} defaultValue={d.school}><option value="">Choose…</option>{SCHOOLS.map((x) => <option key={x}>{x}</option>)}</select></label>
                      <label className="f">Her cell (optional)<input name={`d${i}_cell`} type="tel" pattern="[0-9+()\- ]{9,}" title="Numbers only, e.g. 054-123-4567" /></label>
                      <label className="f span2">Allergies / important medical info<textarea name={`d${i}_medical`} rows={2} defaultValue={d.medical} /></label>
                      <label className="f">Kupat Cholim<select name={`d${i}_kupah`} defaultValue=""><option value="">Choose…</option>{KUPOT.map((x) => <option key={x}>{x}</option>)}</select></label>
                      <label className="f">Doctor name &amp; number<input name={`d${i}_doctor`} /></label>
                      <label className="f">T.Z. number<input name={`d${i}_tz`} inputMode="numeric" /></label>
                      <label className="f">Emergency contact &amp; relationship<input name={`d${i}_emName`} /></label>
                      <label className="f">Emergency contact phone<input name={`d${i}_emPhone`} type="tel" pattern="[0-9+()\- ]{9,}" title="Numbers only, e.g. 054-123-4567" /></label>
                      <label className="f">T-shirt size<select name={`d${i}_tshirt`} defaultValue={d.tshirt}><option value="">Choose…</option>{SIZES.map((x) => <option key={x}>{x}</option>)}</select></label>
                      <label className="f">Sweatshirt size<select name={`d${i}_sweat`} defaultValue={d.sweat}><option value="">Choose…</option>{SIZES.map((x) => <option key={x}>{x}</option>)}</select></label>
                      <details className="span2" style={{ borderTop: '1px solid #EEF0F7', paddingTop: 16 }}>
                        <summary style={{ fontWeight: 700, cursor: 'pointer' }}>Getting to know her (optional)</summary>
                        <div className="fgrid" style={{ marginTop: 14 }}>
                          <label className="f">Favorite activities<input name={`d${i}_favAct`} /></label>
                          <label className="f">Special talents<input name={`d${i}_talents`} /></label>
                          <label className="f">Favorite food<input name={`d${i}_food`} /></label>
                          <label className="f">Favorite color<input name={`d${i}_color`} /></label>
                          <label className="f">Favorite song / singer<input name={`d${i}_song`} /></label>
                          <label className="f">How did you hear about us?<input name={`d${i}_heard`} /></label>
                        </div>
                      </details>
                    </div>
                  ) : (
                    <>
                      <input type="hidden" name={`d${i}_first`} value={d.first} /><input type="hidden" name={`d${i}_last`} value={d.last} />
                      <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => set(i, { open: true })}>Update her details (medical, sizes…)</button>
                    </>
                  )}
                </>
              )}
            </section>
          ))}
          <button type="button" className="btn" style={{ border: '1.5px dashed #9AA3CC', background: 'transparent', color: 'var(--navy)', borderRadius: 14, padding: 16 }}
            onClick={() => setDaughters((ds) => [...ds, { first: '', last: family.familyName, school: '', medical: '', tshirt: '', sweat: '', grade: '', include: true, open: true }])}>
            + Add another daughter
          </button>
          </div>

          <section className="card" data-step="3" style={{ display: step === 3 ? 'flex' : 'none', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0 }}>Agreements</h2>
            {season.details && <details><summary style={{ fontWeight: 700, cursor: 'pointer' }}>Read the camp details</summary><p style={{ whiteSpace: 'pre-line', lineHeight: 1.6 }}>{season.details}</p></details>}
            <label className="check"><input type="checkbox" name="agree" required /> I have read and agree to the camp details.</label>
            <label className="check"><input type="checkbox" name="trips" required /> I give permission for my daughters to attend trips and the overnight. I understand counselors are not responsible for any injury or illness during trips.</label>
            <label className="check"><input type="checkbox" name="rules" required /> My daughters will follow Bais Yaakov rules at camp.</label>
          </section>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            {step > 1 ? <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>‹ Back</button> : <span />}
            {step < 3 && <button type="button" className="btn btn-pink" onClick={next}>Next: {STEPS[step]} ›</button>}
          </div>
        </div>

        <aside className="side-col" style={{ position: 'sticky', top: 90 }}>
          <div style={{ background: 'var(--navy)', color: '#fff', borderRadius: 20, padding: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: 18, fontWeight: 800 }}>Summary</h2>
            {chosen.length === 0 && <p style={{ margin: 0, color: '#C9CFE6' }}>No daughters selected yet.</p>}
            {chosen.map((d, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15 }}><span>{d.first || 'Daughter'} · {d.grade ? (d.grade.startsWith('8') ? 'Beyond' : 'Totally Teens') : 'choose a grade'}</span><b>{d.grade ? nis(price(d.grade)) : '—'}</b></div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,.2)', paddingTop: 14 }}><span>Total</span><b>{nis(total)}</b></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,.1)', borderRadius: 12, padding: '14px 16px' }}>
              <span style={{ fontWeight: 700 }}>Deposit due next<span style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#C9CFE6' }}>{nis(season.deposit)} per girl</span></span>
              <span className="display" style={{ fontSize: 24, color: 'var(--yellow)' }}>{nis(season.deposit * chosen.length)}</span>
            </div>
            {state?.error && <p className="notice notice-err" style={{ margin: 0 }}>{state.error}</p>}
            {step === 3 ? <button className="btn btn-pink" disabled={pending}>{pending ? 'Sending…' : 'Submit application'}</button> : <button type="button" className="btn btn-pink" onClick={next}>Next: {STEPS[step]} ›</button>}
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: '#C9CFE6' }}>Step {step} of 3. After you send it you&apos;ll pay the deposit online or arrange cash. The balance is due before camp.</p>
          </div>
        </aside>
      </div>
    </form>
  );
}
