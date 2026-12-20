import 'server-only';
import { byIds, type Season } from './data';
import type { Rec } from './airtable';
import { photoUrl, cloudinaryReady } from './photos';

/** Albums visible for these bunks (plus albums marked "Everyone Can See"). */
export async function albumsFor(season: Rec<Season>, bunkIds: string[] | 'all') {
  const albums = await byIds('Albums', season.fields.Albums || []);
  return albums
    .filter((a) => bunkIds === 'all' || a.fields['Everyone Can See'] || (a.fields.Bunks || []).some((b: string) => bunkIds.includes(b)))
    .sort((a, b) => String(b.fields.Date || b.createdTime).localeCompare(String(a.fields.Date || a.createdTime)));
}

export async function photosOf(albums: Rec[], limit = 200) {
  const ids = albums.flatMap((a) => a.fields.Photos || []).slice(0, limit);
  const photos = await byIds('Photos', ids);
  if (!cloudinaryReady()) return [];
  return photos
    .filter((p) => p.fields['Cloudinary ID'])
    .sort((a, b) => b.createdTime.localeCompare(a.createdTime))
    .map((p) => ({ id: p.id, album: (p.fields.Album || [])[0] as string, src: photoUrl(p.fields['Cloudinary ID'], 700), full: photoUrl(p.fields['Cloudinary ID'], 1800), alt: p.fields.Photo || '' }));
}
