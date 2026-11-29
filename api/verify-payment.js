const crypto = require('crypto');
const { sb, uuid } = require('./_sb');
// Marks a ticket paid ONLY if Razorpay's signature matches. Uses the secret key on the server.
module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST only.' });
    const { member_id, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (!uuid(member_id) || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) return res.status(400).json({ error: 'Bad request.' });
    const [m] = await sb(`members?id=eq.${member_id}&select=*`);
    if (!m || m.rzp_order !== razorpay_order_id) return res.status(400).json({ error: 'Payment does not match this ticket.' });
    const want = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(razorpay_order_id + '|' + razorpay_payment_id).digest('hex');
    const got = String(razorpay_signature);
    if (want.length !== got.length || !crypto.timingSafeEqual(Buffer.from(want), Buffer.from(got))) return res.status(400).json({ error: 'Payment could not be verified.' });
    await sb(`members?id=eq.${m.id}&status=eq.reserved`, { method: 'PATCH', body: JSON.stringify({ status: 'approved', rzp_payment: razorpay_payment_id }) });
    res.json({ ok: true });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Could not verify the payment.' }); }
};
