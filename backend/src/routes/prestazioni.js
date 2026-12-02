const express = require('express');
const { query } = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// ─────────────────────────────────────────────────────────────
// LISTINO
// ─────────────────────────────────────────────────────────────

// GET /api/prestazioni/listino — voci di listino attive (per il selettore)
router.get('/listino', async (req, res) => {
  try {
    const { tutti } = req.query;
    let sql = `SELECT * FROM listino_prestazioni`;
    if (!tutti) sql += ` WHERE attivo = true`;
    sql += ` ORDER BY categoria, descrizione`;
    const result = await query(sql);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// PATCH /api/prestazioni/listino/:id — toggle attivo/inattivo
router.patch('/listino/:id', requireRole('admin'), async (req, res) => {
  try {
    const result = await query(
      'UPDATE listino_prestazioni SET attivo = NOT attivo WHERE id=$1 RETURNING *',
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Voce non trovata' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/prestazioni/listino — aggiunge una voce (solo admin)
router.post('/listino', requireRole('admin'), async (req, res) => {
  try {
    const { codice, descrizione, prezzo, costo_materiali_default, categoria, durata_minuti,
            supplemento_descrizione, supplemento_importo } = req.body;
    if (!descrizione) return res.status(400).json({ error: 'Descrizione richiesta' });
    const suppImp = supplemento_importo !== '' && supplemento_importo != null ? parseFloat(supplemento_importo) : null;
    const result = await query(`
      INSERT INTO listino_prestazioni (codice, descrizione, prezzo, costo_materiali_default, categoria, durata_minuti,
                                       supplemento_descrizione, supplemento_importo)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [codice||null, descrizione, prezzo||0, costo_materiali_default||0, categoria||null, durata_minuti||30,
        suppImp != null ? (supplemento_descrizione || 'Supplemento') : null, suppImp]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('[Listino Import]', err.code, err.message);
    if (err.code === '23505') return res.status(400).json({ error: 'Codice listino già presente' });
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/prestazioni/listino/:id — aggiorna voce listino (solo admin)
router.put('/listino/:id', requireRole('admin'), async (req, res) => {
  try {
    const { descrizione, prezzo, costo_materiali_default, categoria, durata_minuti, multi_dente, richiede_superficie } = req.body;
    const b = req.body;
    // Codice e supplemento: aggiornati solo se il campo è presente nel body (vuoto = rimosso)
    const setCodice = 'codice' in b;
    const setSupp   = 'supplemento_importo' in b || 'supplemento_descrizione' in b;
    const suppImp   = b.supplemento_importo !== '' && b.supplemento_importo != null ? parseFloat(b.supplemento_importo) : null;
    const suppDesc  = suppImp != null ? ((b.supplemento_descrizione || '').trim() || 'Supplemento') : null;
    const result = await query(`
      UPDATE listino_prestazioni SET
        descrizione             = COALESCE($1, descrizione),
        prezzo                  = COALESCE($2, prezzo),
        costo_materiali_default = COALESCE($3, costo_materiali_default),
        categoria               = COALESCE($4, categoria),
        durata_minuti           = COALESCE($5, durata_minuti),
        multi_dente             = COALESCE($6, multi_dente),
        richiede_superficie     = COALESCE($7, richiede_superficie),
        codice                  = CASE WHEN $9  THEN $10 ELSE codice END,
        supplemento_descrizione = CASE WHEN $11 THEN $12 ELSE supplemento_descrizione END,
        supplemento_importo     = CASE WHEN $11 THEN $13::numeric ELSE supplemento_importo END
      WHERE id=$8 RETURNING *
    `, [descrizione||null, prezzo!=null?prezzo:null, costo_materiali_default!=null?costo_materiali_default:null,
        categoria||null, durata_minuti!=null?durata_minuti:null,
        multi_dente!=null?multi_dente:null, richiede_superficie!=null?richiede_superficie:null,
        req.params.id,
        setCodice, (b.codice || '').trim() || null,
        setSupp, suppDesc, suppImp]);
    if (!result.rows.length) return res.status(404).json({ error: 'Voce non trovata' });
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'Codice listino già presente' });
    console.error('[Listino PUT]', err.code, err.message);
    res.status(500).json({ error: 'Errore server' });
  }
});

// ─────────────────────────────────────────────────────────────
// PRESTAZIONI ESEGUITE
// ─────────────────────────────────────────────────────────────

// POST /api/prestazioni — registra un lavoro eseguito (admin o riunito)
router.post('/', requireRole('admin', 'riunito'), async (req, res) => {
  try {
    const { operatore_id, prestazione_id, paziente_id, incasso, costo_materiali, data, note } = req.body;
    if (!operatore_id) return res.status(400).json({ error: 'operatore_id richiesto' });

    let incassoFinale = incasso;
    let costoFinale = costo_materiali;
    if (prestazione_id && (incasso == null || costo_materiali == null)) {
      const voce = await query('SELECT prezzo, costo_materiali_default FROM listino_prestazioni WHERE id=$1', [prestazione_id]);
      if (voce.rows.length) {
        if (incasso == null) incassoFinale = voce.rows[0].prezzo;
        if (costo_materiali == null) costoFinale = voce.rows[0].costo_materiali_default;
      }
    }

    const result = await query(`
      INSERT INTO prestazioni_eseguite
        (operatore_id, prestazione_id, paziente_id, incasso, costo_materiali, data, registrata_da, note)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [
      operatore_id, prestazione_id||null, paziente_id||null,
      incassoFinale||0, costoFinale||0, data||new Date().toISOString().slice(0,10),
      req.user.id, note||null
    ]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// GET /api/prestazioni — elenco prestazioni, filtrabile per operatore e periodo
router.get('/', async (req, res) => {
  try {
    const { operatore_id, dal, al } = req.query;
    let sql = `
      SELECT pe.*, lp.descrizione AS prestazione_nome, lp.codice,
        o.nome AS operatore_nome, o.cognome AS operatore_cognome
      FROM prestazioni_eseguite pe
      LEFT JOIN listino_prestazioni lp ON lp.id = pe.prestazione_id
      JOIN operatori o ON o.id = pe.operatore_id
      WHERE 1=1
    `;
    const params = [];
    if (operatore_id) { params.push(operatore_id); sql += ` AND pe.operatore_id = $${params.length}`; }
    if (dal)          { params.push(dal);           sql += ` AND pe.data >= $${params.length}`; }
    if (al)           { params.push(al);            sql += ` AND pe.data <= $${params.length}`; }
    sql += ` ORDER BY pe.data DESC`;
    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// DELETE /api/prestazioni/:id — admin e riunito
router.delete('/:id', requireRole('admin', 'riunito'), async (req, res) => {
  try {
    const result = await query('DELETE FROM prestazioni_eseguite WHERE id=$1 RETURNING id', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Prestazione non trovata' });
    await query('INSERT INTO log_attivita (utente_id,azione,tabella,record_id) VALUES ($1,$2,$3,$4)',
      [req.user.id, 'delete_prestazione', 'prestazioni_eseguite', req.params.id]);
    res.json({ message: 'Prestazione eliminata' });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// ─────────────────────────────────────────────────────────────
// REPORT COMPENSI
// ─────────────────────────────────────────────────────────────

// GET /api/prestazioni/report/:operatore_id?dal=...&al=...
// Calcola il compenso dell'operatore nel periodo, secondo la sua regola.
router.get('/report/:operatore_id', requireRole('admin'), async (req, res) => {
  try {
    const { operatore_id } = req.params;
    const { dal, al } = req.query;

    // 1. Recupero la regola di compenso dell'operatore
    const compenso = await query(`
      SELECT o.nome, o.cognome, o.ruolo,
        oc.tipo_compenso, oc.importo_mezza_giornata, oc.percentuale, oc.base_calcolo
      FROM operatori o
      LEFT JOIN operatori_compensi oc ON oc.operatore_id = o.id
      WHERE o.id = $1
    `, [operatore_id]);
    if (!compenso.rows.length) return res.status(404).json({ error: 'Operatore non trovato' });
    const reg = compenso.rows[0];

    const periodo = [operatore_id];
    let filtroData = '';
    if (dal) { periodo.push(dal); filtroData += ` AND data >= $${periodo.length}`; }
    if (al)  { periodo.push(al);  filtroData += ` AND data <= $${periodo.length}`; }

    // 2. Conto le mezze giornate (presenze) nel periodo
    const presenze = await query(
      `SELECT COUNT(*)::int AS mezze_giornate FROM presenze WHERE operatore_id = $1 ${filtroData}`,
      periodo
    );
    const mezzeGiornate = presenze.rows[0].mezze_giornate;

    // 3. Sommo incassi e costi materiali delle prestazioni nel periodo
    const totali = await query(
      `SELECT
         COALESCE(SUM(incasso),0)::numeric AS incasso_totale,
         COALESCE(SUM(costo_materiali),0)::numeric AS materiali_totale,
         COUNT(*)::int AS n_prestazioni
       FROM prestazioni_eseguite WHERE operatore_id = $1 ${filtroData}`,
      periodo
    );
    const { incasso_totale, materiali_totale, n_prestazioni } = totali.rows[0];

    // 4. Calcolo il compenso secondo la regola dell'operatore
    let compensoCalcolato = 0;
    let dettaglio = '';
    if (reg.tipo_compenso === 'fisso') {
      compensoCalcolato = mezzeGiornate * Number(reg.importo_mezza_giornata || 0);
      dettaglio = `${mezzeGiornate} mezze giornate × €${reg.importo_mezza_giornata}`;
    } else if (reg.tipo_compenso === 'percentuale') {
      const base = reg.base_calcolo === 'netto'
        ? Number(incasso_totale) - Number(materiali_totale)
        : Number(incasso_totale);
      compensoCalcolato = base * (Number(reg.percentuale) / 100);
      dettaglio = `${reg.percentuale}% su €${base.toFixed(2)} (${reg.base_calcolo})`;
    } else {
      dettaglio = 'Nessuna regola di compenso impostata';
    }

    res.json({
      operatore: { id: Number(operatore_id), nome: reg.nome, cognome: reg.cognome, ruolo: reg.ruolo },
      tipo_compenso: reg.tipo_compenso,
      periodo: { dal: dal||null, al: al||null },
      mezze_giornate: mezzeGiornate,
      incasso_totale: Number(incasso_totale),
      materiali_totale: Number(materiali_totale),
      n_prestazioni,
      compenso: Number(compensoCalcolato.toFixed(2)),
      dettaglio,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
