const express = require('express');
const crypto = require('crypto');
const { query } = require('../db');
const { notifyAdmin } = require('../services/notify');
const { notificaTelegram, notificaConBottoni } = require('../services/telegram');
const { trovaPrimoPostoDisponibile, candidatiPerDurata } = require('./appuntamenti');
const { inviaWhatsApp } = require('../services/openwa');

const AGENTE_PAZIENTI_URL = process.env.AGENTE_PAZIENTI_URL || 'http://127.0.0.1:4300';

const router = express.Router();

function minutiDaOrarioWebhook(hhmm) {
  const [h, m] = String(hhmm).slice(0, 5).split(':').map(Number);
  return h * 60 + m;
}

// pg restituisce le colonne "date" come oggetti Date JS, non come testo: concatenare
// direttamente con 'T12:00:00' produce "Invalid Date". Normalizziamo sempre a YYYY-MM-DD.
function dataStringDaColonna(d) {
  if (d instanceof Date) return d.toISOString().slice(0, 10);
  return String(d).slice(0, 10);
}

// DISATTIVATO 2026-11-09: canale SendApp sostituito da OpenWA (vedi /openwa sotto).
// Trovato da una revisione di sicurezza: rifletteva "hub.challenge" nella risposta senza
// validarlo (rischio XSS) e usava un token di fallback debole (fisso nel codice) se la
// variabile d'ambiente mancava. Dato che il canale è dismesso, la disattivo invece di
// correggerla — stessa sorte della sua gemella POST qui sotto.
// router.get('/whatsapp', (req, res) => {
//   const mode      = req.query['hub.mode'];
//   const token     = req.query['hub.verify_token'];
//   const challenge = req.query['hub.challenge'];
//   const expected  = process.env.SENDAPP_WEBHOOK_VERIFY_TOKEN || '<rimosso>';
//   if (mode === 'subscribe' && token === expected) {
//     return res.status(200).send(challenge);
//   }
//   res.status(403).send('Forbidden');
// });

// DISATTIVATO 2026-11-09: canale SendApp sostituito da OpenWA (vedi /openwa sotto).
// Trovato da una revisione di sicurezza: questa rotta non verificava mai nessuna firma,
// quindi chiunque conoscesse l'URL poteva fingersi un paziente e confermare/cancellare
// appuntamenti reali. Dato che il canale è comunque dismesso, la disattivo invece di
// aggiungere la verifica della firma Meta — resta qui commentata, recuperabile.
// router.post('/whatsapp', express.json(), async (req, res) => {
//   res.status(200).send('OK');
//   try {
//     const body = req.body;
//     let from = null;
//     let testo = null;
//     if (body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0]) {
//       const msg = body.entry[0].changes[0].value.messages[0];
//       from  = msg.from;
//       testo = msg.text?.body || msg.button?.text || '';
//     }
//     else if (body?.from && body?.message) {
//       from  = body.from;
//       testo = body.message;
//     }
//     else if (body?.data?.from && body?.data?.body) {
//       from  = body.data.from;
//       testo = body.data.body;
//     }
//     if (!from || !testo) return;
//     const risposta = testo.trim().toUpperCase();
//     const digits = from.replace(/\D/g, '').slice(-9);
//     const paz = await query(
//       `SELECT id, nome FROM pazienti WHERE regexp_replace(telefono,'[^0-9]','','g') LIKE $1`,
//       [`%${digits}`]
//     );
//     if (!paz.rows.length) return;
//     const pazienteId = paz.rows[0].id;
//     const pazNome    = paz.rows[0].nome;
//     const app = await query(
//       `SELECT id, data, start_time FROM appuntamenti
//        WHERE paziente_id=$1 AND reminder_inviato=true AND stato='incerto'
//          AND data >= CURRENT_DATE
//        ORDER BY data, start_time LIMIT 1`,
//       [pazienteId]
//     );
//     if (!app.rows.length) return;
//     const appId  = app.rows[0].id;
//     const appOra = String(app.rows[0].start_time).slice(0, 5);
//     const appDay = new Date(app.rows[0].data + 'T12:00:00')
//       .toLocaleDateString('it-IT', { weekday:'long', day:'numeric', month:'long' });
//     const isYes = /^(SI|SÌ|YES|S|1|OK|CONFERM|CERTO|OVVIO|SURE)/.test(risposta);
//     const isNo  = /^(NO|N|0|ANNULL|CANCEL|DISDIC|NOPE)/.test(risposta);
//     if (isYes) {
//       await query(`UPDATE appuntamenti SET stato='confermato', updated_at=NOW() WHERE id=$1`, [appId]);
//       await notifyAdmin(`✅ ${pazNome} ha confermato l'appuntamento di ${appDay} alle ${appOra}`, 'conferma');
//     } else if (isNo) {
//       await query(`UPDATE appuntamenti SET stato='cancellato', updated_at=NOW() WHERE id=$1`, [appId]);
//       await notifyAdmin(`❌ ${pazNome} ha CANCELLATO l'appuntamento di ${appDay} alle ${appOra} — slot libero`, 'cancellazione');
//     }
//   } catch (err) { console.error('[Webhook WA] Errore:', err.message); }
// });

