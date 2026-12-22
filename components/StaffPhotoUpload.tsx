'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { setStaffPhoto } from '@/app/admin/actions';
import { toast } from './Feedback';

export default function StaffPhotoUpload({ staffId, has }: { staffId: string; has: boolean }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();
  async function upload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setBusy(true); setErr('');
    try {
      const sig = await (await fetch('/api/upload-sign?kind=staff', { method: 'POST' })).json();
      if (sig.error) throw new Error(sig.error);
      const fd = new FormData();
      fd.append('file', file); fd.append('api_key', sig.apiKey); fd.append('timestamp', String(sig.timestamp));
      fd.append('signature', sig.signature); fd.append('folder', sig.folder); fd.append('type', sig.type);
      const res = await (await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, { method: 'POST', body: fd })).json();
      if (res.error) throw new Error(res.error.message);
      await setStaffPhoto(staffId, res.public_id);
      toast('Photo saved');
      router.refresh();
    } catch (e: any) { setErr(e.message || 'Upload failed'); }
    setBusy(false);
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
      <label className="btn btn-ghost btn-sm" style={{ cursor: busy ? 'wait' : 'pointer' }}>
        {busy ? 'Uploading…' : has ? 'Change photo' : 'Upload photo'}
        <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => upload(e.target.files)} />
      </label>
      {err && <span style={{ fontSize: 12, color: '#A1201A', maxWidth: 200, textAlign: 'center' }}>{err}</span>}
    </div>
  );
}
