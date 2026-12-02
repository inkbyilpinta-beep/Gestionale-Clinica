const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/piani-step/:pianoCuraId — tutti gli step di un lavoro, ordinati
router.get('/:pianoCuraId', async (req, res) => {
  try {
    const result = await query(
      `SELECT ps.*, lp.descrizione AS prestazione_nome, lp.durata_minuti
       FROM piani_step ps
       LEFT JOIN listino_prestazioni lp ON lp.id = ps.prestazione_id
       WHERE ps.piano_cura_id=$1 ORDER BY ps.ordine, ps.created_at`,
      [req.params.pianoCuraId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/piani-step — crea nuovo step
router.post('/', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const { piano_cura_id, nome, ordine, note, prestazione_id } = req.body;
    if (!piano_cura_id) return res.status(400).json({ error: 'piano_cura_id obbligatorio' });

    // Se non c'è nome ma c'è prestazione_id, prendi il nome dal listino
    let nomeFinale = nome?.trim() || null;
    if (!nomeFinale && prestazione_id) {
      const lp = await query('SELECT descrizione FROM listino_prestazioni WHERE id=$1', [prestazione_id]);
      nomeFinale = lp.rows[0]?.descrizione || null;
    }
    if (!nomeFinale) return res.status(400).json({ error: 'nome o prestazione_id obbligatorio' });

    const result = await query(
      `INSERT INTO piani_step (piano_cura_id, nome, ordine, note, prestazione_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *, (SELECT descrizione FROM listino_prestazioni WHERE id=$5) AS prestazione_nome,
                    (SELECT durata_minuti FROM listino_prestazioni WHERE id=$5) AS durata_minuti`,
      [piano_cura_id, nomeFinale, ordine ?? 0, note || null, prestazione_id || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/piani-step/:id — aggiorna nome, ordine, stato, note, data_esecuzione
router.put('/:id', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const { nome, ordine, stato, note, data_esecuzione, prestazione_id } = req.body;
    // Quando si conclude uno step, imposta data_esecuzione = oggi se non passata esplicitamente
    const dataEs = stato === 'concluso'
      ? (data_esecuzione || new Date().toISOString().split('T')[0])
      : (data_esecuzione ?? null);

    const result = await query(
      `UPDATE piani_step SET
        nome              = COALESCE($1, nome),
        ordine            = COALESCE($2, ordine),
        stato             = COALESCE($3, stato),
        note              = COALESCE($4, note),
        data_esecuzione   = $5,
        prestazione_id    = COALESCE($6, prestazione_id),
        updated_at        = NOW()
       WHERE id=$7
       RETURNING *, (SELECT descrizione FROM listino_prestazioni WHERE id=prestazione_id) AS prestazione_nome,
                    (SELECT durata_minuti FROM listino_prestazioni WHERE id=prestazione_id) AS durata_minuti`,
      [nome?.trim() || null, ordine ?? null, stato || null, note ?? null, dataEs, prestazione_id || null, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Step non trovato' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// PATCH /api/piani-step/:id/stato — aggiorna solo lo stato (uso rapido da UI)
router.patch('/:id/stato', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const { stato } = req.body;
    const validi = ['da_eseguire', 'in_corso', 'concluso', 'sospeso'];
    if (!validi.includes(stato)) return res.status(400).json({ error: 'Stato non valido' });
    const dataEs = stato === 'concluso' ? new Date().toISOString().split('T')[0] : null;
    const result = await query(
      `UPDATE piani_step SET stato=$1, data_esecuzione=COALESCE($2, data_esecuzione), updated_at=NOW()
       WHERE id=$3 RETURNING *`,
      [stato, dataEs, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Step non trovato' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// DELETE /api/piani-step/:id
router.delete('/:id', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const result = await query('DELETE FROM piani_step WHERE id=$1 RETURNING id', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Step non trovato' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
