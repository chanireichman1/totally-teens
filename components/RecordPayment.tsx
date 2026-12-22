import { recordPayment } from '@/app/admin/actions';
import { SubmitButton } from './Feedback';
import { nis } from '@/lib/format';

/** "Record payment" pop-over, prefilled with the deposit or the remaining balance. */
export default function RecordPayment({ reg, deposit, label }: { reg: { id: string; fields: any }; deposit: number; label?: string }) {
  const f = reg.fields;
  const type = f['Deposit Paid'] ? 'Balance' : 'Deposit';
  const amount = f['Deposit Paid'] ? f.Balance || 0 : Math.min(deposit, f.Balance || deposit);
  if (f['Deposit Paid'] && !(f.Balance > 0)) return <span className="pill pill-green">Paid in full</span>;
  return (
    <details className="pop">
      <summary className="btn btn-ghost btn-sm">{label || `Record ${type.toLowerCase()}`}</summary>
      <form action={recordPayment} className="pop-body">
        <input type="hidden" name="reg" value={reg.id} />
        <strong style={{ fontSize: 15 }}>Record a payment</strong>
        <span className="muted" style={{ fontSize: 13 }}>{f['Deposit Paid'] ? `Owes ${nis(f.Balance)}` : `Deposit ${nis(deposit)} holds her spot`}</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <label className="f" style={{ flex: 1 }}>For<select name="type" defaultValue={type}><option>Deposit</option><option>Balance</option></select></label>
          <label className="f" style={{ flex: 1 }}>Amount (₪)<input name="amount" type="number" min="1" defaultValue={amount || ''} required /></label>
        </div>
        <label className="f">Paid by<select name="method" defaultValue="Cash"><option>Cash</option><option>Online</option><option>Bank transfer</option><option>Bit</option><option>Check</option></select></label>
        <SubmitButton className="btn btn-pink btn-sm" done="Payment recorded">Save payment</SubmitButton>
      </form>
    </details>
  );
}
