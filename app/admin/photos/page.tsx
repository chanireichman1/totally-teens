import { getActiveSeason, byIds } from '@/lib/data';
import { albumsFor, photosOf } from '@/lib/albums';
import { cloudinaryReady } from '@/lib/photos';
import { createAlbum } from '../actions';
import PhotoUploader from '@/components/PhotoUploader';
import Albums from '@/components/Albums';

export default async function Photos() {
  const season = await getActiveSeason();
  if (!season) return <h1 className="page-title">No active season</h1>;
  const [albums, bunks] = await Promise.all([albumsFor(season, 'all'), byIds('Bunks', season.fields.Bunks || [])]);
  const photos = await photosOf(albums, 1000);

  return (
    <>
      <div className="ahead"><div><span className="script">For parents</span><h1>Photos</h1><p>Photos are private. Each album is shown only to the bunks you choose. Click an album to see its photos.</p></div></div>
      {!cloudinaryReady() && <p className="notice notice-err">Photo storage (Cloudinary) isn&apos;t connected yet. Add CLOUDINARY_URL in Netlify.</p>}
      <div className="row">
        <section className="card main-col" style={{ gap: 16 }}>
          <h2 style={{ margin: 0 }}>Albums <span className="muted" style={{ fontSize: 16 }}>· {albums.length}</span></h2>
          {albums.length ? <Albums canRemove albums={albums.map((a) => ({ id: a.id, name: a.fields.Album, date: a.fields.Date }))} photos={photos} /> : <p className="muted">No albums yet. Create one on the right.</p>}
        </section>
        <div className="side-col">
          <section className="card"><h2>Upload photos</h2><PhotoUploader albums={albums.map((a) => ({ id: a.id, name: a.fields.Album }))} /></section>
          <form action={createAlbum} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ margin: 0 }}>New album</h2>
            <label className="f">Name<input name="name" placeholder="Boating trip" required /></label>
            <label className="f">Date<input name="date" type="date" /></label>
            <fieldset className="f" style={{ border: 0, padding: 0, margin: 0 }}><legend style={{ marginBottom: 8 }}>Who can see it</legend>
              <label className="check" style={{ fontSize: 14 }}><input type="checkbox" name="everyone" /> All camp families</label>
              {bunks.map((b) => <label key={b.id} className="check" style={{ fontSize: 14 }}><input type="checkbox" name="bunks" value={b.id} /> {b.fields['Bunk Name']}</label>)}
            </fieldset>
            <button className="btn btn-navy btn-sm" style={{ alignSelf: 'flex-start' }}>Create album</button>
          </form>
        </div>
      </div>
    </>
  );
}
