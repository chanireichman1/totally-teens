'use client';
import { useState } from 'react';

export type Photo = { src: string; full?: string; alt?: string; caption?: string; ar?: number };

// Masonry grid: every photo keeps its original shape. Click to view full size.
export default function Gallery({ photos, columns, rows }: { photos: Photo[]; columns?: number; rows?: number[] }) {
  const [open, setOpen] = useState<Photo | null>(null);
  if (!photos.length) return <p className="muted">No photos yet.</p>;
  return (
    <>
      {rows ? (
        // Justified rows: every photo in a row gets the same height, none is cropped.
        rows.reduce<{ start: number; out: React.ReactNode[] }>((acc, n, r) => {
          const group = photos.slice(acc.start, acc.start + n);
          acc.out.push(
            <div key={r} className="jrow">
              {group.map((p, i) => (
                <figure key={i} style={{ flex: `${p.ar || 1.333} 1 0%` }}>
                  <button onClick={() => setOpen(p)} aria-label={`Open photo ${acc.start + i + 1}`} style={{ all: 'unset', cursor: 'zoom-in', display: 'block' }}>
                    <img src={p.src} alt={p.alt || ''} loading="lazy" />
                  </button>
                  {p.caption && <figcaption>{p.caption}</figcaption>}
                </figure>
              ))}
            </div>,
          );
          acc.start += n;
          return acc;
        }, { start: 0, out: [] }).out
      ) : (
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
      )}
      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <img src={open.full || open.src} alt={open.alt || ''} />
          <button className="btn btn-ghost btn-sm" onClick={() => setOpen(null)}>Close</button>
        </div>
      )}
    </>
  );
}
