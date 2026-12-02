const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/laboratori
router.get('/', async (req, res) => {
  try {
    const { tutti } = req.query;
    const sql = tutti
      ? 'SELECT * FROM laboratori ORDER BY ragione_sociale'
      : 'SELECT * FROM laboratori WHERE attivo = TRUE ORDER BY ragione_sociale';
    const r = await query(sql);
    res.json(r.rows);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /api/laboratori/:id
router.get('/:id', async (req, res) => {
  try {
    const r = await query('SELECT * FROM laboratori WHERE id=$1', [req.params.id]);
    if (!r.rows.length) return res.status(404).json({ error: 'Laboratorio non trovato' });
    res.json(r.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/laboratori
router.post('/', requireRole('admin'), async (req, res) => {
  try {
    const { ragione_sociale, indirizzo, comune, cap, provincia, telefono, cf_piva, reg_min_salute, ri, rea, note } = req.body;
    if (!ragione_sociale?.trim()) return res.status(400).json({ error: 'Ragione sociale obbligatoria' });
    const r = await query(`
      INSERT INTO laboratori (ragione_sociale, indirizzo, comune, cap, provincia, telefono, cf_piva, reg_min_salute, ri, rea, note)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *
    `, [ragione_sociale.trim(), indirizzo||null, comune||null, cap||null, provincia||null,
        telefono||null, cf_piva||null, reg_min_salute||null, ri||null, rea||null, note||null]);
    res.status(201).json(r.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/laboratori/:id
router.put('/:id', requireRole('admin'), async (req, res) => {
  try {
    const { ragione_sociale, indirizzo, comune, cap, provincia, telefono, cf_piva, reg_min_salute, ri, rea, note, attivo } = req.body;
    if (!ragione_sociale?.trim()) return res.status(400).json({ error: 'Ragione sociale obbligatoria' });
    const r = await query(`
      UPDATE laboratori SET
        ragione_sociale=$1, indirizzo=$2, comune=$3, cap=$4, provincia=$5,
        telefono=$6, cf_piva=$7, reg_min_salute=$8, ri=$9, rea=$10, note=$11,
        attivo=$12, updated_at=NOW()
      WHERE id=$13 RETURNING *
    `, [ragione_sociale.trim(), indirizzo||null, comune||null, cap||null, provincia||null,
        telefono||null, cf_piva||null, reg_min_salute||null, ri||null, rea||null, note||null,
        attivo !== false, req.params.id]);
    if (!r.rows.length) return res.status(404).json({ error: 'Laboratorio non trovato' });
    res.json(r.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// DELETE /api/laboratori/:id — disattiva (soft delete)
router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    const r = await query(
      'UPDATE laboratori SET attivo=FALSE, updated_at=NOW() WHERE id=$1 RETURNING id',
      [req.params.id]
    );
    if (!r.rows.length) return res.status(404).json({ error: 'Laboratorio non trovato' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
