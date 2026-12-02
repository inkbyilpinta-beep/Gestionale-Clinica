const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/prescrizioni-template — tutti i template attivi
router.get('/', async (req, res) => {
  try {
    const r = await query(
      'SELECT * FROM prescrizioni_template WHERE attivo=TRUE ORDER BY is_custom, categoria, titolo'
    );
    res.json(r.rows);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/prescrizioni-template — salva preferita custom (medico/riunito)
router.post('/', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const { categoria, titolo, testo } = req.body;
    if (!titolo || !testo) return res.status(400).json({ error: 'titolo e testo richiesti' });
    const r = await query(
      `INSERT INTO prescrizioni_template (categoria, titolo, testo, is_custom)
       VALUES ($1,$2,$3,TRUE) RETURNING *`,
      [categoria || 'personalizzata', titolo, testo]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// DELETE /api/prescrizioni-template/:id — solo custom o admin
router.delete('/:id', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const r = await query('SELECT is_custom FROM prescrizioni_template WHERE id=$1', [req.params.id]);
    if (!r.rows.length) return res.status(404).json({ error: 'Non trovato' });
    if (!r.rows[0].is_custom && req.user.ruolo !== 'admin') {
      return res.status(403).json({ error: 'Solo i template personalizzati possono essere eliminati dal riunito' });
    }
    await query('DELETE FROM prescrizioni_template WHERE id=$1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
