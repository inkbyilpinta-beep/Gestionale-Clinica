const express = require('express');
const { query, withTransaction } = require('../db');
const { preparaRemindersDomani, eseguiBozzaReminder, rifiutaBozzaReminder } = require('../services/reminders');
const { inviaWhatsApp } = require('../services/openwa');

function dataStringDaColonna(d) {
  if (d instanceof Date) return d.toISOString().slice(0, 10);
  return String(d).slice(0, 10);
}

function formattaGiornoItaliano(dataStr) {
  return new Date(dataStr + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
}

const router = express.Router();

// Autenticazione dedicata: solo chi conosce SEGRETARIO_INTERNAL_TOKEN (il bot segretario).
// Nessun'altra rotta del gestionale è raggiungibile con questo token.
function autenticaInterno(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!process.env.SEGRETARIO_INTERNAL_TOKEN || token !== process.env.SEGRETARIO_INTERNAL_TOKEN) {
    return res.status(401).json({ error: 'Non autorizzato' });
  }
  next();
}
router.use(autenticaInterno);

// POST /api/interno/invia-reminder — prepara la bozza dei reminder di domani (comando manuale).
// NON invia nulla: il segretario mostra la bozza e chiede conferma prima di chiamare
// /bozze-reminder/:id/decisione.
router.post('/invia-reminder', async (req, res) => {
  try {
    const bozza = await preparaRemindersDomani();
    res.json(bozza);
  } catch (err) {
    console.error('[Interno] Errore preparazione bozza reminder:', err);
    res.status(500).json({ error: 'Errore preparazione bozza reminder' });
  }
});

// POST /api/interno/bozze-reminder/:id/decisione — { decisione: "approva" | "rifiuta" }
router.post('/bozze-reminder/:id/decisione', async (req, res) => {
  try {
    const { decisione } = req.body;
    if (!['approva', 'rifiuta'].includes(decisione)) {
      return res.status(400).json({ error: 'decisione deve essere "approva" o "rifiuta"' });
    }
    if (decisione === 'rifiuta') {
      await rifiutaBozzaReminder(req.params.id);
      return res.json({ ok: true, esito: 'rifiutata' });
    }
    const risultato = await eseguiBozzaReminder(req.params.id);
    res.json({ ok: true, esito: 'approvata', ...risultato });
  } catch (err) {
    console.error('[Interno] Errore decisione bozza reminder:', err);
    res.status(400).json({ error: err.message });
  }
});

// POST /api/interno/proposte/:id/decisione — { decisione: "approva" | "rifiuta" }
router.post('/proposte/:id/decisione', async (req, res) => {
  try {
    const { decisione } = req.body;
    if (!['approva', 'rifiuta'].includes(decisione)) {
      return res.status(400).json({ error: 'decisione deve essere "approva" o "rifiuta"' });
    }

    const propRes = await query('SELECT * FROM proposte_riprogrammazione WHERE id=$1', [req.params.id]);
    if (!propRes.rows.length) return res.status(404).json({ error: 'Proposta non trovata' });
    const prop = propRes.rows[0];

    if (prop.stato !== 'in_attesa') {
      return res.status(409).json({ error: `Proposta già decisa (${prop.stato})` });
    }

    if (decisione === 'rifiuta') {
      await query(`UPDATE proposte_riprogrammazione SET stato='rifiutata', decisa_at=NOW() WHERE id=$1`, [prop.id]);
      return res.json({ ok: true, esito: 'rifiutata' });
    }

    // APPROVA: eseguiamo davvero il cambiamento
    const esito = await withTransaction(async (client) => {
      const appRes = await client.query('SELECT * FROM appuntamenti WHERE id=$1', [prop.appuntamento_id]);
      const app = appRes.rows[0];
      if (!app) throw new Error('Appuntamento originale non trovato');

      const slotOriginale = { riunito: app.riunito, data: app.data, start_time: app.start_time, end_time: app.end_time };

      if (prop.tipo_risposta === 'sposta' && prop.slot_data) {
        await client.query(
          `UPDATE appuntamenti SET riunito=$1, data=$2, start_time=$3, end_time=$4, stato='confermato', updated_at=NOW() WHERE id=$5`,
          [prop.slot_riunito, prop.slot_data, prop.slot_start_time, prop.slot_end_time, app.id]
        );
      } else {
        await client.query(`UPDATE appuntamenti SET stato='cancellato', updated_at=NOW() WHERE id=$1`, [app.id]);
      }

      let candidatoInfo = null;
      if (prop.candidato_lista_attesa_id) {
        const laRes = await client.query('SELECT * FROM lista_attesa WHERE id=$1 AND stato=\'in_attesa\'', [prop.candidato_lista_attesa_id]);
        if (laRes.rows.length) {
          const la = laRes.rows[0];
          const nuovoApp = await client.query(
            `INSERT INTO appuntamenti (paziente_id, riunito, tipo, data, start_time, end_time, note, prestazione_id, stato)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'confermato') RETURNING id`,
            [la.paziente_id, slotOriginale.riunito, 'produzione', slotOriginale.data, slotOriginale.start_time, slotOriginale.end_time,
             'Da lista d\'attesa (slot liberato)', la.prestazione_id]
          );
          await client.query(`UPDATE lista_attesa SET stato='prenotato', appuntamento_id=$1 WHERE id=$2`, [nuovoApp.rows[0].id, la.id]);

          const pazLa = await client.query('SELECT nome, telefono, consenso_whatsapp FROM pazienti WHERE id=$1', [la.paziente_id]);
          candidatoInfo = { ...pazLa.rows[0], data: slotOriginale.data, start_time: slotOriginale.start_time };
        }
      }

      return { app, candidatoInfo };
    });

    await query(`UPDATE proposte_riprogrammazione SET stato='approvata', decisa_at=NOW() WHERE id=$1`, [prop.id]);

    // Notifiche WhatsApp DOPO il commit (fuori transazione, non blocca l'esito se falliscono)
    const pazRes = await query('SELECT nome, telefono, consenso_whatsapp FROM pazienti WHERE id=$1', [prop.paziente_id]);
    const paz = pazRes.rows[0];
    if (paz?.telefono && paz.consenso_whatsapp) {
      const testo = prop.tipo_risposta === 'sposta' && prop.slot_data
        ? `Ciao ${paz.nome}, il tuo appuntamento è stato spostato al ${formattaGiornoItaliano(dataStringDaColonna(prop.slot_data))} alle ${String(prop.slot_start_time).slice(0,5)} da Sardent.`
        : `Ciao ${paz.nome}, confermiamo l'annullamento dell'appuntamento da Sardent.`;
      await inviaWhatsApp(paz.telefono, testo);
    }

    if (esito.candidatoInfo?.telefono && esito.candidatoInfo.consenso_whatsapp) {
      const giorno = new Date(esito.candidatoInfo.data).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
      const testoCand = `Ciao ${esito.candidatoInfo.nome}, si è liberato un posto prima del previsto da Sardent: ${giorno} alle ${String(esito.candidatoInfo.start_time).slice(0,5)}. Ti aspettiamo!`;
      await inviaWhatsApp(esito.candidatoInfo.telefono, testoCand);
    }

    res.json({ ok: true, esito: 'approvata' });
  } catch (err) {
    console.error('[Interno] Errore decisione proposta:', err);
    res.status(500).json({ error: 'Errore nell\'esecuzione della decisione' });
  }
});

