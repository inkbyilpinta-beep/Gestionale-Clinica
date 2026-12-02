const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/consensi-emessi — elenco, filtri opzionali ?paziente_id= ?stato= ?template_id=
// Stesso endpoint usato sia dal tab "Consulta" nella tendina generale (nessun filtro)
// sia dalla sezione consensi dentro la scheda paziente (con paziente_id).
router.get('/', async (req, res) => {
  try {
    const { paziente_id, stato, template_id } = req.query;
    let sql = `
      SELECT
        ce.*,
        p.nome AS paziente_nome, p.cognome AS paziente_cognome,
        ct.codice AS template_codice, ct.categoria AS template_categoria,
        o.nome AS medico_nome, o.cognome AS medico_cognome
      FROM consensi_emessi ce
      JOIN pazienti p ON p.id = ce.paziente_id
      JOIN consensi_template ct ON ct.id = ce.template_id
      LEFT JOIN operatori o ON o.id = ce.medico_id
      WHERE 1=1
    `;
    const params = [];
    if (paziente_id) { params.push(paziente_id); sql += ` AND ce.paziente_id = $${params.length}`; }
    if (stato)        { params.push(stato);        sql += ` AND ce.stato = $${params.length}`; }
    if (template_id)  { params.push(template_id);  sql += ` AND ce.template_id = $${params.length}`; }
    sql += ` ORDER BY ce.data_emissione DESC, ce.id DESC`;
    const r = await query(sql, params);
    res.json(r.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /api/consensi-emessi/:id — singolo, con testo del template (per ristampare)
router.get('/:id', async (req, res) => {
  try {
    const r = await query(`
      SELECT
        ce.*,
        p.nome AS paziente_nome, p.cognome AS paziente_cognome,
        p.cf AS paziente_cf, p.data_nascita AS paziente_data_nascita,
        p.telefono AS paziente_telefono, p.email AS paziente_email,
        ct.codice AS template_codice, ct.categoria AS template_categoria, ct.testo AS template_testo,
        o.nome AS medico_nome, o.cognome AS medico_cognome
      FROM consensi_emessi ce
      JOIN pazienti p ON p.id = ce.paziente_id
      JOIN consensi_template ct ON ct.id = ce.template_id
      LEFT JOIN operatori o ON o.id = ce.medico_id
      WHERE ce.id = $1
    `, [req.params.id]);
    if (!r.rows.length) return res.status(404).json({ error: 'Non trovato' });
    res.json(r.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/consensi-emessi — nuova emissione (stampa da consegnare/far firmare al paziente)
router.post('/', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const { paziente_id, template_id, medico_id, note, luogo_nascita, residenza } = req.body;
    if (!paziente_id || !template_id) {
      return res.status(400).json({ error: 'paziente_id e template_id richiesti' });
    }
    const tpl = await query(
      'SELECT titolo, versione FROM consensi_template WHERE id=$1 AND attivo=TRUE',
      [template_id]
    );
    if (!tpl.rows.length) return res.status(404).json({ error: 'Template non trovato o non attivo' });

    // Titolo e versione del template copiati qui al momento dell'emissione:
    // se in futuro il template viene aggiornato, questa riga resta la prova
    // esatta di cosa il paziente ha letto e firmato quel giorno.
    const r = await query(
      `INSERT INTO consensi_emessi (paziente_id, template_id, template_titolo, template_versione, medico_id, note, luogo_nascita, residenza)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [paziente_id, template_id, tpl.rows[0].titolo, tpl.rows[0].versione, medico_id || null, note || null, luogo_nascita || null, residenza || null]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// PATCH /api/consensi-emessi/:id — segna come firmato (dopo la firma cartacea) o revocato
router.patch('/:id', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const { stato, note } = req.body;
    if (!['emesso', 'firmato', 'revocato'].includes(stato)) {
      return res.status(400).json({ error: 'Stato non valido' });
    }
    const data_firma = stato === 'firmato' ? new Date() : null;
    const r = await query(
      `UPDATE consensi_emessi
       SET stato=$1, data_firma=COALESCE($2, data_firma), note=COALESCE($3, note), updated_at=NOW()
       WHERE id=$4 RETURNING *`,
      [stato, data_firma, note === undefined ? null : note, req.params.id]
    );
    if (!r.rows.length) return res.status(404).json({ error: 'Non trovato' });
    res.json(r.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
