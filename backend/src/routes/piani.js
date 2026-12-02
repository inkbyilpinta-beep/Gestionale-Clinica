const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/piani — sommario pazienti con piano
router.get('/', async (req, res) => {
  try {
    const result = await query(`
      SELECT p.id AS paziente_id, p.nome AS paziente_nome, p.cognome AS paziente_cognome,
        COUNT(pc.id)::int AS n_lavori,
        COUNT(pc.id) FILTER (WHERE pc.stato='da_fare')::int AS n_da_fare,
        COUNT(pc.id) FILTER (WHERE pc.stato='eseguito')::int AS n_eseguiti,
        COALESCE(SUM(pc.prezzo) FILTER (WHERE pc.stato='da_fare'), 0)::numeric AS residuo
      FROM pazienti p
      JOIN piani_cura pc ON pc.paziente_id = p.id
      GROUP BY p.id
      HAVING COUNT(pc.id) > 0
      ORDER BY p.cognome, p.nome
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /api/piani/:pazienteId — piano di cura del paziente (con prestazione linkata)
router.get('/:pazienteId', async (req, res) => {
  try {
    const result = await query(`
      SELECT pc.*,
             u.nome||' '||u.cognome AS medico_nome_full,
             lp.descrizione AS prestazione_nome
      FROM piani_cura pc
      LEFT JOIN utenti u ON u.id = pc.medico_id
      LEFT JOIN listino_prestazioni lp ON lp.id = pc.prestazione_id
      WHERE pc.paziente_id=$1
      ORDER BY pc.stato, pc.created_at
    `, [req.params.pazienteId]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/piani — aggiungi lavoro (con prestazione_id opzionale)
router.post('/', requireRole('admin','medico','riunito'), async (req, res) => {
  try {
    const { paziente_id, descrizione, prezzo, medico_nome, prestazione_id, alt_descrizione, alt_importo } = req.body;
    if (!paziente_id || !descrizione) return res.status(400).json({ error: 'Dati mancanti' });
    const result = await query(`
      INSERT INTO piani_cura (paziente_id, descrizione, prezzo, medico_id, medico_nome, prestazione_id, alt_descrizione, alt_importo)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [paziente_id, descrizione, parseFloat(prezzo)||0, req.user.id, medico_nome||null, prestazione_id||null,
        alt_descrizione||null, alt_importo!=null?parseFloat(alt_importo):null]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/piani/:id — aggiorna stato / descrizione / prezzo / prestazione_id
router.put('/:id', requireRole('admin','medico','riunito'), async (req, res) => {
  try {
    const { stato, descrizione, prezzo, prestazione_id, alt_descrizione, alt_importo } = req.body;
    const data_esecuzione = stato === 'eseguito' ? new Date().toISOString().split('T')[0] : null;
    const result = await query(`
      UPDATE piani_cura SET
        stato            = COALESCE($1, stato),
        descrizione      = COALESCE($2, descrizione),
        prezzo           = COALESCE($3, prezzo),
        prestazione_id   = COALESCE($4, prestazione_id),
        data_esecuzione  = $5,
        alt_descrizione  = COALESCE($6, alt_descrizione),
        alt_importo      = COALESCE($7, alt_importo),
        updated_at       = NOW()
      WHERE id=$8 RETURNING *
    `, [stato||null, descrizione||null, prezzo?parseFloat(prezzo):null, prestazione_id||null, data_esecuzione,
        alt_descrizione||null, alt_importo!=null?parseFloat(alt_importo):null, req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Lavoro non trovato' });
    if (stato === 'eseguito') {
      await query('UPDATE pazienti SET ultima_visita=CURRENT_DATE, updated_at=NOW() WHERE id=(SELECT paziente_id FROM piani_cura WHERE id=$1)', [req.params.id]);
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// DELETE /api/piani/:id
router.delete('/:id', requireRole('admin','medico','riunito'), async (req, res) => {
  try {
    await query('DELETE FROM piani_cura WHERE id=$1', [req.params.id]);
    res.json({ message: 'Lavoro rimosso' });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// ─── NOTE DI SEDUTA ────────────────────────────────────────────────────────────

// GET /api/piani/:pazienteId/note
router.get('/:pazienteId/note', async (req, res) => {
  try {
    const r = await query(
      'SELECT * FROM piano_note WHERE paziente_id=$1 ORDER BY data DESC, created_at DESC',
      [req.params.pazienteId]
    );
    res.json(r.rows);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/piani/:pazienteId/note
router.post('/:pazienteId/note', requireRole('admin','medico','riunito'), async (req, res) => {
  try {
    const { testo, data, autore } = req.body;
    if (!testo?.trim()) return res.status(400).json({ error: 'Testo richiesto' });
    const autoreFinale = autore?.trim() ||
      (req.user.nome ? `${req.user.nome} ${req.user.cognome||''}`.trim() : null);
    const r = await query(
      'INSERT INTO piano_note (paziente_id, testo, data, autore) VALUES ($1,$2,$3,$4) RETURNING *',
      [req.params.pazienteId, testo.trim(),
       data || new Date().toISOString().slice(0,10),
       autoreFinale]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// DELETE /api/piani/note/:noteId
router.delete('/note/:noteId', requireRole('admin','medico','riunito'), async (req, res) => {
  try {
    await query('DELETE FROM piano_note WHERE id=$1', [req.params.noteId]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
