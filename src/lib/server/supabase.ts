import "server-only";

/**
 * Minimal Supabase REST client (no SDK). The website only INSERTS, using the publishable key;
 * row-level security blocks reading with that key. Read your data in the Supabase dashboard
 * or in Studio → Insights (needs SUPABASE_SERVICE_ROLE_KEY).
 */
const url = () => process.env.SUPABASE_URL;

export function supabaseConfigured() {
  return Boolean(url() && (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY));
}

export async function insertRow(table: string, row: Record<string, unknown>) {
  if (!supabaseConfigured()) return false;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const res = await fetch(`${url()}/rest/v1/${table}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify(row),
    cache: "no-store",
  });
  if (!res.ok) console.error(`Supabase insert into ${table} failed`, res.status, await res.text().catch(() => ""));
  return res.ok;
}

export async function selectRows<T>(table: string, query: string): Promise<T[] | null> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url() || !key) return null;
  const res = await fetch(`${url()}/rest/v1/${table}?${query}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Supabase read failed (${res.status})`);
  return res.json();
}
