const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/comunicazioni?paziente_id=X
router.get('/', async (req, res) => {
  try {
    const { paziente_id } = req.query;
    if (!paziente_id) return res.status(400).json({ error: 'paziente_id richiesto' });
    const r = await query(
      'SELECT * FROM comunicazioni_esterne WHERE paziente_id=$1 ORDER BY data DESC, created_at DESC',
      [paziente_id]
    );
    res.json(r.rows);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/comunicazioni
router.post('/', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const { paziente_id, mittente, destinatario, specialita, oggetto, testo, data } = req.body;
    if (!paziente_id || !testo) return res.status(400).json({ error: 'Dati mancanti' });
    const r = await query(
      `INSERT INTO comunicazioni_esterne
         (paziente_id, mittente, destinatario, specialita, oggetto, testo, data, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,COALESCE($7::date,CURRENT_DATE),$8) RETURNING *`,
      [paziente_id, mittente||null, destinatario, specialita||null, oggetto||null,
       testo, data||null, req.user.id]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// DELETE /api/comunicazioni/:id
router.delete('/:id', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    await query('DELETE FROM comunicazioni_esterne WHERE id=$1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
