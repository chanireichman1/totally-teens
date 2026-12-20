import { getActiveSeason, byIds, GRADES } from '@/lib/data';
import { postAnnouncement, setAnnouncementStatus } from '../actions';
import { fmtDate } from '@/lib/format';

export default async function Announcements() {
  const season = await getActiveSeason();
  if (!season) return <h1 className="page-title">No active season</h1>;
  const [items, bunks] = await Promise.all([byIds('Announcements', season.fields.Announcements || []), byIds('Bunks', season.fields.Bunks || [])]);
  items.sort((a, b) => String(b.fields['Post At'] || b.createdTime).localeCompare(String(a.fields['Post At'] || a.createdTime)));

  return (
    <>
      <div><h1 className="page-title" style={{ fontSize: 40 }}>Announcements</h1><p className="muted" style={{ margin: '4px 0 0' }}>Post once. It shows on the right family pages, bunk pages or staff portal.</p></div>
      <div className="row">
        <form action={postAnnouncement} className="card main-col" style={{ gap: 18 }}>
          <h2 style={{ margin: 0 }}>New announcement</h2>
          <fieldset className="f" style={{ border: 0, padding: 0, margin: 0 }}><legend style={{ marginBottom: 10 }}>Send to</legend>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>{['All parents', ...GRADES, 'Staff'].map((a) => <label key={a} className="check" style={{ fontSize: 14 }}><input type="checkbox" name="audience" value={a} /> {a}</label>)}</div>
          </fieldset>
          {bunks.length > 0 && (
            <fieldset className="f" style={{ border: 0, padding: 0, margin: 0 }}><legend style={{ marginBottom: 10 }}>Or specific bunks</legend>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>{bunks.map((b) => <label key={b.id} className="check" style={{ fontSize: 14 }}><input type="checkbox" name="bunks" value={b.id} /> {b.fields['Bunk Name']}</label>)}</div>
            </fieldset>
          )}
          <label className="f">Title<input name="title" required /></label>
          <label className="f">Message<textarea name="message" rows={6} /></label>
          <div className="fgrid">
            <label className="f">Post later (optional)<input name="postAt" type="datetime-local" /></label>
            <label className="check" style={{ alignSelf: 'end', fontSize: 14 }}><input type="checkbox" name="pinned" /> Pin to top</label>
          </div>
          <div style={{ display: 'flex', gap: 10, borderTop: '1px solid #EEF0F7', paddingTop: 18 }}>
            <button className="btn btn-pink">Post</button>
            <button className="btn btn-ghost" name="draft" value="1">Save draft</button>
          </div>
        </form>
        <section className="card side-col" style={{ gap: 0 }}>
          <h2>Recent</h2>
          {items.length === 0 && <p className="muted">Nothing posted yet.</p>}
          {items.slice(0, 20).map((a) => (
            <div key={a.id} style={{ borderBottom: '1px solid #EEF0F7', padding: '10px 0', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b style={{ fontSize: 14 }}>{a.fields.Title}</b><span className={`pill ${a.fields.Status === 'Posted' ? 'pill-green' : a.fields.Status === 'Scheduled' ? 'pill-yellow' : 'pill-gray'}`} style={{ fontSize: 11 }}>{a.fields.Status}</span></div>
              <span className="muted" style={{ fontSize: 12 }}>{[...(a.fields.Audience || []), ...bunks.filter((b) => (a.fields.Bunks || []).includes(b.id)).map((b) => b.fields['Bunk Name'])].join(', ') || '—'} · {fmtDate(String(a.fields['Post At'] || a.createdTime).slice(0, 10))}{a.fields['Posted By'] ? ` · ${a.fields['Posted By']}` : ''}</span>
              <form action={setAnnouncementStatus} style={{ display: 'flex', gap: 6 }}>
                <input type="hidden" name="id" value={a.id} />
                {a.fields.Status !== 'Posted' && <button className="btn btn-ghost btn-sm" name="status" value="Posted">Post now</button>}
                {a.fields.Status !== 'Draft' && <button className="btn btn-ghost btn-sm" name="status" value="Draft">Hide</button>}
              </form>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
