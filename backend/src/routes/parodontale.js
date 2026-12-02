const express = require('express');
const { query, withTransaction } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// ─── GET /api/parodontale?paziente_id=X ───────────────────────────────────────
// Lista cartelle del paziente (no eliminata), ordinate dalla più recente.
// Restituisce solo la testata + stats calcolate in SQL.
router.get('/', async (req, res) => {
  try {
    const { paziente_id } = req.query;
    if (!paziente_id) return res.status(400).json({ error: 'paziente_id obbligatorio' });

    const result = await query(`
      SELECT
        c.id, c.paziente_id, c.operatore_id, c.data_visita, c.note, c.created_at,
        o.nome  AS operatore_nome,
        o.cognome AS operatore_cognome,
        COUNT(r.id) FILTER (WHERE NOT r.assente)                                         AS n_denti,
        COUNT(r.id) FILTER (WHERE NOT r.assente AND r.sondaggio_v  >= 4
          OR NOT r.assente AND r.sondaggio_pl >= 4
          OR NOT r.assente AND r.sondaggio_m  >= 4
          OR NOT r.assente AND r.sondaggio_d  >= 4)                                      AS tasche4,
        COUNT(r.id) FILTER (WHERE NOT r.assente AND r.sondaggio_v  >= 6
          OR NOT r.assente AND r.sondaggio_pl >= 6
          OR NOT r.assente AND r.sondaggio_m  >= 6
          OR NOT r.assente AND r.sondaggio_d  >= 6)                                      AS tasche6,
        COUNT(r.id) FILTER (WHERE NOT r.assente AND r.mobilita >= 2)                     AS mob2
      FROM cartelle_parodontali c
      LEFT JOIN operatori o ON o.id = c.operatore_id
      LEFT JOIN rilevazioni_parodontali r ON r.cartella_id = c.id
      WHERE c.paziente_id = $1 AND c.eliminata = FALSE
      GROUP BY c.id, o.nome, o.cognome
      ORDER BY c.data_visita DESC, c.created_at DESC
    `, [paziente_id]);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// ─── GET /api/parodontale/:id ─────────────────────────────────────────────────
// Singola cartella completa con tutte le rilevazioni per dente.
router.get('/:id', async (req, res) => {
  try {
    const cart = await query(`
      SELECT c.*, o.nome AS operatore_nome, o.cognome AS operatore_cognome
      FROM cartelle_parodontali c
      LEFT JOIN operatori o ON o.id = c.operatore_id
      WHERE c.id = $1 AND c.eliminata = FALSE
    `, [req.params.id]);
    if (!cart.rows.length) return res.status(404).json({ error: 'Cartella non trovata' });

    const rils = await query(
      'SELECT * FROM rilevazioni_parodontali WHERE cartella_id = $1 ORDER BY dente',
      [req.params.id]
    );
    res.json({ ...cart.rows[0], rilevazioni: rils.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// ─── POST /api/parodontale ────────────────────────────────────────────────────
// Crea nuova cartella + inserisce tutte le rilevazioni in transazione.
router.post('/', requireRole('admin', 'riunito'), async (req, res) => {
  try {
    const { paziente_id, operatore_id, data_visita, note, rilevazioni } = req.body;
    if (!paziente_id) return res.status(400).json({ error: 'paziente_id obbligatorio' });

    const result = await withTransaction(async (client) => {
      const ins = await client.query(`
        INSERT INTO cartelle_parodontali (paziente_id, operatore_id, data_visita, note)
        VALUES ($1, $2, $3, $4) RETURNING id
      `, [paziente_id, operatore_id || null, data_visita || null, note || null]);
      const cartella_id = ins.rows[0].id;

      if (rilevazioni?.length) {
        for (const r of rilevazioni) {
          await client.query(`
            INSERT INTO rilevazioni_parodontali
              (cartella_id, dente, assente,
               sondaggio_v, sondaggio_pl, sondaggio_m, sondaggio_d,
               bop_v, bop_pl, bop_m, bop_d, mobilita)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
            ON CONFLICT (cartella_id, dente) DO UPDATE SET
              assente=EXCLUDED.assente,
              sondaggio_v=EXCLUDED.sondaggio_v, sondaggio_pl=EXCLUDED.sondaggio_pl,
              sondaggio_m=EXCLUDED.sondaggio_m, sondaggio_d=EXCLUDED.sondaggio_d,
              bop_v=EXCLUDED.bop_v, bop_pl=EXCLUDED.bop_pl,
              bop_m=EXCLUDED.bop_m, bop_d=EXCLUDED.bop_d,
              mobilita=EXCLUDED.mobilita
          `, [
            cartella_id, r.dente, r.assente ?? false,
            r.assente ? null : (r.sondaggio_v  ?? null),
            r.assente ? null : (r.sondaggio_pl ?? null),
            r.assente ? null : (r.sondaggio_m  ?? null),
            r.assente ? null : (r.sondaggio_d  ?? null),
            r.assente ? false : (r.bop_v  || false),
            r.assente ? false : (r.bop_pl || false),
            r.assente ? false : (r.bop_m  || false),
            r.assente ? false : (r.bop_d  || false),
            r.assente ? null : (r.mobilita ?? null),
          ]);
        }
      }
      return { id: cartella_id };
    });
    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// ─── PUT /api/parodontale/:id ─────────────────────────────────────────────────
// Aggiorna testata + sostituisce tutte le rilevazioni.
router.put('/:id', requireRole('admin', 'riunito'), async (req, res) => {
  try {
    const { operatore_id, data_visita, note, rilevazioni } = req.body;

    await withTransaction(async (client) => {
      await client.query(`
        UPDATE cartelle_parodontali
        SET operatore_id=$1, data_visita=$2, note=$3, updated_at=NOW()
        WHERE id=$4
      `, [operatore_id || null, data_visita || null, note || null, req.params.id]);

      // Sostituisco tutte le rilevazioni
      await client.query('DELETE FROM rilevazioni_parodontali WHERE cartella_id=$1', [req.params.id]);

      if (rilevazioni?.length) {
        for (const r of rilevazioni) {
          await client.query(`
            INSERT INTO rilevazioni_parodontali
              (cartella_id, dente, assente,
               sondaggio_v, sondaggio_pl, sondaggio_m, sondaggio_d,
               bop_v, bop_pl, bop_m, bop_d, mobilita)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
          `, [
            req.params.id, r.dente, r.assente ?? false,
            r.assente ? null : (r.sondaggio_v  ?? null),
            r.assente ? null : (r.sondaggio_pl ?? null),
            r.assente ? null : (r.sondaggio_m  ?? null),
            r.assente ? null : (r.sondaggio_d  ?? null),
            r.assente ? false : (r.bop_v  || false),
            r.assente ? false : (r.bop_pl || false),
            r.assente ? false : (r.bop_m  || false),
            r.assente ? false : (r.bop_d  || false),
            r.assente ? null : (r.mobilita ?? null),
          ]);
        }
      }
    });
    res.json({ id: parseInt(req.params.id) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// ─── DELETE /api/parodontale/:id ──────────────────────────────────────────────
// Soft delete: imposta eliminata=true, i dati restano nel DB.
router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    const result = await query(
      'UPDATE cartelle_parodontali SET eliminata=TRUE, updated_at=NOW() WHERE id=$1 RETURNING id',
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Cartella non trovata' });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
