const { del } = require('@vercel/blob');
const crypto = require('crypto');

// Deletes one subscriber file. Accepts either:
//   { "email": "you@example.com" }   from the form on the privacy view
//   { "id": "<sha256 of the email>" } or ?id=...   from the unsubscribe link in each email
// The answer is the same whether or not the address was on the list, so this
// endpoint cannot be used to find out who subscribes.
module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Use POST.' }); }
  const parsed = typeof req.body === 'string' ? safeParse(req.body) : req.body;
  const body = parsed && typeof parsed === 'object' ? parsed : {};
  if (body.website) return res.status(200).json({ ok: true }); // honeypot: pretend success for bots

  let id = String(body.id || (req.query && req.query.id) || '').trim().toLowerCase();
  if (!id) {
    const email = String(body.email || '').trim().toLowerCase();
    if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    id = crypto.createHash('sha256').update(email).digest('hex');
  }
  if (!/^[a-f0-9]{64}$/.test(id)) return res.status(400).json({ error: 'That unsubscribe link is not valid.' });

  try {
    await del('subscribers/' + id + '.json'); // no error if the file is already gone
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('unsubscribe failed', err && err.message);
    return res.status(500).json({ error: 'Something went wrong. Try again in a minute.' });
  }
};
function safeParse(s) { try { return JSON.parse(s); } catch (e) { return {}; } }
