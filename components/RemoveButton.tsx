'use client';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { setArchived } from '@/app/admin/actions';
import { toast } from './Feedback';

/** Removes (archives) a record after a quick confirm, with Undo in the toast. */
export default function RemoveButton({ table, id, label = 'Remove', what = 'this', className = 'btn-remove', after }: { table: string; id: string; label?: string; what?: string; className?: string; after?: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button type="button" className={className} disabled={pending} title={`Remove ${what}`}
      onClick={() => {
        if (!confirm(`Remove ${what}? You can undo right after.`)) return;
        start(async () => {
          await setArchived(table, id, true);
          toast(`Removed ${what}`, async () => { await setArchived(table, id, false); router.refresh(); });
          if (after) router.push(after); else router.refresh();
        });
      }}>
      {pending ? 'Removing…' : label}
    </button>
  );
}
