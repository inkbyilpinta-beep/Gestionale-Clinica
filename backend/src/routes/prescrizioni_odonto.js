const express = require('express');
const { query, withTransaction } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// ─── GET /api/prescrizioni-odonto ─────────────────────────────────────────────
// Lista con filtri opzionali: ?stato=, ?paziente_id=, ?medico_id=
// Ordinata per data_consegna_prevista ASC (NULL in fondo), poi data DESC
router.get('/', async (req, res) => {
  try {
    const { stato, paziente_id, medico_id } = req.query;
    let sql = `
      SELECT
        po.*,
        p.nome  AS paziente_nome,
        p.cognome AS paziente_cognome,
        p.cf    AS paziente_cf,
        p.data_nascita AS paziente_data_nascita,
        o.nome  AS medico_nome,
        o.cognome AS medico_cognome,
        l.ragione_sociale AS laboratorio_nome
      FROM prescrizioni_odonto po
      JOIN pazienti  p ON p.id = po.paziente_id
      JOIN operatori o ON o.id = po.medico_id
      LEFT JOIN laboratori l ON l.id = po.laboratorio_id
      WHERE 1=1
    `;
    const params = [];
    if (stato)       { params.push(stato);       sql += ` AND po.stato = $${params.length}`; }
    if (paziente_id) { params.push(paziente_id); sql += ` AND po.paziente_id = $${params.length}`; }
    if (medico_id)   { params.push(medico_id);   sql += ` AND po.medico_id = $${params.length}`; }
    sql += ` ORDER BY po.data_consegna_prevista ASC NULLS LAST, po.data DESC`;
    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// ─── GET /api/prescrizioni-odonto/:id ─────────────────────────────────────────
// Singola prescrizione completa (join paziente + medico)
router.get('/:id', async (req, res) => {
  try {
    const result = await query(`
      SELECT
        po.*,
        p.nome  AS paziente_nome,  p.cognome AS paziente_cognome,
        p.cf    AS paziente_cf,    p.data_nascita AS paziente_data_nascita,
        p.bruxista AS paziente_bruxista,
        o.nome  AS medico_nome,    o.cognome AS medico_cognome,
        o.n_iscrizione_albo,       o.provincia_albo,
        o.cf_piva AS medico_cf_piva,
        l.ragione_sociale AS laboratorio_nome,
        l.indirizzo AS laboratorio_indirizzo,
        l.comune AS laboratorio_comune,
        l.cap AS laboratorio_cap,
        l.provincia AS laboratorio_provincia,
        l.telefono AS laboratorio_telefono,
        l.cf_piva AS laboratorio_cf_piva,
        l.reg_min_salute AS laboratorio_reg_min_salute,
        l.ri AS laboratorio_ri,
        l.rea AS laboratorio_rea
      FROM prescrizioni_odonto po
      JOIN pazienti  p ON p.id = po.paziente_id
      JOIN operatori o ON o.id = po.medico_id
      LEFT JOIN laboratori l ON l.id = po.laboratorio_id
      WHERE po.id = $1
    `, [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Prescrizione non trovata' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// ─── POST /api/prescrizioni-odonto ────────────────────────────────────────────
// Crea nuova prescrizione. Il numero_progressivo viene generato
// dentro la stessa transazione per evitare qualsiasi duplicato.
router.post('/', requireRole('admin', 'riunito'), async (req, res) => {
  try {
    const {
      medico_id, paziente_id, data, bruxista,
      altri_dispositivi_presenti, precauzioni_fabbricazione, descrizione,
      documenti_allegati, documenti_altro,
      registrazione_occlusale, registrazione_occlusale_altro,
      impronte_rilevate_in, impronte_rilevate_in_altro,
      data_ora_rilevazione, impronte_disinfettate_con,
      tipo_lega, tipo_lega_altro,
      tipo_lavoro, tipo_lavoro_altro,
      elementi_dentali, morfologia_viso,
      richiede_progetto_tecnico, richiede_preventivo,
      campionario, colore, caratterizzazioni,
      data_consegna_prevista, laboratorio_id,
    } = req.body;

    if (!medico_id || !paziente_id) {
      return res.status(400).json({ error: 'medico_id e paziente_id sono obbligatori' });
    }

    const result = await withTransaction(async (client) => {
      // Genera numero progressivo (FOR UPDATE serializza le chiamate concorrenti)
      const { rows: [{ next_progressivo_prescrizione: numero }] } = await client.query(
        'SELECT next_progressivo_prescrizione()'
      );

      const ins = await client.query(`
        INSERT INTO prescrizioni_odonto (
          numero_progressivo, data, medico_id, paziente_id, bruxista,
          altri_dispositivi_presenti, precauzioni_fabbricazione, descrizione,
          documenti_allegati, documenti_altro,
          registrazione_occlusale, registrazione_occlusale_altro,
          impronte_rilevate_in, impronte_rilevate_in_altro,
          data_ora_rilevazione, impronte_disinfettate_con,
          tipo_lega, tipo_lega_altro,
          tipo_lavoro, tipo_lavoro_altro,
          elementi_dentali, morfologia_viso,
          richiede_progetto_tecnico, richiede_preventivo,
          campionario, colore, caratterizzazioni,
          data_consegna_prevista, laboratorio_id
        ) VALUES (
          $1,$2,$3,$4,$5,
          $6,$7,$8,
          $9,$10,
          $11,$12,
          $13,$14,
          $15,$16,
          $17,$18,
          $19,$20,
          $21,$22,
          $23,$24,
          $25,$26,$27,
          $28,$29
        ) RETURNING *
      `, [
        numero,
        data || new Date().toISOString().slice(0, 10),
        medico_id, paziente_id, bruxista ?? false,
        altri_dispositivi_presenti || null,
        precauzioni_fabbricazione || null,
        descrizione || null,
        documenti_allegati || [],
        documenti_altro || null,
        registrazione_occlusale || null,
        registrazione_occlusale_altro || null,
        impronte_rilevate_in || null,
        impronte_rilevate_in_altro || null,
        data_ora_rilevazione || null,
        impronte_disinfettate_con || null,
        tipo_lega || null,
        tipo_lega_altro || null,
        tipo_lavoro || null,
        tipo_lavoro_altro || null,
        elementi_dentali || null,
        morfologia_viso || null,
        richiede_progetto_tecnico ?? false,
        richiede_preventivo ?? false,
        campionario || null,
        colore || null,
        caratterizzazioni || null,
        data_consegna_prevista || null,
        laboratorio_id || null,
      ]);
      return ins.rows[0];
    });

    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// ─── PUT /api/prescrizioni-odonto/:id ─────────────────────────────────────────
// Aggiorna tutti i campi editabili (non tocca numero_progressivo)
router.put('/:id', requireRole('admin', 'riunito'), async (req, res) => {
  try {
    const {
      medico_id, paziente_id, data, bruxista,
      altri_dispositivi_presenti, precauzioni_fabbricazione, descrizione,
      documenti_allegati, documenti_altro,
      registrazione_occlusale, registrazione_occlusale_altro,
      impronte_rilevate_in, impronte_rilevate_in_altro,
      data_ora_rilevazione, impronte_disinfettate_con,
      tipo_lega, tipo_lega_altro,
      tipo_lavoro, tipo_lavoro_altro,
      elementi_dentali, morfologia_viso,
      richiede_progetto_tecnico, richiede_preventivo,
      campionario, colore, caratterizzazioni,
      stato,
      prova1_data, prova1_tipo, prova2_data, prova2_tipo,
      prova3_data, prova3_tipo, prova4_data, prova4_tipo,
      data_consegna_prevista, data_consegna_effettiva, laboratorio_id,
    } = req.body;

    const result = await query(`
      UPDATE prescrizioni_odonto SET
        medico_id = COALESCE($1, medico_id),
        paziente_id = COALESCE($2, paziente_id),
        data = COALESCE($3, data),
        bruxista = COALESCE($4, bruxista),
        altri_dispositivi_presenti = $5,
        precauzioni_fabbricazione = $6,
        descrizione = $7,
        documenti_allegati = COALESCE($8, documenti_allegati),
        documenti_altro = $9,
        registrazione_occlusale = $10,
        registrazione_occlusale_altro = $11,
        impronte_rilevate_in = $12,
        impronte_rilevate_in_altro = $13,
        data_ora_rilevazione = $14,
        impronte_disinfettate_con = $15,
        tipo_lega = $16, tipo_lega_altro = $17,
        tipo_lavoro = $18, tipo_lavoro_altro = $19,
        elementi_dentali = $20,
        morfologia_viso = $21,
        richiede_progetto_tecnico = COALESCE($22, richiede_progetto_tecnico),
        richiede_preventivo = COALESCE($23, richiede_preventivo),
        campionario = $24, colore = $25, caratterizzazioni = $26,
        stato = COALESCE($27, stato),
        prova1_data = $28, prova1_tipo = $29,
        prova2_data = $30, prova2_tipo = $31,
        prova3_data = $32, prova3_tipo = $33,
        prova4_data = $34, prova4_tipo = $35,
        data_consegna_prevista = $36,
        data_consegna_effettiva = $37,
        laboratorio_id = $38,
        updated_at = NOW()
      WHERE id = $39
      RETURNING *
    `, [
      medico_id || null, paziente_id || null,
      data || null, bruxista ?? null,
      altri_dispositivi_presenti || null,
      precauzioni_fabbricazione || null,
      descrizione || null,
      documenti_allegati || null,
      documenti_altro || null,
      registrazione_occlusale || null,
      registrazione_occlusale_altro || null,
      impronte_rilevate_in || null,
      impronte_rilevate_in_altro || null,
      data_ora_rilevazione || null,
      impronte_disinfettate_con || null,
      tipo_lega || null, tipo_lega_altro || null,
      tipo_lavoro || null, tipo_lavoro_altro || null,
      elementi_dentali || null,
      morfologia_viso || null,
      richiede_progetto_tecnico ?? null,
      richiede_preventivo ?? null,
      campionario || null, colore || null, caratterizzazioni || null,
      stato || null,
      prova1_data || null, prova1_tipo || null,
      prova2_data || null, prova2_tipo || null,
      prova3_data || null, prova3_tipo || null,
      prova4_data || null, prova4_tipo || null,
      data_consegna_prevista || null,
      data_consegna_effettiva || null,
      laboratorio_id || null,
      req.params.id,
    ]);
    if (!result.rows.length) return res.status(404).json({ error: 'Prescrizione non trovata' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// ─── PATCH /api/prescrizioni-odonto/:id/stato ─────────────────────────────────
// Cambio stato rapido dalla vista coda laboratorio
router.patch('/:id/stato', requireRole('admin', 'riunito'), async (req, res) => {
  try {
    const { stato, data_consegna_effettiva } = req.body;
    if (!stato) return res.status(400).json({ error: 'stato richiesto' });
    const result = await query(`
      UPDATE prescrizioni_odonto
      SET stato = $1,
          data_consegna_effettiva = CASE WHEN $1 = 'consegnato' THEN COALESCE($2::DATE, CURRENT_DATE) ELSE data_consegna_effettiva END,
          updated_at = NOW()
      WHERE id = $3
      RETURNING id, numero_progressivo, stato, data_consegna_effettiva
    `, [stato, data_consegna_effettiva || null, req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Prescrizione non trovata' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// ─── DELETE /api/prescrizioni-odonto/:id ──────────────────────────────────────
router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM prescrizioni_odonto WHERE id=$1 RETURNING id, numero_progressivo',
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Prescrizione non trovata' });
    res.json({ ok: true, eliminata: result.rows[0].numero_progressivo });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
