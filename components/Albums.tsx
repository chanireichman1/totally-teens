'use client';
import { useState } from 'react';
import Gallery, { type Photo } from './Gallery';

export default function Albums({ albums, photos }: { albums: { id: string; name: string }[]; photos: (Photo & { album: string })[] }) {
  const [sel, setSel] = useState<string>('all');
  const shown = sel === 'all' ? photos : photos.filter((p) => p.album === sel);
  const count = (id: string) => photos.filter((p) => p.album === id).length;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} role="tablist" aria-label="Albums">
        {[{ id: 'all', name: 'All photos' }, ...albums].map((a) => (
          <button key={a.id} role="tab" aria-selected={sel === a.id} onClick={() => setSel(a.id)} className={`btn btn-sm ${sel === a.id ? 'btn-navy' : 'btn-ghost'}`}>
            {a.name}{a.id !== 'all' ? ` · ${count(a.id)}` : ''}
          </button>
        ))}
      </div>
      <Gallery photos={shown} />
    </div>
  );
}
