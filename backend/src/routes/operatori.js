const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/operatori — lista operatori con scheda-paga
// ?tutti=1 mostra anche i disattivati (per admin)
// I dati di compenso sono visibili solo all'admin: ai riuniti l'elenco arriva senza.
const CAMPI_COMPENSO = ['tipo_compenso', 'importo_mezza_giornata', 'percentuale', 'base_calcolo'];
const filtraCompenso = (req, row) => {
  if (req.user?.ruolo === 'admin') return row;
  const r = { ...row };
  CAMPI_COMPENSO.forEach(k => delete r[k]);
  return r;
};

router.get('/', async (req, res) => {
  try {
    const { tutti } = req.query;
    let sql = `
      SELECT o.id, o.nome, o.cognome, o.ruolo, o.attivo, o.colore,
        oc.tipo_compenso, oc.importo_mezza_giornata,
        oc.percentuale, oc.base_calcolo
      FROM operatori o
      LEFT JOIN operatori_compensi oc ON oc.operatore_id = o.id
    `;
    if (!tutti) sql += ` WHERE o.attivo = true`;
    sql += ` ORDER BY o.cognome, o.nome`;
    const result = await query(sql);
    res.json(result.rows.map(r => filtraCompenso(req, r)));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /api/operatori/:id — singolo operatore + scheda-paga
router.get('/:id', async (req, res) => {
  try {
    const result = await query(`
      SELECT o.id, o.nome, o.cognome, o.ruolo, o.attivo, o.colore,
        oc.tipo_compenso, oc.importo_mezza_giornata,
        oc.percentuale, oc.base_calcolo
      FROM operatori o
      LEFT JOIN operatori_compensi oc ON oc.operatore_id = o.id
      WHERE o.id = $1
    `, [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Operatore non trovato' });
    res.json(filtraCompenso(req, result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/operatori — crea nuovo operatore (solo admin)
router.post('/', requireRole('admin'), async (req, res) => {
  try {
    const { nome, cognome, ruolo } = req.body;
    if (!nome || !cognome || !ruolo) {
      return res.status(400).json({ error: 'nome, cognome e ruolo sono obbligatori' });
    }
    const result = await query(`
      INSERT INTO operatori (nome, cognome, ruolo)
      VALUES ($1, $2, $3) RETURNING *
    `, [nome.trim(), cognome.trim(), ruolo]);
    await query('INSERT INTO log_attivita (utente_id,azione,tabella,record_id) VALUES ($1,$2,$3,$4)',
      [req.user.id, 'create_operatore', 'operatori', result.rows[0].id]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/operatori/:id — aggiorna dati anagrafici (solo admin)
router.put('/:id', requireRole('admin'), async (req, res) => {
  try {
    const { nome, cognome, ruolo, n_iscrizione_albo, provincia_albo, cf_piva } = req.body;
    const result = await query(`
      UPDATE operatori SET
        nome              = COALESCE($1, nome),
        cognome           = COALESCE($2, cognome),
        ruolo             = COALESCE($3, ruolo),
        n_iscrizione_albo = $4,
        provincia_albo    = $5,
        cf_piva           = $6
      WHERE id = $7 RETURNING *
    `, [
      nome || null, cognome || null, ruolo || null,
      n_iscrizione_albo || null, provincia_albo || null, cf_piva || null,
      req.params.id
    ]);
    if (!result.rows.length) return res.status(404).json({ error: 'Operatore non trovato' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// PATCH /api/operatori/:id/attivo — attiva/disattiva operatore (solo admin)
router.patch('/:id/attivo', requireRole('admin'), async (req, res) => {
  try {
    const result = await query(`
      UPDATE operatori SET attivo = NOT attivo WHERE id = $1 RETURNING *
    `, [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Operatore non trovato' });
    await query('INSERT INTO log_attivita (utente_id,azione,tabella,record_id) VALUES ($1,$2,$3,$4)',
      [req.user.id, 'toggle_attivo', 'operatori', req.params.id]);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/operatori/:id/compenso — imposta/aggiorna la scheda-paga (solo admin)
// Usa UPSERT: se la scheda non esiste la crea, se esiste la aggiorna.
router.put('/:id/compenso', requireRole('admin'), async (req, res) => {
  try {
    const { tipo_compenso, importo_mezza_giornata, percentuale, base_calcolo } = req.body;

    if (!['fisso', 'percentuale'].includes(tipo_compenso)) {
      return res.status(400).json({ error: 'tipo_compenso deve essere fisso o percentuale' });
    }
    if (tipo_compenso === 'fisso' && importo_mezza_giornata == null) {
      return res.status(400).json({ error: 'Importo mezza giornata richiesto per compenso fisso' });
    }
    if (tipo_compenso === 'percentuale' && (percentuale == null || !base_calcolo)) {
      return res.status(400).json({ error: 'Percentuale e base calcolo richiesti per compenso percentuale' });
    }

    const result = await query(`
      INSERT INTO operatori_compensi
        (operatore_id, tipo_compenso, importo_mezza_giornata, percentuale, base_calcolo)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (operatore_id) DO UPDATE SET
        tipo_compenso = EXCLUDED.tipo_compenso,
        importo_mezza_giornata = EXCLUDED.importo_mezza_giornata,
        percentuale = EXCLUDED.percentuale,
        base_calcolo = EXCLUDED.base_calcolo,
        updated_at = NOW()
      RETURNING *
    `, [
      req.params.id,
      tipo_compenso,
      tipo_compenso === 'fisso' ? importo_mezza_giornata : null,
      tipo_compenso === 'percentuale' ? percentuale : null,
      tipo_compenso === 'percentuale' ? base_calcolo : null,
    ]);

    await query('INSERT INTO log_attivita (utente_id,azione,tabella,record_id) VALUES ($1,$2,$3,$4)',
      [req.user.id, 'set_compenso', 'operatori_compensi', req.params.id]);

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// PATCH /api/operatori/:id/colore — imposta colore tessera (solo admin)
router.patch('/:id/colore', requireRole('admin'), async (req, res) => {
  try {
    const { colore } = req.body;
    if (!colore || !/^#[0-9A-Fa-f]{6}$/.test(colore)) {
      return res.status(400).json({ error: 'Colore non valido (formato: #RRGGBB)' });
    }
    const result = await query(
      'UPDATE operatori SET colore=$1 WHERE id=$2 RETURNING id, colore',
      [colore, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Operatore non trovato' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
