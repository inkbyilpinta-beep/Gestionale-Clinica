const express = require('express');
const multer  = require('multer');
const { parse } = require('csv-parse/sync');
const { query, withTransaction } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const router = express.Router();
router.use(auth);

// ── Telefono: valido se ha da 9 a 15 cifre (spazi, +, trattini ammessi) ──
const cifreTel = (t) => String(t || '').replace(/\D/g, '');
const telefonoValido = (t) => { const n = cifreTel(t).length; return n >= 9 && n <= 15; };
const MSG_TEL = 'Numero di telefono obbligatorio (almeno 9 cifre)';

// ── Ricerca: testo normalizzato (minuscolo, senza accenti/apostrofi/simboli, spazi singoli) ──
const normRicerca = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
// Stessa normalizzazione lato SQL (unaccent + solo lettere/numeri; apostrofi tolti: D'Angelo → dangelo)
const SQL_NORM = (expr) => `regexp_replace(regexp_replace(unaccent(lower(${expr})), '[''’]', '', 'g'), '[^a-z0-9]+', ' ', 'g')`;

// GET /api/pazienti — lista con score, abbonamento, recall
router.get('/', async (req, res) => {
  try {
    const { search, recall, score_min } = req.query;
    let sql = `
      SELECT p.*,
        COALESCE(json_agg(DISTINCT pp.*) FILTER (WHERE pp.id IS NOT NULL), '[]') AS pacchetti_attivi,
        COUNT(DISTINCT pc.id) FILTER (WHERE pc.stato='da_fare') AS lavori_da_fare,
        COUNT(DISTINCT pr.id) FILTER (WHERE pr.stato='in_attesa') AS preventivi_aperti,
        EXTRACT(EPOCH FROM (NOW() - p.ultima_visita::timestamp)) / 2592000 AS mesi_da_visita
      FROM pazienti p
      LEFT JOIN pazienti_pacchetti pp ON pp.paziente_id = p.id AND pp.stato='attivo'
      LEFT JOIN piani_cura pc ON pc.paziente_id = p.id
      LEFT JOIN preventivi pr ON pr.paziente_id = p.id
      WHERE p.id IS NOT NULL
    `;
    const params = [];
    // Ricerca per parole: ogni parola deve comparire in nome, cognome, CF o telefono,
    // in qualsiasi ordine ("mario rossi" = "rossi mario" = "ross mar"), ignorando accenti e apostrofi.
    const grezzo = String(search || '');
    // Solo numeri (anche con spazi, +, trattini, punti) → un'unica parola-telefono: "348 646 3702" → "3486463702"
    const soloNumeri = /^[\d\s+\-.()/]+$/.test(grezzo.trim()) && grezzo.replace(/\D/g, '').length >= 4;
    const parole = soloNumeri ? [grezzo.replace(/\D/g, '')]
      : normRicerca(grezzo.replace(/['’]/g, '')).split(' ').filter(Boolean).slice(0, 6);
    for (const w of parole) {
      params.push(`%${w}%`);
      const iTxt = params.length;
      let cond = `${SQL_NORM(`COALESCE(p.nome,'') || ' ' || COALESCE(p.cognome,'') || ' ' || COALESCE(p.cf,'')`)} LIKE $${iTxt}`;
      // Parola con 4+ cifre → cerca anche nel telefono (ignora spazi e prefisso 39)
      let d = w.replace(/\D/g, '');
      if (d.length >= 4 && d.length === w.length) {
        if (d.length > 10 && d.startsWith('0039')) d = d.slice(4);
        else if (d.length > 10 && d.startsWith('39')) d = d.slice(2);
        params.push(`%${d}%`);
        cond += ` OR regexp_replace(COALESCE(p.telefono,''),'[^0-9]','','g') LIKE $${params.length}`;
      }
      sql += ` AND (${cond})`;
    }
    if (score_min) {
      params.push(parseInt(score_min));
      sql += ` AND p.score >= $${params.length}`;
    }
    if (parole.length) {
      // Pertinenza: prima chi ha il cognome che INIZIA con una parola cercata, poi il nome, poi il resto
      params.push(parole);
      const iP = params.length;
      sql += ` GROUP BY p.id ORDER BY
        CASE WHEN EXISTS (SELECT 1 FROM unnest($${iP}::text[]) w WHERE ${SQL_NORM('btrim(p.cognome)')} LIKE w || '%') THEN 0
             WHEN EXISTS (SELECT 1 FROM unnest($${iP}::text[]) w WHERE ${SQL_NORM('btrim(p.nome)')} LIKE w || '%') THEN 1
             ELSE 2 END,
        btrim(p.cognome), btrim(p.nome)`;
    } else {
      sql += ` GROUP BY p.id ORDER BY btrim(p.cognome), btrim(p.nome)`;
    }
    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /api/pazienti/:id — scheda completa
router.get('/:id', async (req, res) => {
  try {
    const paz = await query('SELECT * FROM pazienti WHERE id=$1', [req.params.id]);
    if (!paz.rows.length) return res.status(404).json({ error: 'Paziente non trovato' });

    const pacchetti = await query(`
      SELECT pp.*, pk.nome as pacchetto_nome, pk.colore, pk.prezzo as pacchetto_prezzo
      FROM pazienti_pacchetti pp
      JOIN pacchetti pk ON pk.id = pp.pacchetto_id
      WHERE pp.paziente_id=$1 ORDER BY pp.data_vendita DESC
    `, [req.params.id]);

    res.json({ ...paz.rows[0], pacchetti_attivi: pacchetti.rows });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/pazienti — nuovo paziente
router.post('/', requireRole('admin','medico','assistente','riunito'), async (req, res) => {
  try {
    const { nome, cognome, cf, data_nascita, telefono, email, note } = req.body;
    if (!nome || !cognome) return res.status(400).json({ error: 'Nome e cognome richiesti' });
    if (!telefonoValido(telefono)) return res.status(400).json({ error: MSG_TEL });

    const result = await query(`
      INSERT INTO pazienti (nome, cognome, cf, data_nascita, telefono, email, note)
      VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *
    `, [nome, cognome, cf||null, data_nascita||null, telefono||null, email||null, note||null]);

    await query('INSERT INTO log_attivita (utente_id,azione,tabella,record_id) VALUES ($1,$2,$3,$4)',
      [req.user.id, 'create_paziente', 'pazienti', result.rows[0].id]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'Codice fiscale già presente' });
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/pazienti/:id — aggiorna paziente
router.put('/:id', requireRole('admin','medico','riunito'), async (req, res) => {
  try {
    const { nome, cognome, cf, data_nascita, telefono, email, note, ultima_visita } = req.body;
    // Telefono: se scritto deve essere valido; se il paziente ne aveva uno valido non si può togliere.
    // Chi non l'ha mai avuto può comunque salvare gli altri campi (581 pazienti storici senza numero).
    if (cifreTel(telefono).length && !telefonoValido(telefono)) return res.status(400).json({ error: MSG_TEL });
    if (!cifreTel(telefono).length) {
      const prima = await query('SELECT telefono FROM pazienti WHERE id=$1', [req.params.id]);
      if (prima.rows.length && telefonoValido(prima.rows[0].telefono)) {
        return res.status(400).json({ error: 'Il numero di telefono non si può cancellare: correggilo invece di toglierlo' });
      }
    }
    const result = await query(`
      UPDATE pazienti SET
        nome=$1, cognome=$2, cf=$3, data_nascita=$4, telefono=$5,
        email=$6, note=$7, ultima_visita=$8, updated_at=NOW()
      WHERE id=$9 RETURNING *
    `, [nome, cognome, cf||null, data_nascita||null, telefono||null, email||null, note||null, ultima_visita||null, req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Paziente non trovato' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// PATCH /api/pazienti/:id/dati-identificativi — aggiorna solo CF, data di nascita,
// luogo di nascita, residenza: usata dal modulo di emissione consensi per completare
// l'anagrafica senza toccare gli altri campi (nome, telefono, note, ecc.)
router.patch('/:id/dati-identificativi', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const { cf, data_nascita, luogo_nascita, residenza } = req.body;
    const result = await query(`
      UPDATE pazienti SET
        cf = COALESCE(NULLIF($1, ''), cf),
        data_nascita = COALESCE($2, data_nascita),
        luogo_nascita = COALESCE(NULLIF($3, ''), luogo_nascita),
        residenza = COALESCE(NULLIF($4, ''), residenza),
        updated_at = NOW()
      WHERE id=$5 RETURNING *
    `, [cf || null, data_nascita || null, luogo_nascita || null, residenza || null, req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Paziente non trovato' });
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Codice fiscale già associato a un altro paziente' });
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /api/pazienti/:id/anamnesi
router.get('/:id/anamnesi', async (req, res) => {
  try {
    const r = await query('SELECT * FROM anamnesi WHERE paziente_id=$1', [req.params.id]);
    res.json(r.rows[0] || { paziente_id: parseInt(req.params.id) });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/pazienti/:id/anamnesi — upsert
router.put('/:id/anamnesi', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const { farmaci, allergie, patologie, pressione, fumo, alcol, diabete, cardiopatie, anticoagulanti, gravidanza, note } = req.body;
    const r = await query(`
      INSERT INTO anamnesi
        (paziente_id, farmaci, allergie, patologie, pressione, fumo, alcol, diabete, cardiopatie, anticoagulanti, gravidanza, note, updated_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW())
      ON CONFLICT (paziente_id) DO UPDATE SET
        farmaci=$2, allergie=$3, patologie=$4, pressione=$5,
        fumo=$6, alcol=$7, diabete=$8, cardiopatie=$9,
        anticoagulanti=$10, gravidanza=$11, note=$12, updated_at=NOW()
      RETURNING *
    `, [
      req.params.id,
      farmaci||null, allergie||null, patologie||null, pressione||null,
      !!fumo, !!alcol, !!diabete, !!cardiopatie, !!anticoagulanti,
      gravidanza === null || gravidanza === undefined ? null : !!gravidanza,
      note||null,
    ]);
    res.json(r.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/pazienti/import — import CSV da Genya (solo admin)
router.post('/import', requireRole('admin'), upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Nessun file ricevuto' });

    const text = req.file.buffer.toString('utf-8').replace(/^﻿/, ''); // strip BOM

    // Prova separatori ; e , (Genya usa ; in italiano)
    const sep = text.includes(';') ? ';' : ',';
    const rows = parse(text, { columns: true, skip_empty_lines: true, delimiter: sep, trim: true, relax_column_count: true });

    // Mappa nomi colonne Genya → nostro schema (case-insensitive, varianti multiple)
    const col = (row, ...keys) => {
      for (const k of keys) {
        const found = Object.keys(row).find(h => h.toLowerCase().replace(/[\s_]/g,'') === k.toLowerCase().replace(/[\s_]/g,''));
        if (found && row[found]?.trim()) return row[found].trim();
      }
      return null;
    };

    let importati = 0, aggiornati = 0, saltati = 0, errori = [], senza_telefono = [];

    for (const row of rows) {
      const nome    = col(row, 'nome', 'firstname', 'name');
      const cognome = col(row, 'cognome', 'lastname', 'surname', 'cognomenome');
      const cf      = col(row, 'codicefiscale', 'cf', 'codfisc', 'fiscalcode', 'codice_fiscale');
      const tel     = col(row, 'telefono', 'cellulare', 'mobile', 'tel', 'phone', 'cell');
      const email   = col(row, 'email', 'mail', 'emailaddress');
      const dn_raw  = col(row, 'datanascita', 'datadinascita', 'birthdate', 'dob', 'nascita');

      if (!nome && !cognome) { saltati++; continue; }

      // Normalizza data nascita (Genya esporta gg/mm/aaaa)
      let data_nascita = null;
      if (dn_raw) {
        const m = dn_raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
        if (m) {
          const anno = m[3].length === 2 ? '19' + m[3] : m[3];
          data_nascita = `${anno}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
        } else if (/^\d{4}-\d{2}-\d{2}$/.test(dn_raw)) {
          data_nascita = dn_raw;
        }
      }

      try {
        if (cf) {
          // Upsert per CF
          const existing = await query('SELECT id FROM pazienti WHERE cf=$1', [cf.toUpperCase()]);
          if (existing.rows.length) {
            await query(`UPDATE pazienti SET nome=COALESCE($1,nome), cognome=COALESCE($2,cognome),
              telefono=COALESCE($3,telefono), email=COALESCE($4,email),
              data_nascita=COALESCE($5,data_nascita), updated_at=NOW() WHERE cf=$6`,
              [nome, cognome, tel, email, data_nascita, cf.toUpperCase()]);
            aggiornati++;
          } else {
            if (!telefonoValido(tel)) { senza_telefono.push(`${cognome||''} ${nome||''}`.trim()); continue; }
            await query(`INSERT INTO pazienti (nome,cognome,cf,telefono,email,data_nascita)
              VALUES ($1,$2,$3,$4,$5,$6)`,
              [nome||'', cognome||'', cf.toUpperCase(), tel, email, data_nascita]);
            importati++;
          }
        } else {
          // Senza CF: inserisci solo se non esiste già nome+cognome
          const dup = await query(`SELECT id FROM pazienti WHERE LOWER(nome)=LOWER($1) AND LOWER(cognome)=LOWER($2)`, [nome||'', cognome||'']);
          if (dup.rows.length) { saltati++; continue; }
          if (!telefonoValido(tel)) { senza_telefono.push(`${cognome||''} ${nome||''}`.trim()); continue; }
          await query(`INSERT INTO pazienti (nome,cognome,telefono,email,data_nascita) VALUES ($1,$2,$3,$4,$5)`,
            [nome||'', cognome||'', tel, email, data_nascita]);
          importati++;
        }
      } catch (e) {
        errori.push(`${cognome} ${nome}: ${e.message}`);
      }
    }

    res.json({ importati, aggiornati, saltati, errori: errori.slice(0, 10), totale_righe: rows.length,
               senza_telefono: senza_telefono.length, senza_telefono_nomi: senza_telefono.slice(0, 50) });
  } catch (err) {
    console.error('[Import Genya]', err);
    res.status(500).json({ error: 'Errore parsing file: ' + err.message });
  }
});

// PATCH /api/pazienti/:id/parodontosico — toggle flag paziente parodontale
router.patch('/:id/parodontosico', requireRole('admin', 'riunito'), async (req, res) => {
  try {
    const result = await query(
      'UPDATE pazienti SET parodontosico = NOT parodontosico WHERE id=$1 RETURNING id, parodontosico',
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Paziente non trovato' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// DELETE /api/pazienti/:id — solo admin (GDPR diritto all'oblio)
router.delete('/:id', requireRole('admin', 'riunito'), async (req, res) => {
  try {
    await query('DELETE FROM pazienti WHERE id=$1', [req.params.id]);
    await query('INSERT INTO log_attivita (utente_id,azione,tabella,record_id) VALUES ($1,$2,$3,$4)',
      [req.user.id, 'delete_paziente_gdpr', 'pazienti', req.params.id]);
    res.json({ message: 'Paziente eliminato (GDPR)' });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
