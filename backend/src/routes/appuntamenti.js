const express = require('express');
const { query, withTransaction } = require('../db');
const { auth, requireRole } = require('../middleware/auth');
const { notify, notifyAll, sendWhatsApp } = require('../services/notify');

const router = express.Router();
router.use(auth);

// GET /api/appuntamenti?data=2026-05-20
router.get('/', async (req, res) => {
  try {
    const { data, settimana_dal, dal, al, medico_id, paziente_id, search, tecnico_presente } = req.query;
    let sql = `
      SELECT a.*,
        p.nome||' '||p.cognome AS paziente_nome, p.telefono AS paziente_tel,
        u.nome||' '||u.cognome AS medico_nome,
        lp.descrizione AS prestazione_nome, lp.durata_minuti, lp.categoria AS prestazione_categoria,
        COALESCE((
          SELECT json_agg(json_build_object(
            'id', lp2.id, 'nome', lp2.descrizione,
            'categoria', lp2.categoria, 'durata_minuti', lp2.durata_minuti
          ) ORDER BY ap.ordine)
          FROM appuntamento_prestazioni ap
          JOIN listino_prestazioni lp2 ON lp2.id = ap.prestazione_id
          WHERE ap.appuntamento_id = a.id
        ), '[]') AS prestazioni
      FROM appuntamenti a
      JOIN pazienti p ON p.id = a.paziente_id
      LEFT JOIN utenti u ON u.id = a.medico_id
      LEFT JOIN listino_prestazioni lp ON lp.id = a.prestazione_id
      WHERE 1=1
    `;
    const params = [];
    if (data) { params.push(data); sql += ` AND a.data=$${params.length}`; }
    if (settimana_dal) {
      params.push(settimana_dal);
      sql += ` AND a.data >= $${params.length} AND a.data < $${params.length}::date + 7`;
    }
    if (dal) { params.push(dal); sql += ` AND a.data >= $${params.length}`; }
    if (al)  { params.push(al);  sql += ` AND a.data <= $${params.length}`; }
    if (medico_id)   { params.push(medico_id);   sql += ` AND a.medico_id=$${params.length}`; }
    if (paziente_id) { params.push(paziente_id); sql += ` AND a.paziente_id=$${params.length}`; }
    if (tecnico_presente === 'true') { sql += ` AND a.tecnico_presente = TRUE`; }
    if (search) {
      params.push(`%${search}%`);
      sql += ` AND (p.nome ILIKE $${params.length} OR p.cognome ILIKE $${params.length} OR (p.nome||' '||p.cognome) ILIKE $${params.length} OR (p.cognome||' '||p.nome) ILIKE $${params.length})`;
    }
    sql += ` ORDER BY a.data DESC, a.start_time`;
    if (search) sql += ` LIMIT 80`;
    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/appuntamenti
router.post('/', requireRole('admin', 'assistente', 'medico', 'riunito'), async (req, res) => {
  try {
    const { paziente_id, medico_id, riunito, tipo, data, start_time, end_time, note, prestazione_id, prestazione_ids, tecnico_presente } = req.body;
    if (!paziente_id || !riunito || !tipo || !data || !start_time) {
      return res.status(400).json({ error: 'Dati mancanti' });
    }
    // prestazione_ids è la lista completa (nuovo multi-prestazione); prestazione_id resta
    // per retrocompatibilità coi client vecchi — se arriva solo quello, diventa lista di uno.
    const idsList = Array.isArray(prestazione_ids) && prestazione_ids.length
      ? prestazione_ids
      : (prestazione_id ? [prestazione_id] : []);
    const prestazionePrincipale = idsList[0] || null;

    // Controlla conflitti
    const conflitto = await query(`
      SELECT id FROM appuntamenti
      WHERE riunito=$1 AND data=$2 AND stato NOT IN ('cancellato','no_show')
      AND (start_time, end_time) OVERLAPS ($3::time, $4::time)
    `, [riunito, data, start_time, end_time||start_time]);
    if (conflitto.rows.length) return res.status(409).json({ error: 'Slot già occupato' });

    const appuntamento = await withTransaction(async (client) => {
      const result = await client.query(`
        INSERT INTO appuntamenti (paziente_id, medico_id, riunito, tipo, data, start_time, end_time, note, prestazione_id, tecnico_presente)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *
      `, [paziente_id, medico_id||null, riunito, tipo, data, start_time, end_time||start_time, note||null, prestazionePrincipale, tecnico_presente||false]);
      const app = result.rows[0];
      for (let i = 0; i < idsList.length; i++) {
        await client.query(
          `INSERT INTO appuntamento_prestazioni (appuntamento_id, prestazione_id, ordine) VALUES ($1,$2,$3)`,
          [app.id, idsList[i], i]
        );
      }
      return app;
    });
    res.status(201).json(appuntamento);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/appuntamenti/:id — modifica completa
router.put('/:id', requireRole('admin', 'assistente', 'medico', 'riunito'), async (req, res) => {
  try {
    const { paziente_id, medico_id, riunito, tipo, data, start_time, end_time, note, prestazione_id, prestazione_ids, tecnico_presente } = req.body;
    const idsList = Array.isArray(prestazione_ids)
      ? prestazione_ids
      : (prestazione_id ? [prestazione_id] : []);
    const prestazionePrincipale = idsList[0] || null;

    const app = await withTransaction(async (client) => {
      const result = await client.query(`
        UPDATE appuntamenti SET
          paziente_id      = COALESCE($1, paziente_id),
          medico_id        = $2,
          riunito          = COALESCE($3, riunito),
          tipo             = COALESCE($4, tipo),
          data             = COALESCE($5, data),
          start_time       = COALESCE($6, start_time),
          end_time         = COALESCE($7, end_time),
          note             = $8,
          prestazione_id   = $9,
          tecnico_presente = COALESCE($10, tecnico_presente),
          updated_at       = NOW()
        WHERE id = $11 RETURNING *
      `, [
        paziente_id||null, medico_id||null, riunito||null,
        tipo||null, data||null, start_time||null, end_time||null,
        note||null, prestazionePrincipale,
        tecnico_presente !== undefined ? tecnico_presente : null,
        req.params.id
      ]);
      if (!result.rows.length) return null;
      // Lista prestazioni inviata esplicitamente (anche vuota) → sostituisce quella salvata
      if (prestazione_ids !== undefined) {
        await client.query(`DELETE FROM appuntamento_prestazioni WHERE appuntamento_id=$1`, [req.params.id]);
        for (let i = 0; i < idsList.length; i++) {
          await client.query(
            `INSERT INTO appuntamento_prestazioni (appuntamento_id, prestazione_id, ordine) VALUES ($1,$2,$3)`,
            [req.params.id, idsList[i], i]
          );
        }
      }
      return result.rows[0];
    });
    if (!app) return res.status(404).json({ error: 'Appuntamento non trovato' });
    res.json(app);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/appuntamenti/:id/stato — aggiorna solo stato
const STATI_VALIDI = ['confermato','in_attesa','arrivato','completato','no_show','cancellato','incerto'];
router.put('/:id/stato', requireRole('admin', 'assistente', 'medico', 'riunito'), async (req, res) => {
  try {
    const { stato } = req.body;
    if (!STATI_VALIDI.includes(stato)) return res.status(400).json({ error: 'Stato non valido' });
    const result = await query(
      'UPDATE appuntamenti SET stato=$1, updated_at=NOW() WHERE id=$2 RETURNING *, paziente_id',
      [stato, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Appuntamento non trovato' });

    const app = result.rows[0];
    const paz = await query('SELECT nome||chr(32)||cognome AS nome FROM pazienti WHERE id=$1', [app.paziente_id]);
    const nomePaz = paz.rows[0]?.nome || 'Paziente';

    if (stato === 'arrivato') {
      const utR = await query(
        `SELECT u.id FROM utenti u JOIN riuniti r ON r.id=u.riunito_id WHERE r.nome=$1 AND u.attivo=true`,
        [app.riunito]
      );
      if (utR.rows.length) {
        await notify(utR.rows[0].id, 'paziente_arrivato',
          `${nomePaz} è in sala d'attesa (${app.start_time?.slice(0,5)})`);
      }
    }

    if (stato === 'no_show') {
      await notifyAll(`${nomePaz} non si è presentato — slot ${app.start_time?.slice(0,5)} libero`, 'noshow');
    }

    // Se lo slot si libera, suggerisci candidati dalla lista d'attesa
    let suggeriti = [];
    if (stato === 'cancellato' || stato === 'no_show') {
      suggeriti = await candidatiListaAttesa(app.tipo);
    }
    res.json({ ...app, suggeriti });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/appuntamenti/:id/reminder — invia reminder WA manuale
router.post('/:id/reminder', requireRole('admin', 'assistente', 'riunito'), async (req, res) => {
  try {
    const app = await query(
      `SELECT a.*, p.nome, p.cognome, p.telefono
       FROM appuntamenti a JOIN pazienti p ON p.id=a.paziente_id
       WHERE a.id=$1`,
      [req.params.id]
    );
    if (!app.rows.length) return res.status(404).json({ error: 'Appuntamento non trovato' });
    const a = app.rows[0];
    if (!a.telefono) return res.status(400).json({ error: 'Paziente senza numero di telefono' });

    const ora    = String(a.start_time).slice(0,5);
    const giorno = new Date(a.data + 'T12:00:00').toLocaleDateString('it-IT', {weekday:'long', day:'numeric', month:'long'});
    const studio = process.env.CLINIC_NAME || 'lo studio';
    // Variabili template: {{1}}=nome, {{2}}=giorno, {{3}}=ora, {{4}}=studio
    const result = await sendWhatsApp(a.telefono, [a.nome, giorno, ora, studio]);
    if (!result.ok) return res.status(500).json({ error: result.error || 'Invio fallito' });

    await query(
      `UPDATE appuntamenti SET reminder_inviato=true, stato='incerto', updated_at=NOW() WHERE id=$1`,
      [req.params.id]
    );
    await query(
      `INSERT INTO reminder_log (paziente_id, appuntamento_id, canale, messaggio) VALUES ($1,$2,'whatsapp',$3)`,
      [a.paziente_id, req.params.id, `template:${process.env.SENDAPP_TEMPLATE_NAME} → ${a.nome} ${giorno} ${ora}`]
    );
    res.json({ ok: true, tel: result.tel, sid: result.sid });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// Cerca i primi 5 candidati in lista d'attesa per un dato tipo di appuntamento
async function candidatiListaAttesa(tipo) {
  if (!tipo) return [];
  const r = await query(`
    SELECT la.id, la.paziente_id, la.tipo, la.note, la.data_richiesta,
      p.nome || ' ' || p.cognome AS paziente_nome,
      p.telefono AS paziente_tel,
      lp.descrizione AS prestazione_nome
    FROM lista_attesa la
    JOIN pazienti p ON p.id = la.paziente_id
    LEFT JOIN listino_prestazioni lp ON lp.id = la.prestazione_id
    WHERE la.tipo=$1 AND la.stato='in_attesa'
    ORDER BY la.data_richiesta ASC, la.created_at ASC
    LIMIT 5
  `, [tipo]);
  return r.rows;
}

// ── TROVA POSTI LIBERI ─────────────────────────────────────────────────────
// Orari di apertura per giorno della settimana (0=domenica ... 6=sabato).
// Lun/Gio/Ven pomeriggio, Mar/Mer mattina, sab/dom chiuso.
const ORARI_PER_GIORNO = {
  0: null,
  1: ['15:00', '19:00'],
  2: ['09:00', '13:00'],
  3: ['09:00', '13:00'],
  4: ['15:00', '19:00'],
  5: ['15:00', '19:00'],
  6: null,
};

function minutiDaOrario(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function orarioDaMinuti(min) {
  const h = String(Math.floor(min / 60)).padStart(2, '0');
  const m = String(min % 60).padStart(2, '0');
  return `${h}:${m}`;
}

// Trova gli slot liberi (≥30 minuti) di un riunito in una data, con i candidati
// compatibili dalla lista d'attesa (stessa durata minima, ≤ durata del buco).
// Il venerdì (giornata delle estrazioni) i candidati devono richiedere un'estrazione
// (non esiste una categoria dedicata nel listino, quindi si confronta la descrizione).
async function trovaPostiLiberi(riunito, data) {
  const giornoSettimana = new Date(data + 'T12:00:00').getDay();
  const orari = ORARI_PER_GIORNO[giornoSettimana];
  if (!orari) return []; // chiuso

  const apertura = minutiDaOrario(orari[0]);
  const chiusura = minutiDaOrario(orari[1]);
  const isVenerdi = giornoSettimana === 5;

  const appRes = await query(`
    SELECT start_time, end_time FROM appuntamenti
    WHERE riunito=$1 AND data=$2 AND stato NOT IN ('cancellato')
    ORDER BY start_time
  `, [riunito, data]);

  // Buchi tra apertura/chiusura e gli appuntamenti esistenti
  const buchi = [];
  let cursore = apertura;
  for (const app of appRes.rows) {
    const inizioApp = minutiDaOrario(String(app.start_time).slice(0, 5));
    const fineApp = minutiDaOrario(String(app.end_time).slice(0, 5));
    if (inizioApp > cursore) buchi.push({ inizio: cursore, fine: Math.min(inizioApp, chiusura) });
    cursore = Math.max(cursore, fineApp);
  }
  if (cursore < chiusura) buchi.push({ inizio: cursore, fine: chiusura });

  const buchiValidi = buchi
    .map(b => ({ ...b, durata: b.fine - b.inizio }))
    .filter(b => b.durata >= 30);

  const risultato = [];
  for (const buco of buchiValidi) {
    const candidati = await candidatiPerDurata(buco.durata, isVenerdi);
    risultato.push({
      start_time: orarioDaMinuti(buco.inizio),
      end_time: orarioDaMinuti(buco.fine),
      durata_minuti: buco.durata,
      candidati,
    });
  }

  return risultato;
}

// Candidati in lista d'attesa compatibili con una durata disponibile (stessa regola usata
// dentro trovaPostiLiberi, estratta per essere riusabile su uno slot specifico non ancora
// liberato nel database — es. un appuntamento che potrebbe essere cancellato ma non lo è ancora).
async function candidatiPerDurata(durataDisponibile, isVenerdi) {
  let sql = `
    SELECT la.id, la.paziente_id, la.prestazione_id, la.note, la.data_richiesta,
      p.nome || ' ' || p.cognome AS paziente_nome,
      p.telefono AS paziente_tel,
      lp.descrizione AS prestazione_nome, lp.durata_minuti
    FROM lista_attesa la
    JOIN pazienti p ON p.id = la.paziente_id
    JOIN listino_prestazioni lp ON lp.id = la.prestazione_id
    WHERE la.stato='in_attesa'
      AND lp.durata_minuti >= 30
      AND lp.durata_minuti <= $1
  `;
  if (isVenerdi) sql += ` AND lp.descrizione ILIKE '%estrazion%'`;
  sql += ` ORDER BY la.data_richiesta ASC, la.created_at ASC LIMIT 5`;

  const r = await query(sql, [durataDisponibile]);
  return r.rows;
}

// Scorre i giorni a partire da dataDa (compreso) cercando il primo buco libero di qualsiasi
// riunito che basti per durataMinuti. Orizzonte massimo 30 giorni. Usata quando un paziente
// risponde NO o SPOSTA, per proporgli un nuovo appuntamento.
async function trovaPrimoPostoDisponibile(durataMinuti, dataDa) {
  const riunitiRes = await query('SELECT nome FROM riuniti ORDER BY id');
  const riunitiNomi = riunitiRes.rows.map((r) => r.nome);

  for (let giorni = 0; giorni < 30; giorni++) {
    const d = new Date(dataDa + 'T12:00:00');
    d.setDate(d.getDate() + giorni);
    const dataStr = d.toISOString().slice(0, 10);

    for (const riunito of riunitiNomi) {
      const slots = await trovaPostiLiberi(riunito, dataStr);
      const match = slots.find((s) => s.durata_minuti >= durataMinuti);
      if (match) {
        const fine = orarioDaMinuti(minutiDaOrario(match.start_time) + durataMinuti);
        return { riunito, data: dataStr, start_time: match.start_time, end_time: fine };
      }
    }
  }
  return null;
}

// DELETE /api/appuntamenti/:id
router.delete('/:id', requireRole('admin', 'assistente', 'riunito'), async (req, res) => {
  try {
    const appRes = await query('SELECT tipo FROM appuntamenti WHERE id=$1', [req.params.id]);
    const tipo = appRes.rows[0]?.tipo;
    await query('UPDATE appuntamenti SET stato=\'cancellato\', updated_at=NOW() WHERE id=$1', [req.params.id]);
    const suggeriti = await candidatiListaAttesa(tipo);
    res.json({ message: 'Appuntamento cancellato', tipo, suggeriti });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// ── ICS HELPERS ───────────────────────────────────────────────────────────────
function parseIcsText(text) {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  // Unfold continuation lines (iniziano con spazio/tab)
  const unfolded = [];
  for (const line of lines) {
    if ((line.startsWith(' ') || line.startsWith('\t')) && unfolded.length) {
      unfolded[unfolded.length - 1] += line.slice(1);
    } else {
      unfolded.push(line);
    }
  }
  const events = [];
  let cur = null;
  for (const line of unfolded) {
    if (line === 'BEGIN:VEVENT') { cur = {}; continue; }
    if (line === 'END:VEVENT' && cur) { events.push(cur); cur = null; continue; }
    if (!cur) continue;
    const col = line.indexOf(':');
    if (col < 0) continue;
    const rawKey = line.slice(0, col);
    const val    = line.slice(col + 1);
    const key    = rawKey.split(';')[0].toUpperCase();
    if (key === 'SUMMARY')     cur.summary     = val;
    else if (key === 'DTSTART')     cur.dtstart     = val;
    else if (key === 'DTEND')       cur.dtend       = val;
    else if (key === 'LOCATION')    cur.location    = val;
    else if (key === 'DESCRIPTION') cur.description = val.replace(/\\n/g,'\n').replace(/\\,/g,',').replace(/\\;/g,';');
    else if (key === 'UID')         cur.uid         = val;
  }
  return events;
}

function parseIcsDateTime(s) {
  if (!s) return null;
  const clean = s.replace(/Z$/, '');
  const m = clean.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/);
  if (!m) return null;
  return { date: `${m[1]}-${m[2]}-${m[3]}`, time: `${m[4]}:${m[5]}` };
}

// POST /api/appuntamenti/import-ics — importa eventi da file iCalendar
// Funzione di matching paziente riutilizzabile
async function matchPaziente(rawSummary) {
  const normSummary = (rawSummary || '').replace(/['''`]/g, '').replace(/[-]/g, ' ').replace(/[,;]/g, ' ').replace(/\s+/g, ' ').trim();
  const parts = normSummary.split(' ').filter(Boolean);
  if (!parts.length) return null;

  if (parts.length >= 2) {
    const splits = [];
    for (let i = 1; i < parts.length; i++) {
      const c = parts.slice(0, i).join(' ');
      const n = parts.slice(i).join(' ');
      splits.push([c, n], [n, c]);
    }
    // Livello 1: esatto (unaccent + case insensitive)
    for (const [c, n] of splits) {
      const r = await query(`SELECT id, nome, cognome FROM pazienti WHERE unaccent(LOWER(cognome))=unaccent(LOWER($1)) AND unaccent(LOWER(nome))=unaccent(LOWER($2)) LIMIT 1`, [c, n]);
      if (r.rows.length) return r.rows[0];
    }
    // Livello 2: ILIKE contains
    for (const [c, n] of splits) {
      const r = await query(`SELECT id, nome, cognome FROM pazienti WHERE unaccent(LOWER(cognome)) ILIKE unaccent(LOWER($1)) AND unaccent(LOWER(nome)) ILIKE unaccent(LOWER($2)) LIMIT 1`, [`%${c}%`, `%${n}%`]);
      if (r.rows.length) return r.rows[0];
    }
  }
  // Livello 3: trigram su nome completo
  const r = await query(
    `SELECT id, nome, cognome, GREATEST(similarity(unaccent(LOWER(cognome||' '||nome)),unaccent(LOWER($1))),similarity(unaccent(LOWER(nome||' '||cognome)),unaccent(LOWER($1)))) AS sim FROM pazienti WHERE similarity(unaccent(LOWER(cognome||' '||nome)),unaccent(LOWER($1)))>0.4 OR similarity(unaccent(LOWER(nome||' '||cognome)),unaccent(LOWER($1)))>0.4 ORDER BY sim DESC LIMIT 1`,
    [normSummary]);
  if (r.rows.length) return r.rows[0];

  // Livello 4: singola parola univoca
  if (parts.length === 1) {
    const r = await query(`SELECT id, nome, cognome FROM pazienti WHERE unaccent(LOWER(cognome))=unaccent(LOWER($1)) OR unaccent(LOWER(nome))=unaccent(LOWER($1)) LIMIT 2`, [parts[0]]);
    if (r.rows.length === 1) return r.rows[0];
  }
  return null;
}

// GET /api/appuntamenti/preview-ics — analizza ICS senza importare
router.post('/preview-ics', requireRole('admin'), async (req, res) => {
  try {
    const { ics } = req.body;
    if (!ics) return res.status(400).json({ error: 'Testo ICS mancante' });
    const events = parseIcsText(ics);
    const oggi = new Date().toISOString().slice(0, 10);
    const preview = [];
    let passati = 0;
    let trovati = 0;
    let non_trovati = 0;

    for (const ev of events) {
      const isSardent = (ev.uid || '').startsWith('sardent-app-');
      if (isSardent) continue;
      const start = parseIcsDateTime(ev.dtstart);
      if (!start || start.date < oggi) { passati++; continue; }

      const paziente = await matchPaziente(ev.summary);
      if (paziente) trovati++; else non_trovati++;

      if (preview.length < 30) {
        preview.push({
          summary: ev.summary || '(senza titolo)',
          data: start.date,
          ora: start.time,
          paziente_trovato: !!paziente,
          paziente_nome: paziente ? `${paziente.cognome} ${paziente.nome}` : null,
        });
      }
    }
    res.json({ totale: events.length, passati, futuri: trovati + non_trovati, trovati, non_trovati, preview });
  } catch (err) {
    console.error('[ICS Preview]', err);
    res.status(500).json({ error: 'Errore server' });
  }
});

router.post('/import-ics', requireRole('admin'), async (req, res) => {
  try {
    const { ics } = req.body;
    if (!ics) return res.status(400).json({ error: 'Testo ICS mancante' });

    const VALID_TIPI = ['igiene','produzione','estetica','acquisizione','urgenza'];

    // Riuniti validi presi dalla tabella
    const riunitiRes = await query('SELECT nome FROM riuniti ORDER BY id');
    const VALID_RIUNITI = riunitiRes.rows.map(r => r.nome);
    const DEFAULT_RIUNITO = VALID_RIUNITI[0] || 'Riunito 1';

    const events = parseIcsText(ics);
    const oggi = new Date().toISOString().slice(0, 10);
    let importati = 0;
    let passati = 0;
    const saltati = [];

    for (const ev of events) {
      // Salta eventi già esportati da questo sistema
      if ((ev.uid || '').startsWith('sardent-app-')) continue;

      // Date e orari
      const start = parseIcsDateTime(ev.dtstart);
      const end   = parseIcsDateTime(ev.dtend);
      if (!start) {
        saltati.push({ nome: ev.summary || '?', motivo: 'data non valida' });
        continue;
      }

      // Salta eventi passati
      if (start.date < oggi) { passati++; continue; }

      const rawSummary = (ev.summary || '').trim();
      const paziente = await matchPaziente(rawSummary);
      if (!paziente) {
        saltati.push({ nome: rawSummary || '?', motivo: 'paziente non trovato' });
        continue;
      }
      const pazienteId = paziente.id;

      // Riunito da LOCATION (case-insensitive)
      const locNorm = (ev.location || '').toLowerCase();
      const riunito = VALID_RIUNITI.find(r => r.toLowerCase() === locNorm) || DEFAULT_RIUNITO;

      // Tipo e note da DESCRIPTION (formato "tipo — nota")
      const descParts = (ev.description || '').split(' — ');
      const tipoCandidate = (descParts[0] || '').trim().toLowerCase();
      const tipo = VALID_TIPI.includes(tipoCandidate) ? tipoCandidate : 'produzione';
      const note = descParts.length > 1 ? descParts.slice(1).join(' — ').trim() : (ev.description ? ev.description.trim() : null);

      // Evita duplicati: salta se esiste già stesso paziente+data+orario
      const dup = await query(
        `SELECT id FROM appuntamenti WHERE paziente_id=$1 AND data=$2 AND start_time=$3 LIMIT 1`,
        [pazienteId, start.date, start.time]
      );
      if (dup.rows.length) {
        saltati.push({ nome: rawSummary, motivo: 'appuntamento già presente' });
        continue;
      }

      await query(
        `INSERT INTO appuntamenti (paziente_id, riunito, tipo, data, start_time, end_time, stato, note, medico_id)
         VALUES ($1,$2,$3,$4,$5,$6,'confermato',$7,$8)`,
        [pazienteId, riunito, tipo, start.date, start.time, end?.time || start.time, note || null, req.user.id]
      );
      importati++;
    }

    res.json({ importati, passati, saltati });
  } catch (err) {
    console.error('[ICS Import]', err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /api/appuntamenti/ics — esporta in formato iCalendar per Google Calendar
router.get('/ics', async (req, res) => {
  try {
    const { dal, al, riunito } = req.query;
    const params = [];
    let sql = `
      SELECT a.*, p.nome||' '||p.cognome AS paziente_nome
      FROM appuntamenti a
      JOIN pazienti p ON p.id = a.paziente_id
      WHERE a.stato NOT IN ('cancellato')
    `;
    if (dal) { params.push(dal); sql += ` AND a.data >= $${params.length}`; }
    if (al)  { params.push(al);  sql += ` AND a.data <= $${params.length}`; }
    if (riunito) { params.push(riunito); sql += ` AND a.riunito = $${params.length}`; }
    sql += ` ORDER BY a.data, a.start_time`;
    const result = await query(sql, params);

    const toIcsDate = (data, time) => {
      const d = data.toISOString ? data.toISOString().slice(0,10) : String(data).slice(0,10);
      const t = (time||'00:00:00').slice(0,5).replace(':','') + '00';
      return d.replace(/-/g,'') + 'T' + t;
    };
    const esc = (s) => (s||'').replace(/[,;\\]/g, m => '\\'+m).replace(/\n/g, '\\n');
    const now = new Date().toISOString().replace(/[-:]/g,'').slice(0,15) + 'Z';

    const eventi = result.rows.map(a => {
      const dtstart = toIcsDate(a.data, a.start_time);
      const dtend   = toIcsDate(a.data, a.end_time || a.start_time);
      const desc = [a.tipo, a.note].filter(Boolean).join(' — ');
      return [
        'BEGIN:VEVENT',
        `UID:sardent-app-${a.id}@gestionale`,
        `DTSTAMP:${now}`,
        `DTSTART;TZID=Europe/Rome:${dtstart}`,
        `DTEND;TZID=Europe/Rome:${dtend}`,
        `SUMMARY:${esc(a.paziente_nome)}`,
        desc ? `DESCRIPTION:${esc(desc)}` : null,
        a.riunito ? `LOCATION:${esc(a.riunito)}` : null,
        'END:VEVENT',
      ].filter(Boolean).join('\r\n');
    }).join('\r\n');

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Gestionale Sardent//IT',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:Sardent Agenda',
      'X-WR-TIMEZONE:Europe/Rome',
      eventi,
      'END:VCALENDAR',
    ].join('\r\n');

    const filename = `sardent-agenda${dal?'-'+dal:''}${al?'_'+al:''}.ics`;
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(ics);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /api/appuntamenti/report — show rate settimanale
router.get('/report', requireRole('admin','medico'), async (req, res) => {
  try {
    const { dal, al } = req.query;
    const result = await query(`
      SELECT
        COUNT(*) FILTER (WHERE stato='completato') AS completati,
        COUNT(*) FILTER (WHERE stato='no_show') AS no_show,
        COUNT(*) FILTER (WHERE stato IN ('confermato','completato','no_show')) AS totale,
        tipo,
        ROUND(COUNT(*) FILTER (WHERE stato='completato')::numeric /
          NULLIF(COUNT(*) FILTER (WHERE stato IN ('confermato','completato','no_show'))::numeric, 0) * 100, 1) AS show_rate
      FROM appuntamenti
      WHERE data BETWEEN $1 AND $2
      GROUP BY tipo
    `, [dal || new Date().toISOString().split('T')[0], al || new Date().toISOString().split('T')[0]]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
module.exports.trovaPostiLiberi = trovaPostiLiberi;
module.exports.trovaPrimoPostoDisponibile = trovaPrimoPostoDisponibile;
module.exports.candidatiListaAttesa = candidatiListaAttesa;
module.exports.candidatiPerDurata = candidatiPerDurata;
module.exports.matchPaziente = matchPaziente;
