const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/settings — tutte le impostazioni
router.get('/', async (req, res) => {
  try {
    const r = await query('SELECT chiave, valore FROM impostazioni');
    const obj = {};
    r.rows.forEach(row => { obj[row.chiave] = row.valore; });
    res.json(obj);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/settings — aggiorna testo (nome_studio, indirizzo, telefono, piva)
router.put('/', requireRole('admin'), async (req, res) => {
  try {
    const campi = ['nome_studio', 'indirizzo', 'telefono', 'piva', 'direttore_sanitario'];
    for (const k of campi) {
      if (req.body[k] !== undefined) {
        await query(`
          INSERT INTO impostazioni (chiave, valore) VALUES ($1,$2)
          ON CONFLICT (chiave) DO UPDATE SET valore=$2
        `, [k, req.body[k] || '']);
      }
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/settings/logo — salva logo base64
router.put('/logo', requireRole('admin'), async (req, res) => {
  try {
    const { logo_base64 } = req.body;
    if (logo_base64 === undefined) return res.status(400).json({ error: 'logo_base64 richiesto' });
    await query(`
      INSERT INTO impostazioni (chiave, valore) VALUES ('logo_base64',$1)
      ON CONFLICT (chiave) DO UPDATE SET valore=$1
    `, [logo_base64 || '']);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/settings/timbro — salva timbro base64
router.put('/timbro', requireRole('admin'), async (req, res) => {
  try {
    const { timbro_base64 } = req.body;
    await query(`
      INSERT INTO impostazioni (chiave, valore) VALUES ('timbro_base64',$1)
      ON CONFLICT (chiave) DO UPDATE SET valore=$1
    `, [timbro_base64 || '']);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/settings/firma — salva firma base64
router.put('/firma', requireRole('admin'), async (req, res) => {
  try {
    const { firma_base64 } = req.body;
    await query(`
      INSERT INTO impostazioni (chiave, valore) VALUES ('firma_base64',$1)
      ON CONFLICT (chiave) DO UPDATE SET valore=$1
    `, [firma_base64 || '']);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
