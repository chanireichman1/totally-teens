'use client';
import { useState } from 'react';

// Shows a poster; on click swaps in the Google Drive player.
export default function VideoPlayer({ url, poster }: { url?: string; poster: string }) {
  const [play, setPlay] = useState(false);
  const m = url?.match(/\/d\/([^/]+)/);
  const embed = m ? `https://drive.google.com/file/d/${m[1]}/preview` : url;
  return (
    <div className="zm" style={{ position: 'relative', borderRadius: 24, overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,.3)', aspectRatio: '16 / 9', background: '#000' }}>
      {play && embed ? (
        <iframe src={embed} title="Camp video" allow="autoplay; fullscreen" allowFullScreen style={{ width: '100%', height: '100%', border: 0 }} />
      ) : (
        <>
          <img src={poster} alt="Last summer at Totally Teens" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          <button className="lift" aria-label="Play camp video" onClick={() => setPlay(true)} style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: 96, height: 96, borderRadius: '50%', border: 0, background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 30px rgba(0,0,0,.3)' }}>
            <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="#D6367F"><path d="M7 4l14 8-14 8z" /></svg>
          </button>
        </>
      )}
    </div>
  );
}
