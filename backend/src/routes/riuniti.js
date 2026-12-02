const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/riuniti — lista riuniti attivi (?tutti=1 mostra anche inattivi)
router.get('/', async (req, res) => {
  try {
    const { tutti } = req.query;
    let sql = 'SELECT * FROM riuniti';
    if (!tutti) sql += ' WHERE attivo = true';
    sql += ' ORDER BY nome';
    const result = await query(sql);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// PATCH /api/riuniti/:id/attivo — toggle attivo (solo admin)
router.patch('/:id/attivo', requireRole('admin'), async (req, res) => {
  try {
    const result = await query(
      'UPDATE riuniti SET attivo = NOT attivo WHERE id = $1 RETURNING *',
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Riunito non trovato' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// PATCH /api/riuniti/:id/colore — imposta colore tessera (solo admin)
router.patch('/:id/colore', requireRole('admin'), async (req, res) => {
  try {
    const { colore } = req.body;
    if (!colore || !/^#[0-9A-Fa-f]{6}$/.test(colore)) {
      return res.status(400).json({ error: 'Colore non valido (formato: #RRGGBB)' });
    }
    const result = await query(
      'UPDATE riuniti SET colore=$1 WHERE id=$2 RETURNING id, nome, colore',
      [colore, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Riunito non trovato' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
