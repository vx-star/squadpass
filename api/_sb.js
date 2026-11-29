// Server-only helper. Uses the Supabase secret key from Vercel environment variables.
const uuid = v => typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v);
async function sb(path, opt = {}) {
  const r = await fetch(process.env.SUPABASE_URL + '/rest/v1/' + path, {
    ...opt,
    headers: { apikey: process.env.SUPABASE_SECRET_KEY, 'Content-Type': 'application/json', Prefer: 'return=representation', ...(opt.headers || {}) }
  });
  const t = await r.text();
  if (!r.ok) throw new Error(t);
  return t ? JSON.parse(t) : [];
}
module.exports = { sb, uuid };
