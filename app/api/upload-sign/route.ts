import { NextResponse } from 'next/server';
import { getViewer } from '@/lib/data';
import { signUpload, cloudinaryReady } from '@/lib/photos';

// Gives the browser a one-time signature to upload a photo straight to Cloudinary.
export async function POST() {
  const v = await getViewer();
  const pos = v?.application?.fields.Position;
  if (!v || !(v.isDirector || (v.isActiveStaff && ['Media', 'Head Counselor'].includes(pos)))) return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  if (!cloudinaryReady()) return NextResponse.json({ error: 'Photo storage is not connected yet' }, { status: 500 });
  return NextResponse.json(signUpload('totally-teens'));
}
