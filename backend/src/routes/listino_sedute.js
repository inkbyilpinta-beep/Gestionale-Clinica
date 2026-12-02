const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/listino-sedute/nomi — nomi distinti già usati (per autocomplete)
router.get('/nomi', async (req, res) => {
  try {
    const result = await query(
      'SELECT nome, COUNT(*) AS n FROM listino_sedute GROUP BY nome ORDER BY n DESC, nome'
    );
    res.json(result.rows.map(r => r.nome));
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /api/listino-sedute/:prestazioneId
router.get('/:prestazioneId', async (req, res) => {
  try {
    const result = await query(
      'SELECT * FROM listino_sedute WHERE prestazione_id=$1 ORDER BY ordine, id',
      [req.params.prestazioneId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/listino-sedute
router.post('/', requireRole('admin'), async (req, res) => {
  try {
    const { prestazione_id, nome, ordine, durata_minuti } = req.body;
    if (!prestazione_id || !nome?.trim()) {
      return res.status(400).json({ error: 'prestazione_id e nome obbligatori' });
    }
    const result = await query(
      `INSERT INTO listino_sedute (prestazione_id, nome, ordine, durata_minuti)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [prestazione_id, nome.trim(), ordine ?? 0, durata_minuti || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// DELETE /api/listino-sedute/:id
router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM listino_sedute WHERE id=$1 RETURNING id',
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Seduta non trovata' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
