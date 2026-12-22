import { NextResponse } from 'next/server';
import { getViewer } from '@/lib/data';
import { signUpload, cloudinaryReady } from '@/lib/photos';

// Gives the browser a one-time signature to upload a photo straight to Cloudinary.
// kind "staff" (staff profile pictures) is for the director only.
export async function POST(req: Request) {
  const v = await getViewer();
  const kind = new URL(req.url).searchParams.get('kind');
  const pos = v?.application?.fields.Position;
  const allowed = kind === 'staff' ? !!v?.isDirector : !!v && (v.isDirector || (v.isActiveStaff && ['Media', 'Head Counselor'].includes(pos)));
  if (!allowed) return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  if (!cloudinaryReady()) return NextResponse.json({ error: 'Photo storage is not connected yet. Add CLOUDINARY_URL on Netlify.' }, { status: 500 });
  return NextResponse.json(signUpload(kind === 'staff' ? 'totally-teens/staff' : 'totally-teens'));
}
