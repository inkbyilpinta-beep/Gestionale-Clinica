const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/ricette?paziente_id=X
router.get('/', async (req, res) => {
  try {
    const { paziente_id } = req.query;
    if (!paziente_id) return res.status(400).json({ error: 'paziente_id richiesto' });
    const r = await query(
      'SELECT * FROM prescrizioni WHERE paziente_id=$1 ORDER BY data DESC, created_at DESC',
      [paziente_id]
    );
    res.json(r.rows);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/ricette
router.post('/', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const { paziente_id, medico_nome, testo, data } = req.body;
    if (!paziente_id || !testo) return res.status(400).json({ error: 'paziente_id e testo richiesti' });
    const r = await query(
      `INSERT INTO prescrizioni (paziente_id, medico_nome, testo, data, created_by)
       VALUES ($1,$2,$3,COALESCE($4::date,CURRENT_DATE),$5) RETURNING *`,
      [paziente_id, medico_nome||null, testo, data||null, req.user.id]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// DELETE /api/ricette/:id
router.delete('/:id', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    await query('DELETE FROM prescrizioni WHERE id=$1', [req.params.id]);
    res.json({ message: 'Prescrizione eliminata' });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
