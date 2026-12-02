const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/lista-attesa?tipo=igiene&stato=in_attesa
router.get('/', async (req, res) => {
  try {
    const { tipo, stato } = req.query;
    let sql = `
      SELECT la.*,
        p.nome || ' ' || p.cognome AS paziente_nome,
        p.telefono AS paziente_tel,
        lp.descrizione AS prestazione_nome,
        a.data  AS appuntamento_data,
        a.start_time AS appuntamento_ora
      FROM lista_attesa la
      JOIN pazienti p ON p.id = la.paziente_id
      LEFT JOIN listino_prestazioni lp ON lp.id = la.prestazione_id
      LEFT JOIN appuntamenti a ON a.id = la.appuntamento_id
      WHERE 1=1
    `;
    const params = [];
    if (tipo)  { params.push(tipo);  sql += ` AND la.tipo=$${params.length}`; }
    if (stato) { params.push(stato); sql += ` AND la.stato=$${params.length}`; }
    else sql += ` AND la.stato='in_attesa'`;
    sql += ` ORDER BY la.data_richiesta ASC, la.created_at ASC`;
    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/lista-attesa
router.post('/', requireRole('admin', 'assistente', 'riunito'), async (req, res) => {
  try {
    const { paziente_id, tipo, prestazione_id, appuntamento_id, note } = req.body;
    if (!paziente_id || !tipo) return res.status(400).json({ error: 'paziente_id e tipo obbligatori' });

    // Evita doppioni attivi per stesso paziente+tipo
    const dup = await query(
      `SELECT id FROM lista_attesa WHERE paziente_id=$1 AND tipo=$2 AND stato='in_attesa' LIMIT 1`,
      [paziente_id, tipo]
    );
    if (dup.rows.length) return res.status(409).json({ error: 'Paziente già in lista d\'attesa per questo tipo' });

    const result = await query(`
      INSERT INTO lista_attesa (paziente_id, tipo, prestazione_id, appuntamento_id, note)
      VALUES ($1,$2,$3,$4,$5) RETURNING *
    `, [paziente_id, tipo, prestazione_id || null, appuntamento_id || null, note || null]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/lista-attesa/:id — aggiorna stato o note
router.put('/:id', requireRole('admin', 'assistente', 'riunito'), async (req, res) => {
  try {
    const { stato, note } = req.body;
    const result = await query(`
      UPDATE lista_attesa
      SET stato = COALESCE($1, stato),
          note  = CASE WHEN $2::text IS NOT NULL THEN $2 ELSE note END
      WHERE id=$3 RETURNING *
    `, [stato || null, note !== undefined ? note : null, req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Voce non trovata' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// DELETE /api/lista-attesa/:id — soft delete (stato = rimosso)
router.delete('/:id', requireRole('admin', 'assistente', 'riunito'), async (req, res) => {
  try {
    await query(`UPDATE lista_attesa SET stato='rimosso' WHERE id=$1`, [req.params.id]);
    res.json({ message: 'Rimosso dalla lista d\'attesa' });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
