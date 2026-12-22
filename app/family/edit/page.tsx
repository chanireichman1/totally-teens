import Link from 'next/link';
import { redirect } from 'next/navigation';
import PortalHeader from '@/components/PortalHeader';
import { SubmitButton } from '@/components/Feedback';
import { getViewer, byIds } from '@/lib/data';
import { updateCamper, updateFamily } from '../actions';

export const dynamic = 'force-dynamic';
const SIZES = ['12', '14', '16', '18', 'Y (XS)', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
const KUPOT = ['מאוחדת', 'מכבי', 'כללית', 'לאומית'];

export default async function EditDetails({ searchParams }: { searchParams: Promise<{ camper?: string }> }) {
  const v = await getViewer();
  if (!v) redirect('/sign-in');
  if (!v.family) redirect('/register');
  const { camper } = await searchParams;
  const kids = await byIds('Campers', (v.family.fields.Campers as string[]) || []);
  const c = kids.find((k) => k.id === camper);
  const f = v.family.fields;

  return (
    <div className="page">
      <PortalHeader items={[{ href: '/family', label: 'Family page' }, { href: '/info', label: 'Camp info' }]} />
      <div className="page-body" style={{ maxWidth: 820 }}>
        <Link href="/family" style={{ fontWeight: 700 }}>← Family page</Link>
        {c ? (
          <form action={updateCamper} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <input type="hidden" name="camper" value={c.id} />
            <div className="page-head"><div><p className="script">update</p><h1 className="page-title" style={{ fontSize: 38 }}>{c.fields['First Name']}&apos;s details</h1></div></div>
            <h2 style={{ margin: 0 }}>Health &amp; safety</h2>
            <label className="f">Allergies or medical info <span className="muted" style={{ fontWeight: 500 }}>(write &quot;None&quot; if none)</span><textarea name="medical" rows={3} defaultValue={c.fields['Allergies / Medical Info'] || ''} /></label>
            <div className="fgrid">
              <label className="f">Kupat cholim<select name="kupah" defaultValue={c.fields['Kupat Cholim'] || ''}><option value="">Choose…</option>{KUPOT.map((k) => <option key={k}>{k}</option>)}</select></label>
              <label className="f">Doctor name and number<input name="doctor" defaultValue={c.fields['Doctor Name and Number'] || ''} /></label>
              <label className="f">Emergency contact and relationship<input name="emName" defaultValue={c.fields['Emergency Contact Name and Relationship'] || ''} /></label>
              <label className="f">Emergency contact phone<input name="emPhone" type="tel" defaultValue={c.fields['Emergency Contact Phone'] || ''} /></label>
            </div>
            <h2 style={{ margin: '8px 0 0' }}>Sizes</h2>
            <div className="fgrid">
              <label className="f">T-shirt<select name="tshirt" defaultValue={c.fields['T-shirt Size'] || ''}><option value="">Choose…</option>{SIZES.map((x) => <option key={x}>{x}</option>)}</select></label>
              <label className="f">Sweatshirt<select name="sweat" defaultValue={c.fields['Sweatshirt Size'] || ''}><option value="">Choose…</option>{SIZES.map((x) => <option key={x}>{x}</option>)}</select></label>
            </div>
            <div><SubmitButton done="Details saved">Save details</SubmitButton></div>
          </form>
        ) : (
          <form action={updateFamily} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="page-head"><div><p className="script">update</p><h1 className="page-title" style={{ fontSize: 38 }}>Family contact details</h1></div></div>
            <div className="fgrid">
              <label className="f">Mother&apos;s name<input name="motherName" defaultValue={f['Mother Name'] || ''} /></label>
              <label className="f">Mother&apos;s cell<input name="motherPhone" type="tel" defaultValue={f['Mother Phone'] || ''} /></label>
              <label className="f">Father&apos;s name<input name="fatherName" defaultValue={f['Father Name'] || ''} /></label>
              <label className="f">Father&apos;s cell<input name="fatherPhone" type="tel" defaultValue={f['Father Phone'] || ''} /></label>
              <label className="f">Address<input name="address" defaultValue={f.Address || ''} /></label>
              <label className="f">Home phone<input name="homePhone" type="tel" defaultValue={f['Home Phone'] || ''} /></label>
            </div>
            <div><SubmitButton done="Details saved">Save details</SubmitButton></div>
          </form>
        )}
      </div>
    </div>
  );
}
