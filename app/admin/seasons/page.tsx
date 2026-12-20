import { listSeasons, byIds, GRADES, shortGrade } from '@/lib/data';
import { createSeason, setActiveSeason, saveSeasonSettings, addBunk } from '../actions';

export default async function Seasons() {
  const seasons = await listSeasons();
  const active = seasons.find((s) => s.fields.Active);
  const bunks = active ? await byIds('Bunks', active.fields.Bunks || []) : [];
  const f = active?.fields || ({} as any);

  return (
    <>
      <div><h1 className="page-title" style={{ fontSize: 40 }}>Seasons &amp; settings</h1><p className="muted" style={{ margin: '4px 0 0' }}>Each summer is its own season. Families and campers stay; registrations, schedule, photos and staff are per season.</p></div>
      <div className="row">
        {active && (
          <form action={saveSeasonSettings} className="card main-col" style={{ gap: 16 }}>
            <h2 style={{ margin: 0 }}>{f.Season} settings</h2>
            <input type="hidden" name="season" value={active.id} />
            <label className="check"><input type="checkbox" name="open" defaultChecked={!!f['Registration Open']} /> Registration is open</label>
            <div className="fgrid">
              <label className="f">Totally Teens price<input name="tt" type="number" defaultValue={f['TT Price']} /></label>
              <label className="f">Beyond price<input name="beyond" type="number" defaultValue={f['Beyond Price']} /></label>
              <label className="f">Deposit per girl<input name="deposit" type="number" defaultValue={f['Deposit Per Girl']} /></label>
              <label className="f">Hours<input name="hours" defaultValue={f.Hours} /></label>
              <label className="f">TT start<input name="ttStart" type="date" defaultValue={f['TT Start']} /></label>
              <label className="f">TT end<input name="ttEnd" type="date" defaultValue={f['TT End']} /></label>
              <label className="f">Beyond start<input name="bStart" type="date" defaultValue={f['Beyond Start']} /></label>
              <label className="f">Beyond end<input name="bEnd" type="date" defaultValue={f['Beyond End']} /></label>
              <label className="f">Location<input name="location" defaultValue={f.Location} /></label>
              <label className="f">Payment link<input name="payment" type="url" defaultValue={f['Payment Link']} placeholder="https://…" /></label>
              <label className="f span2">Camp video (Google Drive link)<input name="video" type="url" defaultValue={f['Video URL']} /></label>
              <label className="f span2">Camp details parents agree to<textarea name="details" rows={8} defaultValue={f['Camp Details']} /></label>
            </div>
            <button className="btn btn-pink" style={{ alignSelf: 'flex-start' }}>Save settings</button>
          </form>
        )}
        <div className="side-col">
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ margin: 0 }}>Bunks</h2>
            {bunks.map((b) => <p key={b.id} style={{ margin: 0 }}>{b.fields['Bunk Name']} <span className="muted">· {shortGrade(b.fields.Grade)} · {(b.fields.Registrations || []).length} girls</span></p>)}
            <form action={addBunk} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              <input name="name" placeholder="7th Grade B" required style={{ flex: 1, padding: 8, borderRadius: 8, border: '1px solid var(--field)' }} />
              <select name="grade" style={{ padding: 8, borderRadius: 8, border: '1px solid var(--field)' }}>{GRADES.map((g) => <option key={g} value={g}>{shortGrade(g)}</option>)}</select>
              <button className="btn btn-ghost btn-sm">Add bunk</button>
            </form>
          </section>
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ margin: 0 }}>All seasons</h2>
            {seasons.map((s) => (
              <form key={s.id} action={setActiveSeason} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <input type="hidden" name="season" value={s.id} />
                <span><b>{s.fields.Season}</b> <span className="muted">· {(s.fields.Registrations || []).length} campers</span></span>
                {s.fields.Active ? <span className="pill pill-green">Active</span> : <button className="btn btn-ghost btn-sm">Make active</button>}
              </form>
            ))}
          </section>
          <form action={createSeason} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ margin: 0 }}>Start a new season</h2>
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>Copies prices, dates (moved to the new year), details and bunk names from the active season. Nothing from this year is changed.</p>
            <label className="f">Year<input name="year" type="number" defaultValue={(f.Year || new Date().getFullYear()) + 1} /></label>
            <label className="check" style={{ fontSize: 14 }}><input type="checkbox" name="copyBunks" defaultChecked /> Copy bunks</label>
            <button className="btn btn-navy btn-sm" style={{ alignSelf: 'flex-start' }}>Create season</button>
          </form>
        </div>
      </div>
    </>
  );
}
