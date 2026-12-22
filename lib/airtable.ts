// Server-only Airtable helper. The token never reaches the browser.
import 'server-only';

const API = 'https://api.airtable.com/v0';

export type Rec<F = Record<string, any>> = { id: string; createdTime: string; fields: F };

function base() {
  const token = process.env.AIRTABLE_TOKEN;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!token || !baseId) throw new Error('Missing AIRTABLE_TOKEN or AIRTABLE_BASE_ID');
  return { token, baseId };
}

async function call(path: string, init: RequestInit = {}) {
  const { token, baseId } = base();
  const res = await fetch(`${API}/${baseId}/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
    cache: 'no-store',
  });
  if (res.status === 429) {
    await new Promise((r) => setTimeout(r, 1100));
    return call(path, init);
  }
  if (!res.ok) throw new Error(`Airtable ${res.status}: ${await res.text()}`);
  return res.json();
}

/** Escape a string for use inside an Airtable formula. */
export function q(v: string) {
  return `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

/** Formula that matches any of the given record IDs. */
export function idsFormula(ids: string[]) {
  if (!ids.length) return 'FALSE()';
  return `OR(${ids.map((id) => `RECORD_ID()=${q(id)}`).join(',')})`;
}

type ListOpts = { filterByFormula?: string; sort?: { field: string; direction?: 'asc' | 'desc' }[]; fields?: string[]; maxRecords?: number; withArchived?: boolean };

export async function list<F = Record<string, any>>(table: string, opts: ListOpts = {}): Promise<Rec<F>[]> {
  const out: Rec<F>[] = [];
  let offset: string | undefined;
  do {
    const p = new URLSearchParams();
    if (opts.filterByFormula) p.set('filterByFormula', opts.filterByFormula);
    if (opts.maxRecords) p.set('maxRecords', String(opts.maxRecords));
    opts.fields?.forEach((f) => p.append('fields[]', f));
    opts.sort?.forEach((s, i) => {
      p.set(`sort[${i}][field]`, s.field);
      p.set(`sort[${i}][direction]`, s.direction || 'asc');
    });
    if (offset) p.set('offset', offset);
    const data = await call(`${encodeURIComponent(table)}?${p}`);
    out.push(...data.records);
    offset = data.offset;
  } while (offset);
  // Things removed on the website are archived, never deleted: hide them everywhere.
  return opts.withArchived ? out : out.filter((r) => !(r.fields as any).Archived);
}

/** Fetch many records by ID (chunks to keep formulas short). */
export async function byIds<F = Record<string, any>>(table: string, ids: string[] = []): Promise<Rec<F>[]> {
  const out: Rec<F>[] = [];
  for (let i = 0; i < ids.length; i += 40) out.push(...(await list<F>(table, { filterByFormula: idsFormula(ids.slice(i, i + 40)) })));
  return out;
}

export async function get<F = Record<string, any>>(table: string, id: string): Promise<Rec<F>> {
  return call(`${encodeURIComponent(table)}/${id}`);
}

export async function create<F = Record<string, any>>(table: string, fields: Record<string, any>): Promise<Rec<F>> {
  const data = await call(encodeURIComponent(table), { method: 'POST', body: JSON.stringify({ records: [{ fields }], typecast: true }) });
  return data.records[0];
}

export async function update<F = Record<string, any>>(table: string, id: string, fields: Record<string, any>): Promise<Rec<F>> {
  const data = await call(encodeURIComponent(table), { method: 'PATCH', body: JSON.stringify({ records: [{ id, fields }], typecast: true }) });
  return data.records[0];
}
