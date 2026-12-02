const http = require('http');

const OPENWA_URL        = process.env.OPENWA_URL || 'http://127.0.0.1:2785';
const OPENWA_API_KEY    = process.env.OPENWA_API_KEY;
const OPENWA_SESSION_ID = process.env.OPENWA_SESSION_ID;

function richiestaOpenWA(method, path, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(OPENWA_URL + path);
    const payload = body ? JSON.stringify(body) : null;
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method,
      headers: {
        Authorization: `Bearer ${OPENWA_API_KEY}`,
        'Content-Type': 'application/json',
      },
    };
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(data || '{}') }); }
        catch { resolve({ status: res.statusCode, data }); }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// Normalizza numero italiano → formato internazionale senza + (es. "333 1234567" → "39333...")
const normalizeTel = (telefono) => {
  let t = telefono.replace(/[\s\-.]/g, '');
  if (t.startsWith('+')) t = t.slice(1);
  else if (!t.startsWith('39')) t = '39' + t;
  return t;
};

// Controlla lo stato della sessione WhatsApp e, se non è pronta (es. dopo un riavvio
// del container, che non si ricollega da solo), tenta di riavviarla e attende fino a ~15s.
async function assicuraSessioneAttiva() {
  const stato = await richiestaOpenWA('GET', `/api/sessions/${OPENWA_SESSION_ID}`);
  if (stato.data?.status === 'ready') return true;

  console.log(`[OpenWA] Sessione non pronta (${stato.data?.status}), tento la riconnessione...`);
  await richiestaOpenWA('POST', `/api/sessions/${OPENWA_SESSION_ID}/start`);

  for (let i = 0; i < 10; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const check = await richiestaOpenWA('GET', `/api/sessions/${OPENWA_SESSION_ID}`);
    if (check.data?.status === 'ready') return true;
  }
  return false;
}

async function inviaWhatsApp(telefono, testo) {
  if (!OPENWA_API_KEY || !OPENWA_SESSION_ID) {
    console.warn('[OpenWA] Credenziali mancanti nel .env (OPENWA_API_KEY, OPENWA_SESSION_ID)');
    return { ok: false, error: 'non_configurato' };
  }

  const pronta = await assicuraSessioneAttiva();
  if (!pronta) return { ok: false, error: 'sessione_non_disponibile' };

  const tel = normalizeTel(telefono);
  const chatId = `${tel}@c.us`;

  try {
    const res = await richiestaOpenWA(
      'POST',
      `/api/sessions/${OPENWA_SESSION_ID}/messages/send-text`,
      { chatId, text: testo }
    );
    if (res.status >= 200 && res.status < 300) {
      return { ok: true, tel, messageId: res.data?.messageId };
    }
    console.error(`[OpenWA] Errore invio a ${tel}:`, res.data);
    return { ok: false, error: res.data?.message || 'errore_invio', tel };
  } catch (e) {
    console.error(`[OpenWA] Eccezione invio a ${tel}:`, e.message);
    return { ok: false, error: e.message, tel };
  }
}

module.exports = { inviaWhatsApp, assicuraSessioneAttiva, normalizeTel };
