const express = require('express');
const { query } = require('../db');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/consensi-template — libreria dei moduli attivi, per popolare "Emetti nuovo"
router.get('/', async (req, res) => {
  try {
    const r = await query(
      'SELECT * FROM consensi_template WHERE attivo=TRUE ORDER BY ordine'
    );
    res.json(r.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /api/consensi-template/:id — singolo template con testo completo (anteprima/stampa)
router.get('/:id', async (req, res) => {
  try {
    const r = await query('SELECT * FROM consensi_template WHERE id=$1', [req.params.id]);
    if (!r.rows.length) return res.status(404).json({ error: 'Non trovato' });
    res.json(r.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
