import { redirect } from 'next/navigation';
import PortalHeader from '@/components/PortalHeader';
import { getActiveSeason, getViewer, byIds } from '@/lib/data';
import RegisterForm, { type Daughter } from './RegisterForm';

export const dynamic = 'force-dynamic';

export default async function RegisterPage() {
  const v = await getViewer();
  if (!v) redirect('/sign-in');
  const season = await getActiveSeason();
  if (!season || season.fields['Registration Open'] === false) {
    return (
      <div className="page"><PortalHeader /><div className="page-body"><h1 className="page-title">Registration is not open yet</h1><p>Check back soon, or contact Chani at 054-843-0486.</p></div></div>
    );
  }
  const fam = v.family;
  const campers = fam ? await byIds('Campers', fam.fields.Campers || []) : [];
  const regs = fam ? await byIds('Registrations', fam.fields.Registrations || []) : [];
  const thisSeason = new Set(regs.filter((r) => (r.fields.Season || []).includes(season.id)).flatMap((r) => r.fields.Camper || []));
  const lastGrade = (cid: string) => regs.filter((r) => (r.fields.Camper || []).includes(cid)).sort((a, b) => b.createdTime.localeCompare(a.createdTime))[0]?.fields.Grade as string | undefined;
  const next = (g?: string) => (g?.startsWith('6') ? '7th Grade' : g?.startsWith('7') ? '8th Grade (Beyond!)' : '');

  const daughters: Daughter[] = campers.map((c) => ({
    id: c.id, first: c.fields['First Name'] || '', last: c.fields['Last Name'] || '',
    school: c.fields.School || '', medical: c.fields['Allergies / Medical Info'] || '', tshirt: c.fields['T-shirt Size'] || '', sweat: c.fields['Sweatshirt Size'] || '',
    grade: next(lastGrade(c.id)), registered: thisSeason.has(c.id), returning: true,
    aged: lastGrade(c.id)?.startsWith('8') ?? false,
  }));

  const f = fam?.fields || {};
  return (
    <div className="page">
      <PortalHeader items={fam ? [{ href: '/family', label: 'Family page' }] : []} />
      <RegisterForm
        season={{ name: season.fields.Season, tt: season.fields['TT Price'] || 0, beyond: season.fields['Beyond Price'] || 0, deposit: season.fields['Deposit Per Girl'] || 0, details: season.fields['Camp Details'] || '' }}
        family={{ familyName: f['Family Name'] || '', motherName: f['Mother Name'] || '', motherPhone: f['Mother Phone'] || '', motherEmail: f['Mother Email'] || v.email, fatherName: f['Father Name'] || '', fatherPhone: f['Father Phone'] || '', address: f.Address || '', homePhone: f['Home Phone'] || '' }}
        daughters={daughters}
        returning={!!fam}
      />
    </div>
  );
}
