'use client';
import { useActionState } from 'react';
import { applyStaff, postBunkUpdate } from './actions';

const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const GOOD = ['Sports', 'Dance', 'Music', 'Art', 'Baking', 'Drama', 'Photography', 'Other'];

export function ApplyForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(applyStaff, {} as { error?: string; ok?: boolean });
  if (state.ok) return <p className="notice notice-ok">Application sent! You&apos;ll see updates on this page.</p>;
  return (
    <form action={action} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <h2 style={{ margin: 0 }}>Staff application</h2>
      <div className="fgrid">
        <label className="f">Full name<input name="name" required /></label>
        <label className="f">Phone<input name="phone" type="tel" required pattern="[0-9+()\- ]{9,}" title="Numbers only, e.g. 054-123-4567" placeholder="054-123-4567" /></label>
        <label className="f">Email<input value={email} disabled /></label>
        <label className="f">Birth date<input name="birth" type="date" /></label>
        <label className="f">Position<select name="position"><option>Counselor</option><option>Head Counselor</option><option>Media</option><option>Assistant</option></select></label>
        <label className="f">Can you be there all dates?<select name="available"><option>Yes</option><option>No</option></select></label>
        <label className="f span2">If not, which dates are you away?<input name="away" /></label>
        <fieldset className="f span2" style={{ border: 0, padding: 0, margin: 0 }}><legend style={{ marginBottom: 8 }}>What are you good at?</legend>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>{GOOD.map((g) => <label key={g} className="check" style={{ fontSize: 14 }}><input type="checkbox" name="goodAt" value={g} /> {g}</label>)}</div>
        </fieldset>
        <label className="f span2">Experience (camps, groups, babysitting…)<textarea name="experience" rows={3} required /></label>
        <label className="f span2">Why do you want to be on Totally Teens staff?<textarea name="why" rows={2} /></label>
        <label className="f">Reference 1 · name &amp; phone<input name="ref1" required /></label>
        <label className="f">Reference 2 · name &amp; phone<input name="ref2" /></label>
        <label className="f">T-shirt size<select name="tshirt"><option value="">Choose…</option>{SIZES.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="f">Sweatshirt size<select name="sweat"><option value="">Choose…</option>{SIZES.map((x) => <option key={x}>{x}</option>)}</select></label>
      </div>
      {state.error && <p className="notice notice-err" style={{ margin: 0 }}>{state.error}</p>}
      <button className="btn btn-pink" disabled={pending} style={{ alignSelf: 'flex-start' }}>{pending ? 'Sending…' : 'Submit application'}</button>
    </form>
  );
}

export function BunkUpdateForm({ bunks }: { bunks: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(postBunkUpdate, {} as { error?: string; ok?: boolean });
  return (
    <form action={action} key={state.ok ? Date.now() : 'f'} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <label className="f">Bunk<select name="bunk">{bunks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
      <label className="f">Title<input name="title" required /></label>
      <label className="f">Message for parents<textarea name="message" rows={3} /></label>
      {state.error && <p className="notice notice-err" style={{ margin: 0 }}>{state.error}</p>}
      {state.ok && <p className="notice notice-ok" style={{ margin: 0 }}>Posted to the bunk page.</p>}
      <button className="btn btn-navy btn-sm" disabled={pending} style={{ alignSelf: 'flex-start' }}>{pending ? 'Posting…' : 'Post update'}</button>
    </form>
  );
}
