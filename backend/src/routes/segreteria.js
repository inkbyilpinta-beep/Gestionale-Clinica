// ─────────────────────────────────────────────────────────────
// SEGRETERIA — rotte per la chat "segretario" (Claude Code sul PC dello studio).
//
// La chat NON parla con queste rotte da internet: entra via SSH come utente Linux
// `segretario`, che può lanciare solo il comando `sardent`, il quale chiama queste
// rotte da dentro il server (127.0.0.1).
//
// Doppio lucchetto:
//   1. la connessione deve arrivare fisicamente da 127.0.0.1 e NON passare da nginx
//      (nginx aggiunge sempre X-Real-IP / X-Forwarded-For: se ci sono → rifiuto);
//   2. token dedicato SEGRETERIA_TOKEN (se manca nel .env → tutto chiuso).
//
// Cosa vede: solo nome, telefono, consenso WhatsApp e appuntamenti.
// Mai cartelle cliniche, piani, preventivi, pagamenti.
// Annullamenti: solo RICHIESTA (proposte_gestionale), approvazione del titolare.
// ─────────────────────────────────────────────────────────────
const express = require('express');
const crypto = require('crypto');
const { query, withTransaction } = require('../db');

const router = express.Router();

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function soloLocaleConToken(req, res, next) {
  const peer = req.socket.remoteAddress;
  const daNginx = req.headers['x-real-ip'] || req.headers['x-forwarded-for'];
  if (!LOOPBACK.has(peer) || daNginx) {
    return res.status(403).json({ error: 'Accesso consentito solo dall\'interno del server' });
  }
  const atteso = process.env.SEGRETERIA_TOKEN || '';
  const ricevuto = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const a = Buffer.from(atteso), b = Buffer.from(ricevuto);
  if (atteso.length < 32 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Non autorizzato' });
  }
  next();
}
router.use(soloLocaleConToken);

// ── utilità ──────────────────────────────────────────────────
const RE_DATA = /^\d{4}-\d{2}-\d{2}$/;
const RE_ORA  = /^([01]\d|2[0-3]):[0-5]\d$/;
const STATI_ESCLUSI = `('cancellato','no_show','completato')`;
const OGGI_ROMA = `(NOW() AT TIME ZONE 'Europe/Rome')::date`;

const minuti = (hhmm) => { const [h, m] = String(hhmm).slice(0, 5).split(':').map(Number); return h * 60 + m; };
const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

// Calcola l'orario di fine da end_time oppure da durata (minuti)
function orarioFine(start_time, end_time, durata) {
  if (end_time) return RE_ORA.test(end_time) ? end_time : null;
  const d = parseInt(durata, 10);
  if (!d || d < 5 || d > 480) return null;
  const fine = minuti(start_time) + d;
  return fine < 24 * 60 ? hhmm(fine) : null;
}

async function registra(azione, recordId, dettagli) {
  try {
    await query(
      `INSERT INTO log_attivita (utente_id, azione, tabella, record_id, dettagli) VALUES (NULL,$1,'appuntamenti',$2,$3)`,
      [azione, recordId || null, JSON.stringify({ attore: 'segretario', ...dettagli })]
    );
  } catch (e) {
    console.error('[Segreteria] Log non scritto:', e.message);
  }
}

async function riunitiAttivi() {
  const r = await query(`SELECT nome FROM riuniti WHERE attivo=true ORDER BY nome`);
  return r.rows.map((x) => x.nome);
}

// Orari dello studio: da impostazioni se presenti, altrimenti 09:00–19:00
async function orariStudio() {
  const r = await query(`SELECT chiave, valore FROM impostazioni WHERE chiave IN ('orario_apertura','orario_chiusura')`);
  const m = Object.fromEntries(r.rows.map((x) => [x.chiave, x.valore]));
  return {
    apertura: RE_ORA.test(m.orario_apertura || '') ? m.orario_apertura : '09:00',
    chiusura: RE_ORA.test(m.orario_chiusura || '') ? m.orario_chiusura : '19:00',
  };
}

