'use client';
import { useState } from 'react';

export type Photo = { src: string; full?: string; alt?: string; caption?: string };

// Masonry grid: every photo keeps its original shape. Click to view full size.
export default function Gallery({ photos, columns }: { photos: Photo[]; columns?: number }) {
  const [open, setOpen] = useState<Photo | null>(null);
  if (!photos.length) return <p className="muted">No photos yet.</p>;
  return (
    <>
      <div className="masonry" style={columns ? { columns: `${columns} 200px` } : undefined}>
        {photos.map((p, i) => (
          <figure key={i}>
            <button onClick={() => setOpen(p)} aria-label={`Open photo ${i + 1}`} style={{ all: 'unset', cursor: 'zoom-in', display: 'block' }}>
              <img src={p.src} alt={p.alt || ''} loading="lazy" />
            </button>
            {p.caption && <figcaption>{p.caption}</figcaption>}
          </figure>
        ))}
      </div>
      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <img src={open.full || open.src} alt={open.alt || ''} />
          <button className="btn btn-ghost btn-sm" onClick={() => setOpen(null)}>Close</button>
        </div>
      )}
    </>
  );
}
