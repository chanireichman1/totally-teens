'use client';
import { useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';

/** Ask the page to show a short "Saved" message. */
export function toast(msg: string, undo?: () => void | Promise<void>) {
  window.dispatchEvent(new CustomEvent('tt-toast', { detail: { msg, undo } }));
}

/** A submit button that shows "Saving…" while the form saves, then a toast. */
export function SubmitButton({ children, done = 'Saved', pendingText = 'Saving…', className = 'btn btn-pink', ...rest }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & { done?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  const was = useRef(false);
  useEffect(() => {
    if (was.current && !pending && done) toast(done);
    was.current = pending;
  }, [pending, done]);
  return (
    <button {...rest} className={`${className}${pending ? ' is-saving' : ''}`} disabled={pending || rest.disabled} aria-busy={pending}>
      {pending ? pendingText : children}
    </button>
  );
}

/** Shows toasts anywhere on the page. Put once in the layout. */
export function Toaster() {
  const [msg, setMsg] = useState<{ msg: string; undo?: () => void | Promise<void> } | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const on = (e: Event) => { const d = (e as CustomEvent).detail; setMsg(d); clearTimeout(t); t = setTimeout(() => setMsg(null), d.undo ? 7000 : 3200); };
    window.addEventListener('tt-toast', on);
    return () => { window.removeEventListener('tt-toast', on); clearTimeout(t); };
  }, []);
  if (!msg) return null;
  return (
    <div className="toast" role="status" aria-live="polite"><b>✓</b>{msg.msg}
      {msg.undo && <button type="button" className="toast-undo" onClick={async () => { const u = msg.undo!; setMsg(null); await u(); }}>Undo</button>}
    </div>
  );
}
