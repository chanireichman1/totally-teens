'use client';
import { useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { toast } from './Feedback';

// A select that saves as soon as you pick a value (no extra "Set" click), then says so.
export default function AutoSelect({ done = 'Saved', ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { done?: string }) {
  const { pending } = useFormStatus();
  const was = useRef(false);
  useEffect(() => { if (was.current && !pending) toast(done); was.current = pending; }, [pending, done]);
  return <select {...props} disabled={pending || props.disabled} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