// POST /api/webhook/openwa — messaggi in arrivo via OpenWA (nuovo canale WhatsApp)
router.post('/openwa', async (req, res) => {
  res.status(200).send('OK'); // ack subito, come richiesto da OpenWA

  try {
    const secret = process.env.OPENWA_WEBHOOK_SECRET;
    const signature = req.headers['x-openwa-signature'] || '';
    if (!secret) {
      console.error('[Webhook OpenWA] OPENWA_WEBHOOK_SECRET non configurato: scarto per sicurezza (fail-closed)');
      return;
    }
    const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(req.rawBody).digest('hex');
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    const firmaValida = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
    if (!firmaValida) {
      console.warn('[Webhook OpenWA] Firma non valida, scarto il payload');
      return;
    }

    const body = req.body;
    if (body.event !== 'message.received') return;
    const msg = body.data;
    if (!msg || msg.direction !== 'incoming') return;

    const from  = msg.from || '';
    const testo = (msg.body || '').trim();
    if (!from || !testo) return;

    const digits = from.replace(/\D/g, '').slice(-9);
    const paz = await query(
      `SELECT id, nome, telefono FROM pazienti WHERE regexp_replace(telefono,'[^0-9]','','g') LIKE $1`,
      [`%${digits}`]
    );
    if (!paz.rows.length) {
      console.log(`[Webhook OpenWA] Numero non trovato: ${from} (ultime 9 cifre: ${digits})`);
      return;
    }
    const pazienteId = paz.rows[0].id;
    const pazNome    = paz.rows[0].nome;
    const pazTelefono = paz.rows[0].telefono;

    const app = await query(
      `SELECT id, data, start_time, end_time, riunito FROM appuntamenti
       WHERE paziente_id=$1 AND reminder_inviato=true AND stato='incerto'
         AND data >= CURRENT_DATE
       ORDER BY data, start_time LIMIT 1`,
      [pazienteId]
    );
    if (!app.rows.length) {
      console.log(`[Webhook OpenWA] Nessun appuntamento incerto per paziente ${pazienteId}`);
      return;
    }
    const a = app.rows[0];
    const appOra = String(a.start_time).slice(0, 5);
    const appDay = new Date(dataStringDaColonna(a.data) + 'T12:00:00')
      .toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });

    // Classificazione del messaggio tramite l'agente IA dedicato (agenti, porta locale
    // 4300): capisce linguaggio naturale invece delle sole parole chiave SI/NO/SPOSTA.
    // L'IA non scrive mai nulla da sola: restituisce solo l'intento (e, se è una semplice
    // domanda, la risposta pronta da mandare — in quel caso, e SOLO in quel caso, il testo
    // dell'IA viene davvero inviato al paziente).
    let classificazione;
    try {
      const rispostaAgente = await fetch(`${AGENTE_PAZIENTI_URL}/classifica`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nomePaziente: pazNome,
          appuntamentoGiorno: appDay,
          appuntamentoOra: appOra,
          testoMessaggio: testo,
        }),
      });
      classificazione = await rispostaAgente.json();
    } catch (err) {
      console.error('[Webhook OpenWA] Errore contatto agente classificatore:', err.message);
      await notificaTelegram(`⚠️ Non riesco a interpretare la risposta di ${pazNome}: "${testo}" — gestiscila manualmente.`);
      return;
    }

    const intento = classificazione?.intento || 'altro';

    if (intento === 'domanda') {
      if (classificazione.rispostaDomanda && pazTelefono) {
        await inviaWhatsApp(pazTelefono, classificazione.rispostaDomanda);
      }
      await notifyAdmin(`💬 ${pazNome} ha fatto una domanda sul suo appuntamento: "${testo}" — le ho risposto io.`, 'info');
      console.log(`[Webhook OpenWA] ${pazNome} → DOMANDA, risposta automatica inviata`);
      return;
    }

    if (intento === 'conferma') {
      await query(`UPDATE appuntamenti SET stato='confermato', updated_at=NOW() WHERE id=$1`, [a.id]);
      await notifyAdmin(`✅ ${pazNome} ha confermato l'appuntamento di ${appDay} alle ${appOra}`, 'conferma');
      console.log(`[Webhook OpenWA] ${pazNome} → CONFERMATO (app ${a.id})`);
      return;
    }

    if (intento === 'annulla' || intento === 'sposta') {
      // Regola esplicita: NON modifichiamo nulla qui. Calcoliamo solo una proposta
      // (nuovo slot per il paziente + miglior candidato per lo slot liberato) e la
      // mandiamo al titolare su Telegram con bottoni Approva/Rifiuta.
      const durataAppMin = minutiDaOrarioWebhook(a.end_time) - minutiDaOrarioWebhook(a.start_time);
      const dataAppStr = dataStringDaColonna(a.data);
      const isVenerdi = new Date(dataAppStr + 'T12:00:00').getDay() === 5;

      const candidati = await candidatiPerDurata(durataAppMin, isVenerdi);
      const migliorCandidato = candidati[0] || null;
      const nuovoSlot = await trovaPrimoPostoDisponibile(durataAppMin, dataAppStr);

      const propRes = await query(`
        INSERT INTO proposte_riprogrammazione
          (appuntamento_id, paziente_id, tipo_risposta, slot_riunito, slot_data, slot_start_time, slot_end_time, candidato_lista_attesa_id)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id
      `, [
        a.id, pazienteId, intento === 'sposta' ? 'sposta' : 'no',
        nuovoSlot?.riunito || null, nuovoSlot?.data || null,
        nuovoSlot?.start_time || null, nuovoSlot?.end_time || null,
        migliorCandidato?.id || null,
      ]);
      const proposalId = propRes.rows[0].id;

      let testoMsg = `📋 ${pazNome} ha risposto "${testo}" all'appuntamento di ${appDay} alle ${appOra}.\n`;
      if (intento === 'sposta' && classificazione.nuovoOrarioRichiesto) {
        testoMsg += `Preferenza indicata: ${classificazione.nuovoOrarioRichiesto}.\n`;
      }
      testoMsg += '\n';
      testoMsg += nuovoSlot
        ? `Nuovo slot proposto per ${pazNome}: ${nuovoSlot.data} ${nuovoSlot.start_time}-${nuovoSlot.end_time} (${nuovoSlot.riunito}).\n`
        : `Nessuno slot libero trovato nei prossimi 30 giorni per ${pazNome}.\n`;
      testoMsg += migliorCandidato
        ? `Per lo slot liberato (${appDay} ${appOra}, ${a.riunito}): ${migliorCandidato.paziente_nome} — ${migliorCandidato.prestazione_nome}.\n`
        : `Nessun candidato compatibile in lista d'attesa per lo slot liberato.\n`;

      await notificaConBottoni(testoMsg, [
        { label: '✅ Approva', dato: `promemoria_approva:${proposalId}` },
        { label: '❌ Rifiuta', dato: `promemoria_rifiuta:${proposalId}` },
      ]);
      console.log(`[Webhook OpenWA] Proposta ${proposalId} creata per ${pazNome}, in attesa di approvazione`);
      return;
    }

    // Risposta non chiara → solo notifica, nessuna azione
    await notificaTelegram(`❓ ${pazNome} ha risposto in modo non chiaro all'appuntamento di ${appDay} alle ${appOra}: "${testo}"`);
    console.log(`[Webhook OpenWA] Risposta non chiara da ${pazNome}: "${testo}"`);

  } catch (err) {
    console.error('[Webhook OpenWA] Errore:', err.message);
  }
});

module.exports = router;
