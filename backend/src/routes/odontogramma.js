const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

const fmtDente = (n) => String(n).length === 2 ? `${String(n)[0]}.${String(n)[1]}` : String(n);

// ─── LAVORI (prima di /:pazienteId per evitare conflitti di routing) ──────────

// PUT /api/odontogramma/lavori/:id — aggiorna lavoro; se concluso → crea prestazione_eseguita
router.put('/lavori/:id', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const { stato, operatore_id, note, prezzo_concordato } = req.body;

    const existing = await query('SELECT * FROM odontogramma_lavori WHERE id=$1', [req.params.id]);
    if (!existing.rows.length) return res.status(404).json({ error: 'Lavoro non trovato' });
    const lavoro = existing.rows[0];

    let prestazione_eseguita_id = lavoro.prestazione_eseguita_id;
    let data_conclusione = lavoro.data_conclusione;

    // Automatismo: concluso → crea riga in prestazioni_eseguite
    if (stato === 'concluso' && lavoro.stato !== 'concluso') {
      const incasso = prezzo_concordato ?? lavoro.prezzo_concordato ?? 0;
      let costoMateriali = 0;
      if (lavoro.prestazione_id) {
        const lp = await query(
          'SELECT costo_materiali_default FROM listino_prestazioni WHERE id=$1',
          [lavoro.prestazione_id]
        );
        if (lp.rows.length) costoMateriali = lp.rows[0].costo_materiali_default;
      }
      const pe = await query(`
        INSERT INTO prestazioni_eseguite
          (operatore_id, prestazione_id, paziente_id, incasso, costo_materiali, data, registrata_da, note)
        VALUES ($1,$2,$3,$4,$5,CURRENT_DATE,$6,$7)
        RETURNING id
      `, [
        operatore_id || lavoro.operatore_id || null,
        lavoro.prestazione_id || null,
        lavoro.paziente_id,
        incasso,
        costoMateriali,
        req.user.id,
        note || lavoro.note || null,
      ]);
      prestazione_eseguita_id = pe.rows[0].id;
      data_conclusione = new Date().toISOString().split('T')[0];
    }

    const updated = await query(`
      UPDATE odontogramma_lavori SET
        stato                   = COALESCE($1, stato),
        operatore_id            = COALESCE($2, operatore_id),
        note                    = COALESCE($3, note),
        prezzo_concordato       = COALESCE($4, prezzo_concordato),
        prestazione_eseguita_id = COALESCE($5, prestazione_eseguita_id),
        data_conclusione        = COALESCE($6, data_conclusione),
        updated_at              = NOW()
      WHERE id = $7 RETURNING *
    `, [stato||null, operatore_id||null, note||null, prezzo_concordato||null,
        prestazione_eseguita_id||null, data_conclusione||null, req.params.id]);

    // Sync stato con piano di cura collegato
    if (stato && lavoro.piano_cura_id) {
      if (stato === 'concluso' && lavoro.stato !== 'concluso') {
        await query(
          `UPDATE piani_cura SET stato='eseguito', data_esecuzione=CURRENT_DATE, updated_at=NOW() WHERE id=$1`,
          [lavoro.piano_cura_id]
        );
      } else if (stato !== 'concluso' && lavoro.stato === 'concluso') {
        await query(
          `UPDATE piani_cura SET stato='da_fare', data_esecuzione=NULL, updated_at=NOW() WHERE id=$1`,
          [lavoro.piano_cura_id]
        );
      }
    }

    res.json(updated.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// DELETE /api/odontogramma/lavori/:id — elimina lavoro (non se concluso)
router.delete('/lavori/:id', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const existing = await query('SELECT stato, piano_cura_id FROM odontogramma_lavori WHERE id=$1', [req.params.id]);
    if (!existing.rows.length) return res.status(404).json({ error: 'Lavoro non trovato' });
    if (existing.rows[0].stato === 'concluso') {
      return res.status(400).json({ error: 'Non si può eliminare un lavoro concluso' });
    }
    await query('DELETE FROM odontogramma_lavori WHERE id=$1', [req.params.id]);

    // Rimuovi dal piano di cura (solo se non già eseguito)
    if (existing.rows[0].piano_cura_id) {
      await query(`DELETE FROM piani_cura WHERE id=$1 AND stato != 'eseguito'`, [existing.rows[0].piano_cura_id]);
    }

    res.json({ message: 'Lavoro eliminato' });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// ─── PER PAZIENTE ─────────────────────────────────────────────────────────────

// GET /api/odontogramma/:pazienteId — stato denti + lavori
router.get('/:pazienteId', async (req, res) => {
  try {
    const { pazienteId } = req.params;
    const [dentiRes, lavoriRes] = await Promise.all([
      query('SELECT * FROM odontogramma_denti WHERE paziente_id=$1', [pazienteId]),
      query(`
        SELECT ol.*,
          lp.descrizione       AS prestazione_nome,
          lp.richiede_superficie,
          lp.multi_dente,
          o.nome               AS operatore_nome,
          o.cognome            AS operatore_cognome
        FROM odontogramma_lavori ol
        LEFT JOIN listino_prestazioni lp ON lp.id = ol.prestazione_id
        LEFT JOIN operatori o ON o.id = ol.operatore_id
        WHERE ol.paziente_id = $1
        ORDER BY ol.created_at
      `, [pazienteId]),
    ]);
    res.json({ denti: dentiRes.rows, lavori: lavoriRes.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/odontogramma/:pazienteId/dente/:numero — aggiorna tipo dente
router.put('/:pazienteId/dente/:numero', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const { pazienteId, numero } = req.params;
    const { tipo, note } = req.body;

    // tipo='presente' → rimuovi record (assenza = sano)
    if (!tipo || tipo === 'presente') {
      await query(
        'DELETE FROM odontogramma_denti WHERE paziente_id=$1 AND numero_dente=$2',
        [pazienteId, numero]
      );
      return res.json({ numero_dente: numero, tipo: 'presente' });
    }

    const result = await query(`
      INSERT INTO odontogramma_denti (paziente_id, numero_dente, tipo, note, updated_at)
      VALUES ($1,$2,$3,$4,NOW())
      ON CONFLICT (paziente_id, numero_dente)
      DO UPDATE SET tipo=$3, note=$4, updated_at=NOW()
      RETURNING *
    `, [pazienteId, numero, tipo, note || null]);
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/odontogramma/:pazienteId/lavori — aggiunge un lavoro
router.post('/:pazienteId/lavori', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const { pazienteId } = req.params;
    const { prestazione_id, denti, superfici, prezzo_concordato, operatore_id, note, alt_descrizione, alt_importo } = req.body;

    if (!denti || !denti.length) return res.status(400).json({ error: 'Almeno un dente richiesto' });

    // Prendi prezzo e nome dal listino se non specificati
    let prezzo = prezzo_concordato ?? null;
    let prestNome = null;
    if (prestazione_id) {
      const lp = await query('SELECT descrizione, prezzo FROM listino_prestazioni WHERE id=$1', [prestazione_id]);
      if (lp.rows.length) {
        prestNome = lp.rows[0].descrizione;
        if (prezzo === null) prezzo = lp.rows[0].prezzo;
      }
    }

    const altDesc = alt_descrizione || null;
    const altImp  = alt_importo != null ? parseFloat(alt_importo) : null;

    const result = await query(`
      INSERT INTO odontogramma_lavori
        (paziente_id, prestazione_id, denti, superfici, prezzo_concordato, operatore_id, note, alt_descrizione, alt_importo)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      RETURNING *
    `, [pazienteId, prestazione_id || null, denti, superfici || [], prezzo, operatore_id || null, note || null, altDesc, altImp]);

    let row = { ...result.rows[0], prestazione_nome: prestNome };

    // Auto-sync al piano di cura (con alt)
    const descPiano = [prestNome || 'Prestazione', denti.map(fmtDente).join(', ')].join(' — ');
    const pc = await query(
      `INSERT INTO piani_cura (paziente_id, descrizione, prezzo, medico_id, alt_descrizione, alt_importo) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [pazienteId, descPiano, prezzo || 0, req.user.id, altDesc, altImp]
    );
    await query('UPDATE odontogramma_lavori SET piano_cura_id=$1 WHERE id=$2', [pc.rows[0].id, row.id]);
    row = { ...row, piano_cura_id: pc.rows[0].id };

    res.status(201).json(row);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
