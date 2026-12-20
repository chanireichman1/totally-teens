'use client';
import { useState } from 'react';
import { savePhotos } from '@/lib/photo-actions';

export default function PhotoUploader({ albums }: { albums: { id: string; name: string }[] }) {
  const [album, setAlbum] = useState(albums[0]?.id || '');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function upload(files: FileList | null) {
    if (!files?.length || !album) return;
    setBusy(true); setMsg('');
    try {
      const done: { publicId: string; width: number; height: number; name: string }[] = [];
      for (const [i, file] of Array.from(files).entries()) {
        setMsg(`Uploading ${i + 1} of ${files.length}…`);
        const sig = await (await fetch('/api/upload-sign', { method: 'POST' })).json();
        if (sig.error) throw new Error(sig.error);
        const fd = new FormData();
        fd.append('file', file); fd.append('api_key', sig.apiKey); fd.append('timestamp', String(sig.timestamp));
        fd.append('signature', sig.signature); fd.append('folder', sig.folder); fd.append('type', sig.type);
        const res = await (await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, { method: 'POST', body: fd })).json();
        if (res.error) throw new Error(res.error.message);
        done.push({ publicId: res.public_id, width: res.width, height: res.height, name: file.name });
      }
      await savePhotos(album, done);
      setMsg(`${done.length} photo${done.length > 1 ? 's' : ''} added.`);
    } catch (e: any) { setMsg(e.message || 'Upload failed'); }
    setBusy(false);
  }

  if (!albums.length) return <p className="muted">Create an album first (Director → Photos).</p>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <label className="f">Album<select value={album} onChange={(e) => setAlbum(e.target.value)}>{albums.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
      <label className="btn btn-pink" style={{ alignSelf: 'flex-start', cursor: busy ? 'wait' : 'pointer' }}>
        {busy ? 'Uploading…' : 'Choose photos'}
        <input type="file" accept="image/*" multiple hidden disabled={busy} onChange={(e) => upload(e.target.files)} />
      </label>
      {msg && <p className="muted" style={{ margin: 0 }}>{msg}</p>}
    </div>
  );
}
