import Link from 'next/link';
import { notFound } from 'next/navigation';
import Avatar from '@/components/Avatar';
import StaffPhotoUpload from '@/components/StaffPhotoUpload';
import { SubmitButton } from '@/components/Feedback';
import { seasonStaff, STAFF_ROLES, GOOD_AT, STAFF_SIZES } from '@/lib/admin';
import { get } from '@/lib/data';
import { staffPhoto, cloudinaryReady } from '@/lib/photos';
import { staffDecision, updateStaffProfile } from '../../actions';
import { fmtDate } from '@/lib/format';

export default async function StaffProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^rec[A-Za-z0-9]{14}$/.test(id)) notFound();
  const st = await seasonStaff();
  const person = await get('Staff', id).catch(() => null);
  if (!st || !person) notFound();
  const row = st.rows.find((r) => r.person?.id === id);
  const p = person.fields, a = row?.app.fields;
  const photo = staffPhoto(p, 360);
  const age = p['Birth Date'] ? Math.floor((Date.now() - new Date(p['Birth Date']).getTime()) / 31557600000) : null;
  const sel = { padding: 9, borderRadius: 10, border: '1px solid var(--field)', font: 'inherit', fontSize: 14 } as const;
  const sizeOpts = (v?: string) => [...new Set([...(v ? [v] : []), ...STAFF_SIZES])];

  return (
    <>
      <Link href={a?.Status === 'Accepted' ? '/admin/staff' : '/admin/staff/applications'} style={{ fontWeight: 700, fontSize: 14 }}>← {a?.Status === 'Accepted' ? 'Staff' : 'Staff applications'}</Link>
      <div className="profile">
        <aside className="side">
          <Avatar name={p['Full Name']} photo={photo} size={140} />
          <StaffPhotoUpload staffId={person.id} has={!!photo} />
          {!cloudinaryReady() && <span className="muted" style={{ fontSize: 12 }}>Photo uploads start working once CLOUDINARY_URL is added on Netlify.</span>}
          <h2 style={{ margin: '4px 0 0', fontSize: 24 }}>{p['Full Name']}</h2>
          <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: .8, color: 'var(--pink)', textTransform: 'uppercase' }}>{a ? a.Position : 'Not applied this season'}{row?.bunk && <> · <Link href={`/admin/campers?bunk=${row.bunk.id}`} style={{ color: 'inherit' }}>{row.bunk.fields['Bunk Name']}</Link></>}</span>
          {a && <span className={`pill ${a.Status === 'Accepted' ? 'pill-green' : a.Status === 'Declined' ? 'pill-gray' : 'pill-pink'}`}>{a.Status}</span>}
          <dl>
            <div><dt>Phone</dt><dd>{p.Phone ? <a href={`tel:${String(p.Phone).replace(/[^\d+]/g, '')}`}>{p.Phone}</a> : '—'}</dd></div>
            <div><dt>Email (her login)</dt><dd style={{ wordBreak: 'break-all' }}>{p['Login Email'] || '—'}</dd></div>
            <div><dt>School / seminary</dt><dd>{p['School / Seminary'] || '—'}</dd></div>
            <div><dt>Age</dt><dd>{age ? `${age} · born ${fmtDate(p['Birth Date'], { day: 'numeric', month: 'short', year: 'numeric' })}` : '—'}</dd></div>
            <div><dt>Sizes</dt><dd>T-shirt {p['T-shirt Size'] || '—'} · Sweatshirt {p['Sweatshirt Size'] || '—'}</dd></div>
          </dl>
        </aside>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          {row && a && (
            <section className="card" style={{ gap: 12 }}>
              <h2 style={{ margin: 0 }}>Role this summer</h2>
              <form action={staffDecision} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <input type="hidden" name="app" value={row.app.id} />
                <select name="position" defaultValue={a.Position} style={sel} aria-label="Role">{STAFF_ROLES.map((r) => <option key={r}>{r}</option>)}</select>
                <select name="bunk" defaultValue={row.bunk?.id || ''} style={sel} aria-label="Bunk"><option value="">No bunk</option>{st.bunks.map((b) => <option key={b.id} value={b.id}>{b.fields['Bunk Name']}</option>)}</select>
                <select name="status" defaultValue={a.Status} style={sel} aria-label="Status"><option>Submitted</option><option>Under review</option><option>Accepted</option><option>Declined</option></select>
                <SubmitButton className="btn btn-pink btn-sm">Save</SubmitButton>
              </form>
              {a['Available All Dates'] === 'No' && <p style={{ margin: 0 }}><span className="pill pill-yellow">Away: {a['Dates Away'] || 'some days'}</span></p>}
            </section>
          )}

          <section className="card" style={{ gap: 14 }}>
            <h2 style={{ margin: 0 }}>Profile</h2>
            <form action={updateStaffProfile} className="fgrid">
              <input type="hidden" name="staff" value={person.id} />
              <label className="f">Full name<input name="name" defaultValue={p['Full Name'] || ''} required /></label>
              <label className="f">Phone parents see<input name="phone" defaultValue={p.Phone || ''} /></label>
              <label className="f">School / seminary<input name="school" defaultValue={p['School / Seminary'] || ''} /></label>
              <label className="f">Birth date<input type="date" name="birth" defaultValue={p['Birth Date'] || ''} /></label>
              <label className="f span2">Bio parents see<textarea name="bio" rows={2} defaultValue={p['Bio for Parents'] || ''} placeholder="Third summer at Totally Teens. Loves drama, baking and big ideas." /></label>
              <div className="f span2">Good at<div className="checks">{GOOD_AT.map((g) => <label key={g}><input type="checkbox" name="goodat" value={g} defaultChecked={(p['Good At'] || []).includes(g)} />{g}</label>)}</div></div>
              <label className="f">T-shirt size<select name="tshirt" defaultValue={p['T-shirt Size'] || ''}><option value="">—</option>{sizeOpts(p['T-shirt Size']).map((x) => <option key={x}>{x}</option>)}</select></label>
              <label className="f">Sweatshirt size<select name="sweat" defaultValue={p['Sweatshirt Size'] || ''}><option value="">—</option>{sizeOpts(p['Sweatshirt Size']).map((x) => <option key={x}>{x}</option>)}</select></label>
              <label className="f span2">Your private notes<textarea name="notes" rows={3} defaultValue={p['Director Notes'] || ''} placeholder="Only you see this." /></label>
              <div className="span2"><SubmitButton className="btn btn-pink">Save profile</SubmitButton></div>
            </form>
          </section>

          {a && (
            <section className="card" style={{ gap: 10, fontSize: 14.5, lineHeight: 1.6 }}>
              <h2 style={{ margin: 0 }}>Her application</h2>
              <p style={{ margin: 0 }}><b>Experience:</b> {a.Experience || '—'}</p>
              <p style={{ margin: 0 }}><b>Why Totally Teens:</b> {a['Why Totally Teens'] || '—'}</p>
              <p style={{ margin: 0 }}><b>References:</b> {a['Reference 1 Name and Phone'] || '—'} · {a['Reference 2 Name and Phone'] || '—'}</p>
              <p style={{ margin: 0 }}><b>All dates:</b> {a['Available All Dates'] || '—'}{a['Dates Away'] ? ` · away ${a['Dates Away']}` : ''}</p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
