const { sb, uuid } = require('./_sb');
// Price is calculated here, from the database, never from the browser.
module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST only.' });
    const { squad_id } = req.body || {};
    if (!uuid(squad_id)) return res.status(400).json({ error: 'Bad request.' });
    const [s] = await sb(`squads?id=eq.${squad_id}&select=*`);
    if (!s) return res.status(404).json({ error: 'Squad not found.' });
    if (s.locked) return res.status(400).json({ error: 'This squad is already locked.' });
    const [e] = await sb(`events?id=eq.${s.event_id}&select=*`);
    const n = (await sb(`members?squad_id=eq.${s.id}&select=id`)).length;
    if (n < 2) return res.status(400).json({ error: 'Add at least one friend before locking.' });
    const pct = n >= 10 ? e.pct10 : n >= 5 ? e.pct5 : 0;
    const price = Math.round(e.price * (1 - pct / 100));
    await sb(`squads?id=eq.${s.id}`, { method: 'PATCH', body: JSON.stringify({ locked: true, locked_price: price, locked_size: n }) });
    res.json({ price, size: n });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Could not lock the squad.' }); }
};
