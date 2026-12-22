// A round photo, or the person's initials on a cheerful colour when there's no photo yet.
const COLORS = [['#FFE3F0', '#B30D5F'], ['#E8F5FB', '#27378F'], ['#FFF6D6', '#7A5600'], ['#FDE9DF', '#A8431A'], ['#E3F5EA', '#17663D']];

export default function Avatar({ name = '', photo, size = 48 }: { name?: string; photo?: string; size?: number }) {
  const clean = String(name).replace(/\(.*?\)/g, '').trim();
  const initials = clean.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
  const [bg, fg] = COLORS.at([...clean].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length)!;
  const style = { width: size, height: size, borderRadius: '50%', flexShrink: 0, border: '3px solid #fff', boxShadow: '0 2px 8px rgba(31,42,107,.12)' } as const;
  return photo
    ? <img src={photo} alt={clean} style={{ ...style, objectFit: 'cover' }} />
    : <span aria-hidden="true" style={{ ...style, background: bg, color: fg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: size * 0.36 }}>{initials}</span>;
}