async function conflitto(riunito, data, start, end, escludiId = null) {
  const r = await query(`
    SELECT a.id, a.start_time, a.end_time, p.nome || ' ' || p.cognome AS paziente
    FROM appuntamenti a JOIN pazienti p ON p.id = a.paziente_id
    WHERE a.riunito=$1 AND a.data=$2 AND a.stato NOT IN ('cancellato','no_show')
      AND (a.start_time, a.end_time) OVERLAPS ($3::time, $4::time)
      AND ($5::int IS NULL OR a.id <> $5)
    LIMIT 1`, [riunito, data, start, end, escludiId]);
  return r.rows[0] || null;
}

const SELECT_APP = `
  SELECT a.id, to_char(a.data,'YYYY-MM-DD') AS data,
    to_char(a.start_time,'HH24:MI') AS inizio, to_char(a.end_time,'HH24:MI') AS fine,
    a.riunito, a.stato, a.reminder_inviato,
    p.id AS paziente_id, p.nome, p.cognome, p.telefono, p.consenso_whatsapp,
    COALESCE((SELECT string_agg(lp.descrizione, ', ' ORDER BY ap.ordine)
              FROM appuntamento_prestazioni ap JOIN listino_prestazioni lp ON lp.id = ap.prestazione_id
              WHERE ap.appuntamento_id = a.id),
             (SELECT descrizione FROM listino_prestazioni WHERE id = a.prestazione_id)) AS prestazioni
  FROM appuntamenti a JOIN pazienti p ON p.id = a.paziente_id`;

// ── LETTURA ──────────────────────────────────────────────────

