'use client';
import { useEffect, useState } from 'react';
import RemoveButton from './RemoveButton';
import type { Photo } from './Gallery';

type A = { id: string; name: string; date?: string };
type P = Photo & { id?: string; album: string };
const day = (d?: string) => (d ? new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : '');

// Album covers first. Click an album to scroll through its photos; click a photo to see it big, with arrows.
export default function Albums({ albums, photos, canRemove }: { albums: A[]; photos: P[]; canRemove?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const [big, setBig] = useState<number | null>(null);
  const list = albums.map((a) => ({ ...a, photos: photos.filter((p) => p.album === a.id) })).filter((a) => a.photos.length || canRemove);
  const cur = list.find((a) => a.id === open);
  const pics = cur?.photos || [];

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') big !== null ? setBig(null) : setOpen(null);
      if (big !== null && e.key === 'ArrowRight') setBig((big + 1) % pics.length);
      if (big !== null && e.key === 'ArrowLeft') setBig((big - 1 + pics.length) % pics.length);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = ''; };
  }, [open, big, pics.length]);

  if (!list.length) return <p className="muted">Photos appear here during camp.</p>;
  return (
    <>
      <div className="album-grid">
        {list.map((a) => (
          <button key={a.id} className="album" onClick={() => { setOpen(a.id); setBig(null); }}>
            <span className="album-cover">
              {a.photos.slice(0, 3).map((p, i) => <img key={i} src={p.src} alt="" loading="lazy" className={`c${i}`} />)}
              {!a.photos.length && <span className="muted" style={{ fontSize: 13 }}>No photos yet</span>}
            </span>
            <b>{a.name}</b>
            <span className="muted">{[day(a.date), `${a.photos.length} photo${a.photos.length === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}</span>
          </button>
        ))}
      </div>

      {cur && (
        <div className="album-view" role="dialog" aria-modal="true" aria-label={cur.name}>
          <div className="album-bar">
            <div><b>{cur.name}</b><span>{[day(cur.date), `${pics.length} photos`].filter(Boolean).join(' · ')}</span></div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {canRemove && <RemoveButton table="Albums" id={cur.id} what={`the album "${cur.name}"`} label="Remove album" />}
              <button className="btn btn-ghost btn-sm" onClick={() => setOpen(null)}>✕ Close</button>
            </div>
          </div>
          <div className="album-scroll">
            <div className="masonry">
              {pics.map((p, i) => (
                <figure key={p.id || i} style={{ position: 'relative' }}>
                  <button onClick={() => setBig(i)} aria-label={`Open photo ${i + 1}`} style={{ all: 'unset', cursor: 'zoom-in', display: 'block' }}><img src={p.src} alt={p.alt || ''} loading="lazy" /></button>
                  {canRemove && p.id && <span className="photo-x"><RemoveButton table="Photos" id={p.id} what="this photo" label="×" className="xbtn" /></span>}
                </figure>
              ))}
            </div>
            {!pics.length && <p className="muted" style={{ color: '#C9CFE6' }}>No photos in this album yet.</p>}
          </div>
          {big !== null && pics[big] && (
            <div className="lightbox" onClick={() => setBig(null)}>
              <button className="lb-nav prev" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); setBig((big - 1 + pics.length) % pics.length); }}>‹</button>
              <img src={pics[big].full || pics[big].src} alt={pics[big].alt || ''} onClick={(e) => e.stopPropagation()} />
              <button className="lb-nav next" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); setBig((big + 1) % pics.length); }}>›</button>
              <span className="lb-count">{big + 1} / {pics.length}</span>
            </div>
          )}
        </div>
      )}
    </>
  );
}
