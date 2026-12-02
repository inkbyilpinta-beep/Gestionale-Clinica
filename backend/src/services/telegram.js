const https = require('https');

const TOKEN    = process.env.TELEGRAM_TOKEN_SEGRETARIO;
const OWNER_ID = process.env.TELEGRAM_OWNER_ID;

function chiamataTelegram(metodo, payload) {
  return new Promise((resolve, reject) => {
    if (!TOKEN) return resolve({ ok: false, error: 'token_mancante' });
    const body = JSON.stringify(payload);
    const req = https.request({
      hostname: 'api.telegram.org',
      path: `/bot${TOKEN}/${metodo}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
    }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch { resolve({ ok: false, raw: data }); }
      });
    });
    req.on('error', (e) => resolve({ ok: false, error: e.message }));
    req.write(body);
    req.end();
  });
}

// Manda un messaggio semplice al titolare.
async function notificaTelegram(testo) {
  if (!OWNER_ID) return { ok: false, error: 'owner_id_mancante' };
  return chiamataTelegram('sendMessage', { chat_id: OWNER_ID, text: testo });
}

// Manda un messaggio con due bottoni inline (callback_data liberi, es. "promemoria_approva:12").
async function notificaConBottoni(testo, bottoni) {
  if (!OWNER_ID) return { ok: false, error: 'owner_id_mancante' };
  return chiamataTelegram('sendMessage', {
    chat_id: OWNER_ID,
    text: testo,
    reply_markup: {
      inline_keyboard: [bottoni.map((b) => ({ text: b.label, callback_data: b.dato }))],
    },
  });
}

module.exports = { notificaTelegram, notificaConBottoni };