// GET /da-contattare?data=YYYY-MM-DD (default: domani) — chi avvisare per quel giorno
router.get('/da-contattare', async (req, res) => {
  try {
    const data = req.query.data;
    if (data && !RE_DATA.test(data)) return res.status(400).json({ error: 'data nel formato AAAA-MM-GG' });
    const r = await query(`${SELECT_APP}
      WHERE a.data = COALESCE($1::date, ${OGGI_ROMA} + 1) AND a.stato NOT IN ${STATI_ESCLUSI}
      ORDER BY a.start_time, a.riunito`, [data || null]);
    res.json({ appuntamenti: r.rows });
  } catch (err) {
    console.error('[Segreteria] /da-contattare:', err.message);
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /agenda?dal=YYYY-MM-DD&al=YYYY-MM-DD (max 31 giorni, default oggi+7)
router.get('/agenda', async (req, res) => {
  try {
    const { dal, al } = req.query;
    if ((dal && !RE_DATA.test(dal)) || (al && !RE_DATA.test(al))) return res.status(400).json({ error: 'date nel formato AAAA-MM-GG' });
    const r = await query(`${SELECT_APP}
      WHERE a.data BETWEEN COALESCE($1::date, ${OGGI_ROMA})
                       AND LEAST(COALESCE($2::date, COALESCE($1::date, ${OGGI_ROMA}) + 7), COALESCE($1::date, ${OGGI_ROMA}) + 31)
        AND a.stato NOT IN ('cancellato')
      ORDER BY a.data, a.start_time, a.riunito`, [dal || null, al || null]);
    res.json({ appuntamenti: r.rows });
  } catch (err) {
    console.error('[Segreteria] /agenda:', err.message);
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /liberi?data=YYYY-MM-DD&durata=30[&riunito=Riunito 1] — fasce libere
router.get('/liberi', async (req, res) => {
  try {
    const { data, riunito } = req.query;
    const durata = parseInt(req.query.durata, 10) || 30;
    if (!data || !RE_DATA.test(data)) return res.status(400).json({ error: 'data richiesta (AAAA-MM-GG)' });
    const tutti = await riunitiAttivi();
    if (riunito && !tutti.includes(riunito)) return res.status(400).json({ error: `riunito non valido (${tutti.join(', ')})` });
    const { apertura, chiusura } = await orariStudio();
    const out = {};
    for (const rn of (riunito ? [riunito] : tutti)) {
      const occ = await query(`
        SELECT to_char(start_time,'HH24:MI') s, to_char(end_time,'HH24:MI') e FROM appuntamenti
        WHERE riunito=$1 AND data=$2 AND stato NOT IN ('cancellato','no_show') ORDER BY start_time`, [rn, data]);
      const fasce = [];
      let cur = minuti(apertura);
      for (const o of occ.rows) {
        if (minuti(o.s) - cur >= durata) fasce.push({ dalle: hhmm(cur), alle: o.s });
        cur = Math.max(cur, minuti(o.e));
      }
      if (minuti(chiusura) - cur >= durata) fasce.push({ dalle: hhmm(cur), alle: chiusura });
      out[rn] = fasce;
    }
    res.json({ data, durata, orario_studio: { apertura, chiusura }, liberi: out });
  } catch (err) {
    console.error('[Segreteria] /liberi:', err.message);
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /pazienti?q=testo — ricerca per nome/cognome/telefono (min 2 caratteri, max 10 risultati)
router.get('/pazienti', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.status(400).json({ error: 'scrivi almeno 2 caratteri' });
    const cifre = q.replace(/\D/g, '');
    const r = await query(`
      SELECT p.id, p.nome, p.cognome, p.telefono, p.consenso_whatsapp,
        (SELECT to_char(a.data,'YYYY-MM-DD') || ' ' || to_char(a.start_time,'HH24:MI') FROM appuntamenti a
          WHERE a.paziente_id = p.id AND a.data >= ${OGGI_ROMA} AND a.stato NOT IN ('cancellato','no_show')
          ORDER BY a.data, a.start_time LIMIT 1) AS prossimo_appuntamento
      FROM pazienti p
      WHERE unaccent(LOWER(p.nome || ' ' || p.cognome)) ILIKE unaccent(LOWER($1))
         OR unaccent(LOWER(p.cognome || ' ' || p.nome)) ILIKE unaccent(LOWER($1))
         OR ($2 <> '' AND length($2) >= 6 AND regexp_replace(COALESCE(p.telefono,''),'[^0-9]','','g') LIKE '%' || $2 || '%')
      ORDER BY p.cognome, p.nome LIMIT 10`, [`%${q}%`, cifre]);
    res.json({ pazienti: r.rows });
  } catch (err) {
    console.error('[Segreteria] /pazienti:', err.message);
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /prestazioni?q=testo — voci di listino attive con durata (per prenotare)
router.get('/prestazioni', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.status(400).json({ error: 'scrivi almeno 2 caratteri' });
    const r = await query(`
      SELECT id, descrizione, durata_minuti FROM listino_prestazioni
      WHERE attivo=true AND unaccent(LOWER(descrizione)) ILIKE unaccent(LOWER($1))
      ORDER BY descrizione LIMIT 10`, [`%${q}%`]);
    res.json({ prestazioni: r.rows });
  } catch (err) {
    console.error('[Segreteria] /prestazioni:', err.message);
    res.status(500).json({ error: 'Errore server' });
  }
});

// ── SCRITTURA (diretta) ──────────────────────────────────────

// POST /appuntamenti/:id/esito — { esito: 'inviato' | 'confermato' }
//   inviato    → reminder_inviato=true, stato 'incerto' (in attesa di risposta), come il vecchio flusso
//   confermato → stato 'confermato'
router.post('/appuntamenti/:id/esito', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { esito } = req.body || {};
    if (!['inviato', 'confermato'].includes(esito)) return res.status(400).json({ error: 'esito: inviato oppure confermato' });
    const sql = esito === 'inviato'
      ? `UPDATE appuntamenti SET reminder_inviato=true,
           stato = CASE WHEN stato IN ('confermato','in_attesa') THEN 'incerto' ELSE stato END, updated_at=NOW()
         WHERE id=$1 AND data >= ${OGGI_ROMA} AND stato NOT IN ${STATI_ESCLUSI} RETURNING id, stato, reminder_inviato`
      : `UPDATE appuntamenti SET stato='confermato', updated_at=NOW()
         WHERE id=$1 AND data >= ${OGGI_ROMA} AND stato IN ('incerto','in_attesa','confermato') RETURNING id, stato, reminder_inviato`;
    const r = await query(sql, [id]);
    if (!r.rows.length) return res.status(404).json({ error: 'Appuntamento non trovato, passato o già chiuso/cancellato' });
    await registra(`segreteria_esito_${esito}`, id, {});
    res.json({ ok: true, appuntamento: r.rows[0] });
  } catch (err) {
    console.error('[Segreteria] /esito:', err.message);
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /appuntamenti — { paziente_id, data, start_time, end_time | durata, riunito, prestazione_ids?, note? }
router.post('/appuntamenti', async (req, res) => {
  try {
    const b = req.body || {};
    const pazienteId = parseInt(b.paziente_id, 10);
    if (!pazienteId) return res.status(400).json({ error: 'paziente_id richiesto' });
    if (!RE_DATA.test(b.data || '')) return res.status(400).json({ error: 'data nel formato AAAA-MM-GG' });
    if (!RE_ORA.test(b.start_time || '')) return res.status(400).json({ error: 'start_time nel formato HH:MM' });
    const fine = orarioFine(b.start_time, b.end_time, b.durata);
    if (!fine || minuti(fine) <= minuti(b.start_time)) return res.status(400).json({ error: 'serve end_time (HH:MM) dopo l\'inizio, oppure durata in minuti' });
    const tutti = await riunitiAttivi();
    if (!tutti.includes(b.riunito)) return res.status(400).json({ error: `riunito non valido (${tutti.join(', ')})` });
    const passato = await query(`SELECT $1::date < ${OGGI_ROMA} AS p`, [b.data]);
    if (passato.rows[0].p) return res.status(400).json({ error: 'non si possono creare appuntamenti nel passato' });
    const paz = await query(`SELECT id FROM pazienti WHERE id=$1`, [pazienteId]);
    if (!paz.rows.length) return res.status(404).json({ error: 'paziente non trovato' });
    const ids = Array.isArray(b.prestazione_ids) ? b.prestazione_ids.map((x) => parseInt(x, 10)).filter(Boolean) : [];
    if (ids.length) {
      const ok = await query(`SELECT count(*)::int n FROM listino_prestazioni WHERE id = ANY($1::int[]) AND attivo=true`, [ids]);
      if (ok.rows[0].n !== new Set(ids).size) return res.status(400).json({ error: 'prestazione_ids non validi' });
    }
    const c = await conflitto(b.riunito, b.data, b.start_time, fine);
    if (c) return res.status(409).json({ error: 'Orario occupato', occupato_da: { id: c.id, paziente: c.paziente, inizio: String(c.start_time).slice(0, 5), fine: String(c.end_time).slice(0, 5) } });

    const note = `[Segretario] ${String(b.note || '').slice(0, 500)}`.trim();
    const app = await withTransaction(async (client) => {
      const r = await client.query(`
        INSERT INTO appuntamenti (paziente_id, riunito, tipo, data, start_time, end_time, note, prestazione_id, stato)
        VALUES ($1,$2,'produzione',$3,$4,$5,$6,$7,'confermato') RETURNING id`,
        [pazienteId, b.riunito, b.data, b.start_time, fine, note, ids[0] || null]);
      for (let i = 0; i < ids.length; i++) {
        await client.query(`INSERT INTO appuntamento_prestazioni (appuntamento_id, prestazione_id, ordine) VALUES ($1,$2,$3)`, [r.rows[0].id, ids[i], i]);
      }
      return r.rows[0];
    });
    await registra('segreteria_crea', app.id, { paziente_id: pazienteId, data: b.data, inizio: b.start_time, fine, riunito: b.riunito });
    res.status(201).json({ ok: true, id: app.id, data: b.data, inizio: b.start_time, fine, riunito: b.riunito });
  } catch (err) {
    console.error('[Segreteria] POST /appuntamenti:', err.message);
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /appuntamenti/:id/sposta — { data, start_time, end_time | durata (default: stessa durata), riunito? }
router.post('/appuntamenti/:id/sposta', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const b = req.body || {};
    const cur = await query(`SELECT id, riunito, to_char(data,'YYYY-MM-DD') data, to_char(start_time,'HH24:MI') s, to_char(end_time,'HH24:MI') e, stato
                             FROM appuntamenti WHERE id=$1`, [id]);
    if (!cur.rows.length) return res.status(404).json({ error: 'Appuntamento non trovato' });
    const a = cur.rows[0];
    if (['cancellato', 'no_show', 'completato'].includes(a.stato)) return res.status(409).json({ error: `Appuntamento ${a.stato}: non si sposta` });
    if (!RE_DATA.test(b.data || '')) return res.status(400).json({ error: 'data nel formato AAAA-MM-GG' });
    if (!RE_ORA.test(b.start_time || '')) return res.status(400).json({ error: 'start_time nel formato HH:MM' });
    const durataAtt = minuti(a.e) - minuti(a.s);
    const fine = orarioFine(b.start_time, b.end_time, b.durata || durataAtt);
    if (!fine || minuti(fine) <= minuti(b.start_time)) return res.status(400).json({ error: 'orario di fine non valido' });
    const riunito = b.riunito || a.riunito;
    const tutti = await riunitiAttivi();
    if (!tutti.includes(riunito)) return res.status(400).json({ error: `riunito non valido (${tutti.join(', ')})` });
    const passato = await query(`SELECT $1::date < ${OGGI_ROMA} AS p`, [b.data]);
    if (passato.rows[0].p) return res.status(400).json({ error: 'non si può spostare nel passato' });
    const c = await conflitto(riunito, b.data, b.start_time, fine, id);
    if (c) return res.status(409).json({ error: 'Orario occupato', occupato_da: { id: c.id, paziente: c.paziente, inizio: String(c.start_time).slice(0, 5), fine: String(c.end_time).slice(0, 5) } });

    // Spostato su richiesta/accordo del paziente → confermato; il reminder andrà rifatto per la nuova data
    await query(`UPDATE appuntamenti SET data=$1, start_time=$2, end_time=$3, riunito=$4,
                   stato='confermato', reminder_inviato=false, updated_at=NOW() WHERE id=$5`,
                [b.data, b.start_time, fine, riunito, id]);
    await registra('segreteria_sposta', id, { da: { data: a.data, inizio: a.s, fine: a.e, riunito: a.riunito }, a: { data: b.data, inizio: b.start_time, fine, riunito } });
    res.json({ ok: true, id, data: b.data, inizio: b.start_time, fine, riunito });
  } catch (err) {
    console.error('[Segreteria] /sposta:', err.message);
    res.status(500).json({ error: 'Errore server' });
  }
});

// ── ANNULLAMENTO: solo richiesta, decide il titolare ────────

// POST /appuntamenti/:id/richiesta-annullamento — { motivo }
router.post('/appuntamenti/:id/richiesta-annullamento', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const motivo = String((req.body || {}).motivo || '').trim().slice(0, 500);
    if (!motivo) return res.status(400).json({ error: 'motivo richiesto' });
    const r = await query(`${SELECT_APP} WHERE a.id=$1`, [id]);
    if (!r.rows.length) return res.status(404).json({ error: 'Appuntamento non trovato' });
    const a = r.rows[0];
    if (['cancellato', 'no_show', 'completato'].includes(a.stato)) return res.status(409).json({ error: `Appuntamento già ${a.stato}` });
    const gia = await query(`SELECT id FROM proposte_gestionale WHERE tipo='cancella' AND stato='in_attesa' AND (payload->>'appuntamento_id')::int=$1`, [id]);
    if (gia.rows.length) return res.json({ ok: true, proposta_id: gia.rows[0].id, gia_presente: true, stato: 'in attesa di approvazione' });
    const descr = `Annullare ${a.nome} ${a.cognome} — ${a.data} ${a.inizio} (${a.riunito}). Motivo: ${motivo}`;
    const ins = await query(`INSERT INTO proposte_gestionale (tipo, payload, descrizione) VALUES ('cancella',$1,$2) RETURNING id`,
      [JSON.stringify({ appuntamento_id: id, motivo, origine: 'segretario' }), descr]);
    await registra('segreteria_richiesta_annullamento', id, { proposta_id: ins.rows[0].id, motivo });
    res.status(201).json({ ok: true, proposta_id: ins.rows[0].id, stato: 'in attesa di approvazione' });
  } catch (err) {
    console.error('[Segreteria] /richiesta-annullamento:', err.message);
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /richieste — stato delle richieste di annullamento fatte dal segretario (ultimi 30 giorni)
router.get('/richieste', async (req, res) => {
  try {
    const r = await query(`
      SELECT id, descrizione, stato, to_char(created_at,'YYYY-MM-DD HH24:MI') creata, to_char(decisa_at,'YYYY-MM-DD HH24:MI') decisa
      FROM proposte_gestionale WHERE payload->>'origine'='segretario' AND created_at > NOW() - INTERVAL '30 days'
      ORDER BY id DESC LIMIT 50`);
    res.json({ richieste: r.rows });
  } catch (err) {
    console.error('[Segreteria] /richieste:', err.message);
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
