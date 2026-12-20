// Application → Deposit → In
export default function StatusSteps({ status, depositPaid }: { status?: string; depositPaid?: boolean }) {
  const inCamp = status === 'In';
  const steps = [
    { label: 'Application', state: 'done' },
    { label: depositPaid || inCamp ? 'Deposit paid' : 'Pay deposit', state: depositPaid || inCamp ? 'done' : 'now' },
    { label: "You're in!", state: inCamp ? 'done' : 'todo' },
  ];
  return (
    <ol className="steps" aria-label="Registration status">
      {steps.map((s) => (
        <li key={s.label} className={s.state}>{s.label}{s.state === 'done' ? ' ✓' : ''}</li>
      ))}
    </ol>
  );
}

export function statusPill(status?: string, depositPaid?: boolean) {
  if (status === 'In') return <span className="pill pill-green">You&apos;re in!</span>;
  if (status === 'Cancelled') return <span className="pill pill-gray">Cancelled</span>;
  if (depositPaid) return <span className="pill pill-blue">Deposit received</span>;
  return <span className="pill pill-yellow">Deposit pending</span>;
}
