const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// Calcola la fascia (mattina/pomeriggio) usando SEMPRE l'ora di Roma,
// non quella del server (che è fisico a Helsinki).
function fasciaCorrente() {
  const oraRoma = new Date().toLocaleString('en-US', {
    timeZone: 'Europe/Rome',
    hour12: false,
    hour: '2-digit',
  });
  const ora = parseInt(oraRoma, 10);
  return ora < 14 ? 'mattina' : 'pomeriggio';
}

// Data di oggi in formato YYYY-MM-DD secondo il fuso di Roma.
function dataOggiRoma() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Rome' });
}

// POST /api/presenze/timbra — registra la presenza dell'operatore
// Chiamata quando l'operatore si seleziona dentro un riunito.
// La presenza È l'assegnazione: un gesto solo registra presenza + riunito.
router.post('/timbra', async (req, res) => {
  try {
    const { operatore_id, riunito_id } = req.body;
    if (!operatore_id) return res.status(400).json({ error: 'operatore_id richiesto' });

    const fascia = fasciaCorrente();
    const data = dataOggiRoma();

    // INSERT con anti-doppione: se la fascia di oggi esiste già, non fa nulla.
    const result = await query(`
      INSERT INTO presenze (operatore_id, data, fascia, riunito_id)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (operatore_id, data, fascia) DO NOTHING
      RETURNING *
    `, [operatore_id, data, fascia, riunito_id || null]);

    if (result.rows.length) {
      res.status(201).json({ registrata: true, fascia, data, presenza: result.rows[0] });
    } else {
      res.json({ registrata: false, fascia, data, messaggio: 'Presenza già registrata per questa fascia' });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /api/presenze — elenco presenze, filtrabile per operatore e periodo
router.get('/', async (req, res) => {
  try {
    const { operatore_id, dal, al } = req.query;
    let sql = `
      SELECT p.*, o.nome, o.cognome
      FROM presenze p
      JOIN operatori o ON o.id = p.operatore_id
      WHERE 1=1
    `;
    const params = [];
    if (operatore_id) {
      params.push(operatore_id);
      sql += ` AND p.operatore_id = $${params.length}`;
    }
    if (dal) {
      params.push(dal);
      sql += ` AND p.data >= $${params.length}`;
    }
    if (al) {
      params.push(al);
      sql += ` AND p.data <= $${params.length}`;
    }
    sql += ` ORDER BY p.data DESC, p.fascia`;
    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /api/giornaliere?anno=YYYY&mese=M — foglio presenze mensile per consulente del lavoro
router.get('/giornaliere', async (req, res) => {
  try {
    const { anno, mese } = req.query;
    if (!anno || !mese) return res.status(400).json({ error: 'anno e mese richiesti' });

    const ops = await query(
      "SELECT id, nome, cognome, ruolo FROM operatori WHERE attivo = true AND ruolo = 'assistente' ORDER BY cognome, nome"
    );

    // Conta fasce per ogni operatore/giorno → 4h a fascia
    const pres = await query(`
      SELECT operatore_id,
        TO_CHAR(data, 'YYYY-MM-DD') AS data,
        COUNT(*) * 4 AS ore_ord
      FROM presenze
      WHERE EXTRACT(YEAR FROM data) = $1
        AND EXTRACT(MONTH FROM data) = $2
      GROUP BY operatore_id, data
      ORDER BY operatore_id, data
    `, [anno, mese]);

    const mappe = {};
    for (const row of pres.rows) {
      if (!mappe[row.operatore_id]) mappe[row.operatore_id] = {};
      mappe[row.operatore_id][row.data] = Number(row.ore_ord);
    }

    const result = ops.rows.map(op => ({
      id: op.id,
      nome: op.nome,
      cognome: op.cognome,
      ruolo: op.ruolo,
      giorni: mappe[op.id] || {},
    }));

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// DELETE /api/presenze/:id — correzione manuale (solo admin)
router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    await query('DELETE FROM presenze WHERE id = $1', [req.params.id]);
    await query('INSERT INTO log_attivita (utente_id,azione,tabella,record_id) VALUES ($1,$2,$3,$4)',
      [req.user.id, 'delete_presenza', 'presenze', req.params.id]);
    res.json({ message: 'Presenza eliminata' });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
