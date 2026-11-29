const { sb, uuid } = require('./_sb');
// Creates a Razorpay order for ONE member. Amount comes from the locked price in the database.
module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST only.' });
    const { member_id } = req.body || {};
    if (!uuid(member_id)) return res.status(400).json({ error: 'Bad request.' });
    const [m] = await sb(`members?id=eq.${member_id}&select=*`);
    if (!m) return res.status(404).json({ error: 'Member not found.' });
    if (m.status !== 'reserved') return res.status(400).json({ error: 'This ticket is already paid.' });
    const [s] = await sb(`squads?id=eq.${m.squad_id}&select=*`);
    if (!s || !s.locked || !s.locked_price) return res.status(400).json({ error: 'Lock the squad before paying.' });
    const [e] = await sb(`events?id=eq.${s.event_id}&select=name`);
    const auth = Buffer.from(process.env.RAZORPAY_KEY_ID + ':' + process.env.RAZORPAY_KEY_SECRET).toString('base64');
    const r = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { Authorization: 'Basic ' + auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: s.locked_price * 100, currency: 'INR', receipt: m.id, notes: { member_id: m.id } })
    });
    const o = await r.json();
    if (!r.ok) throw new Error(JSON.stringify(o));
    await sb(`members?id=eq.${m.id}`, { method: 'PATCH', body: JSON.stringify({ rzp_order: o.id }) });
    res.json({ key: process.env.RAZORPAY_KEY_ID, order_id: o.id, amount: o.amount, phone: m.phone, description: e ? e.name : 'Party ticket' });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Could not start the payment.' }); }
};
