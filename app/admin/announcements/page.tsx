import { SubmitButton } from '@/components/Feedback';
import { getActiveSeason, byIds } from '@/lib/data';
import { postAnnouncement, setAnnouncementStatus } from '../actions';
import { fmtDate } from '@/lib/format';

export default async function Announcements({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const sp = await searchParams;
  const season = await getActiveSeason();
  if (!season) return <h1 className="page-title">No active season</h1>;
  const [items, bunks] = await Promise.all([byIds('Announcements', season.fields.Announcements || []), byIds('Bunks', season.fields.Bunks || [])]);
  bunks.sort((a, b) => String(a.fields['Bunk Name']).localeCompare(String(b.fields['Bunk Name'])));
  items.sort((a, b) => String(b.fields['Post At'] || b.createdTime).localeCompare(String(a.fields['Post At'] || a.createdTime)));

  const view = sp.view || 'all';
  const audienceOf = (a: (typeof items)[number]) => [
    ...((a.fields.Audience || []).includes('All parents') ? ['All parents'] : []),
    ...bunks.filter((b) => (a.fields.Bunks || []).includes(b.id)).map((b) => b.fields['Bunk Name']),
    ...((a.fields.Audience || []).filter((x: string) => x !== 'All parents' && x !== 'Staff')),
    ...((a.fields.Audience || []).includes('Staff') ? ['Staff'] : []),
  ];
  const live = items.filter((a) => a.fields.Status !== 'Archived');
  const shown = live.filter((a) => {
    if (view === 'all') return true;
    if (view === 'staff') return (a.fields.Audience || []).includes('Staff');
    // A bunk sees what was sent to it and to all parents
    const b = bunks.find((x) => x.id === view);
    return (a.fields.Bunks || []).includes(view) || (a.fields.Audience || []).includes('All parents') || (b && (a.fields.Audience || []).includes(b.fields.Grade));
  });

  return (
    <>
      <div className="ahead"><div><span className="script">For parents and staff</span><h1>Announcements</h1><p>Pick who it goes to. It shows on their family page, bunk page or staff portal.</p></div></div>
      <div className="row">
        <form action={postAnnouncement} className="card main-col" style={{ gap: 18 }}>
          <h2 style={{ margin: 0 }}>New announcement</h2>
          <fieldset className="f" style={{ border: 0, padding: 0, margin: 0 }}><legend style={{ marginBottom: 10 }}>Send to</legend>
            <div className="toggles">
              <label><input type="checkbox" name="to" value="parents" /><span>All parents</span></label>
              {bunks.map((b) => <label key={b.id}><input type="checkbox" name="to" value={b.id} /><span>{b.fields['Bunk Name']}</span></label>)}
              <label><input type="checkbox" name="to" value="staff" /><span>Staff</span></label>
            </div>
          </fieldset>
          <label className="f">Title<input name="title" required /></label>
          <label className="f">Message<textarea name="message" rows={6} /></label>
          <div className="fgrid">
            <label className="f">Post later (optional)<input name="postAt" type="datetime-local" /></label>
            <label className="check" style={{ alignSelf: 'end', fontSize: 14 }}><input type="checkbox" name="pinned" /> Pin to top</label>
          </div>
          <div style={{ display: 'flex', gap: 10, borderTop: '1px solid #EEF0F7', paddingTop: 18 }}>
            <SubmitButton className="btn btn-pink" done="Posted">Post</SubmitButton>
            <button className="btn btn-ghost" name="draft" value="1">Save draft</button>
          </div>
        </form>
        <section className="card side-col" style={{ gap: 10 }}>
          <h2 style={{ margin: 0 }}>Sent</h2>
          <div className="tabs" style={{ flexWrap: 'wrap' }}>
            {[['all', 'All'], ...bunks.map((b) => [b.id, String(b.fields['Bunk Name']).replace(' Bunk', '')]), ['staff', 'Staff']].map(([k, l]) => <a key={k} href={`?view=${k}`} className={view === k ? 'on' : ''}>{l}</a>)}
          </div>
          {view !== 'all' && view !== 'staff' && <p className="muted" style={{ margin: 0, fontSize: 13 }}>Everything this bunk&apos;s parents see, including messages to all parents.</p>}
          {shown.length === 0 && <p className="muted">Nothing here yet.</p>}
          {shown.slice(0, 30).map((a) => (
            <div key={a.id} style={{ borderBottom: '1px solid #EEF0F7', padding: '10px 0', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b style={{ fontSize: 14 }}>{a.fields.Title}</b><span className={`pill ${a.fields.Status === 'Posted' ? 'pill-green' : a.fields.Status === 'Scheduled' ? 'pill-yellow' : 'pill-gray'}`} style={{ fontSize: 11 }}>{a.fields.Status}</span></div>
              {a.fields.Message && <p style={{ margin: 0, fontSize: 13, color: 'var(--ink2)', whiteSpace: 'pre-line', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{a.fields.Message}</p>}
              <span className="muted" style={{ fontSize: 12 }}>{audienceOf(a).join(', ') || '—'} · {fmtDate(String(a.fields['Post At'] || a.createdTime).slice(0, 10))}{a.fields['Posted By'] ? ` · ${a.fields['Posted By']}` : ''}</span>
              <form action={setAnnouncementStatus} style={{ display: 'flex', gap: 6 }}>
                <input type="hidden" name="id" value={a.id} />
                {a.fields.Status !== 'Posted' && <button className="btn btn-ghost btn-sm" name="status" value="Posted">Post now</button>}
                {a.fields.Status !== 'Draft' && <button className="btn btn-ghost btn-sm" name="status" value="Draft">Hide</button>}
                <button className="btn-remove" name="status" value="Archived">Remove</button>
              </form>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
