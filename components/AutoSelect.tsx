'use client';
// A select that saves as soon as you pick a value (no extra "Set" click).
export default function AutoSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