// GET /api/interno/contesto — appuntamenti dei prossimi giorni + lista d'attesa aperta +
// riuniti attivi. Serve all'assistente conversazionale per rispondere a domande e capire
// a quale appuntamento si riferisce una richiesta di sposta/cancella.
router.get('/contesto', async (req, res) => {
  try {
    const giorni = Math.min(parseInt(req.query.giorni) || 7, 30);
    const appRes = await query(`
      SELECT a.id, a.data, a.start_time, a.end_time, a.riunito, a.tipo, a.stato,
        p.nome || ' ' || p.cognome AS paziente_nome
      FROM appuntamenti a
      JOIN pazienti p ON p.id = a.paziente_id
      WHERE a.data BETWEEN CURRENT_DATE AND CURRENT_DATE + $1::int
        AND a.stato NOT IN ('cancellato')
      ORDER BY a.data, a.start_time
    `, [giorni]);

    const listaRes = await query(`
      SELECT la.id, la.tipo, la.data_richiesta, p.nome || ' ' || p.cognome AS paziente_nome,
        lp.descrizione AS prestazione_nome
      FROM lista_attesa la
      JOIN pazienti p ON p.id = la.paziente_id
      LEFT JOIN listino_prestazioni lp ON lp.id = la.prestazione_id
      WHERE la.stato='in_attesa'
      ORDER BY la.data_richiesta ASC
    `);

    const riunitiRes = await query(`SELECT nome FROM riuniti WHERE attivo=true ORDER BY id`);

    res.json({
      oggi: new Date().toISOString().slice(0, 10),
      appuntamenti: appRes.rows,
      listaAttesa: listaRes.rows,
      riuniti: riunitiRes.rows.map((r) => r.nome),
    });
  } catch (err) {
    console.error('[Interno] Errore /contesto:', err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/interno/risolvi-paziente — { testo } → candidati che corrispondono al nome
router.post('/risolvi-paziente', async (req, res) => {
  try {
    const { testo } = req.body;
    if (!testo) return res.status(400).json({ error: 'testo mancante' });
    const r = await query(`
      SELECT id, nome, cognome, telefono, consenso_whatsapp FROM pazienti
      WHERE unaccent(LOWER(nome || ' ' || cognome)) ILIKE unaccent(LOWER($1))
         OR unaccent(LOWER(cognome || ' ' || nome)) ILIKE unaccent(LOWER($1))
         OR similarity(unaccent(LOWER(nome || ' ' || cognome)), unaccent(LOWER($2))) > 0.4
      ORDER BY similarity(unaccent(LOWER(nome || ' ' || cognome)), unaccent(LOWER($2))) DESC
      LIMIT 5
    `, [`%${testo}%`, testo]);
    res.json({ candidati: r.rows });
  } catch (err) {
    console.error('[Interno] Errore /risolvi-paziente:', err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/interno/risolvi-prestazione — { testo } → candidati dal listino
router.post('/risolvi-prestazione', async (req, res) => {
  try {
    const { testo } = req.body;
    if (!testo) return res.status(400).json({ error: 'testo mancante' });
    const r = await query(`
      SELECT id, descrizione, durata_minuti, categoria FROM listino_prestazioni
      WHERE attivo=true AND unaccent(LOWER(descrizione)) ILIKE unaccent(LOWER($1))
      ORDER BY descrizione LIMIT 5
    `, [`%${testo}%`]);
    res.json({ candidati: r.rows });
  } catch (err) {
    console.error('[Interno] Errore /risolvi-prestazione:', err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/interno/proposte-gestionale — { tipo, payload, descrizione }
// Crea solo la proposta (nessuna scrittura su appuntamenti). Controlla eventuali conflitti
// di orario e li segnala nella risposta, ma crea comunque la proposta: deciderà il titolare.
router.post('/proposte-gestionale', async (req, res) => {
  try {
    const { tipo, payload, descrizione } = req.body;
    if (!['crea', 'sposta', 'cancella', 'messaggio'].includes(tipo)) {
      return res.status(400).json({ error: 'tipo deve essere crea, sposta, cancella o messaggio' });
    }
    if (tipo === 'messaggio' && (!payload.telefono || !payload.testo)) {
      return res.status(400).json({ error: 'per "messaggio" servono telefono e testo nel payload' });
    }

    let conflitto = null;
    if (tipo === 'crea' || tipo === 'sposta') {
      const idDaEscludere = tipo === 'sposta' ? payload.appuntamento_id : null;
      const confRes = await query(`
        SELECT a.id, p.nome || ' ' || p.cognome AS paziente_nome, a.start_time, a.end_time
        FROM appuntamenti a JOIN pazienti p ON p.id = a.paziente_id
        WHERE a.riunito=$1 AND a.data=$2 AND a.stato NOT IN ('cancellato','no_show')
          AND (a.start_time, a.end_time) OVERLAPS ($3::time, $4::time)
          AND ($5::int IS NULL OR a.id != $5)
      `, [payload.riunito, payload.data, payload.start_time, payload.end_time, idDaEscludere]);
      if (confRes.rows.length) conflitto = confRes.rows[0];
    }

    const ins = await query(
      `INSERT INTO proposte_gestionale (tipo, payload, descrizione) VALUES ($1,$2,$3) RETURNING id`,
      [tipo, JSON.stringify(payload), descrizione || null]
    );

    res.json({ proposalId: ins.rows[0].id, conflitto });
  } catch (err) {
    console.error('[Interno] Errore /proposte-gestionale:', err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/interno/proposte-gestionale/:id/decisione — { decisione: "approva" | "rifiuta" }
router.post('/proposte-gestionale/:id/decisione', async (req, res) => {
  try {
    const { decisione } = req.body;
    if (!['approva', 'rifiuta'].includes(decisione)) {
      return res.status(400).json({ error: 'decisione deve essere "approva" o "rifiuta"' });
    }

    const propRes = await query('SELECT * FROM proposte_gestionale WHERE id=$1', [req.params.id]);
    if (!propRes.rows.length) return res.status(404).json({ error: 'Proposta non trovata' });
    const prop = propRes.rows[0];
    if (prop.stato !== 'in_attesa') {
      return res.status(409).json({ error: `Proposta già decisa (${prop.stato})` });
    }

    if (decisione === 'rifiuta') {
      await query(`UPDATE proposte_gestionale SET stato='rifiutata', decisa_at=NOW() WHERE id=$1`, [prop.id]);
      return res.json({ ok: true, esito: 'rifiutata' });
    }

    const p = prop.payload;

    if (prop.tipo === 'crea') {
      await query(`
        INSERT INTO appuntamenti (paziente_id, riunito, tipo, data, start_time, end_time, note, prestazione_id)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      `, [p.paziente_id, p.riunito, p.tipo || 'produzione', p.data, p.start_time, p.end_time, p.note || null, p.prestazione_id || null]);
    } else if (prop.tipo === 'sposta') {
      await query(`
        UPDATE appuntamenti SET riunito=$1, data=$2, start_time=$3, end_time=$4, updated_at=NOW() WHERE id=$5
      `, [p.riunito, p.data, p.start_time, p.end_time, p.appuntamento_id]);
    } else if (prop.tipo === 'cancella') {
      await query(`UPDATE appuntamenti SET stato='cancellato', updated_at=NOW() WHERE id=$1`, [p.appuntamento_id]);
    } else if (prop.tipo === 'messaggio') {
      await inviaWhatsApp(p.telefono, p.testo);
    }

    await query(`UPDATE proposte_gestionale SET stato='approvata', decisa_at=NOW() WHERE id=$1`, [prop.id]);
    res.json({ ok: true, esito: 'approvata' });
  } catch (err) {
    console.error('[Interno] Errore decisione proposta gestionale:', err);
    res.status(500).json({ error: 'Errore nell\'esecuzione della decisione' });
  }
});

module.exports = router;
