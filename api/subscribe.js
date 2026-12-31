const { put } = require('@vercel/blob');
const crypto = require('crypto');

// Stores one small private file per subscriber. Nothing is ever readable from the public site.
module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Use POST.' }); }
  const body = typeof req.body === 'string' ? safeParse(req.body) : (req.body || {});
  if (body.website) return res.status(200).json({ ok: true }); // honeypot: pretend success for bots
  const email = String(body.email || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  const id = crypto.createHash('sha256').update(email).digest('hex');
  try {
    await put('subscribers/' + id + '.json', JSON.stringify({ email, signedUpAt: new Date().toISOString(), source: 'site' }), {
      access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true,
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('subscribe failed', err && err.message);
    return res.status(500).json({ error: 'Something went wrong. Try again in a minute.' });
  }
};
function safeParse(s) { try { return JSON.parse(s); } catch (e) { return {}; } }
