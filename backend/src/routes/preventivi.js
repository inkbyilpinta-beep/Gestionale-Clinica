const express = require('express');
const { query, withTransaction } = require('../db');
const { auth, requireRole } = require('../middleware/auth');
const { notifyAdmin } = require('../services/notify');

const router = express.Router();
router.use(auth);

// GET /api/preventivi — lista con filtri
router.get('/', async (req, res) => {
  try {
    const { paziente_id, stato, urgenti } = req.query;
    let sql = `
      SELECT pr.*,
        p.nome||' '||p.cognome AS paziente_nome,
        p.cf AS paziente_cf,
        p.telefono AS paziente_telefono,
        json_agg(pv.* ORDER BY pv.ordine) FILTER (WHERE pv.id IS NOT NULL) AS voci,
        EXTRACT(DAY FROM NOW()-pr.created_at) AS giorni_in_attesa
      FROM preventivi pr
      JOIN pazienti p ON p.id = pr.paziente_id
      LEFT JOIN preventivi_voci pv ON pv.preventivo_id = pr.id
      WHERE 1=1
    `;
    const params = [];
    if (paziente_id) { params.push(paziente_id); sql += ` AND pr.paziente_id=$${params.length}`; }
    if (stato) { params.push(stato); sql += ` AND pr.stato=$${params.length}`; }
    if (urgenti === 'true') sql += ` AND pr.stato='in_attesa' AND pr.created_at < NOW()-INTERVAL '7 days'`;
    sql += ` GROUP BY pr.id, p.nome, p.cognome, p.cf, p.telefono ORDER BY pr.created_at DESC`;
    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/preventivi — nuovo preventivo manuale (supporta multi-opzione)
router.post('/', requireRole('admin','medico','riunito'), async (req, res) => {
  try {
    const { paziente_id, voci, note, opzioni } = req.body;
    if (!paziente_id || !voci?.length) return res.status(400).json({ error: 'Dati mancanti' });
    // totale = somma di tutte le voci comuni + opzione A (la prima, per default)
    const opzioniArr = Array.isArray(opzioni) && opzioni.length ? opzioni : ['A'];
    const primaOp = opzioniArr[0];
    const totale = voci
      .filter(v => !v.opzione || v.opzione === primaOp)
      .reduce((s, v) => s + (parseFloat(v.importo) || 0), 0);

    const result = await withTransaction(async (client) => {
      const pr = await client.query(
        'INSERT INTO preventivi (paziente_id, totale, note, creato_da, opzioni) VALUES ($1,$2,$3,$4,$5) RETURNING *',
        [paziente_id, totale, note||null, req.user.id, opzioniArr]
      );
      for (let i = 0; i < voci.length; i++) {
        await client.query(
          'INSERT INTO preventivi_voci (preventivo_id, descrizione, importo, ordine, opzione, alt_descrizione, alt_importo) VALUES ($1,$2,$3,$4,$5,$6,$7)',
          [pr.rows[0].id, voci[i].descrizione, parseFloat(voci[i].importo)||0, i, voci[i].opzione||null,
           voci[i].alt_descrizione||null, voci[i].alt_importo!=null ? parseFloat(voci[i].alt_importo) : null]
        );
      }
      return pr.rows[0];
    });
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/preventivi/da-piano/:pazienteId — L1: genera da piano
router.post('/da-piano/:pazienteId', requireRole('admin','medico','riunito'), async (req, res) => {
  try {
    const vociPiano = await query(
      `SELECT descrizione, prezzo, alt_descrizione, alt_importo FROM piani_cura WHERE paziente_id=$1 AND stato='da_fare' ORDER BY id`,
      [req.params.pazienteId]
    );
    if (!vociPiano.rows.length) return res.status(400).json({ error: 'Nessun lavoro da fare nel piano' });

    const totale = vociPiano.rows.reduce((s, v) => s + parseFloat(v.prezzo), 0);
    const result = await withTransaction(async (client) => {
      const pr = await client.query(
        'INSERT INTO preventivi (paziente_id, totale, creato_da, note) VALUES ($1,$2,$3,$4) RETURNING *',
        [req.params.pazienteId, totale, req.user.id, 'Generato automaticamente dal piano di cura']
      );
      for (let i = 0; i < vociPiano.rows.length; i++) {
        const v = vociPiano.rows[i];
        await client.query(
          'INSERT INTO preventivi_voci (preventivo_id, descrizione, importo, ordine, alt_descrizione, alt_importo) VALUES ($1,$2,$3,$4,$5,$6)',
          [pr.rows[0].id, v.descrizione, v.prezzo, i, v.alt_descrizione||null, v.alt_importo!=null?parseFloat(v.alt_importo):null]
        );
      }
      return pr.rows[0];
    });
    res.status(201).json({ ...result, voci: vociPiano.rows, generato_da_piano: true });
  } catch (err) {
    res.status(500).json({ error: 'Errore server' });
  }
});

// POST /api/preventivi/da-odontogramma/:pazienteId — genera preventivo strutturato dall'odontogramma
router.post('/da-odontogramma/:pazienteId', requireRole('admin', 'medico', 'riunito'), async (req, res) => {
  try {
    const { pazienteId } = req.params;

    // Prendo i lavori da eseguire o in corso con i dati del listino
    const lavoriRes = await query(`
      SELECT ol.*,
        lp.descrizione AS prestazione_nome,
        lp.richiede_superficie
      FROM odontogramma_lavori ol
      LEFT JOIN listino_prestazioni lp ON lp.id = ol.prestazione_id
      WHERE ol.paziente_id = $1
        AND ol.stato IN ('da_eseguire', 'in_corso')
      ORDER BY ol.created_at
    `, [pazienteId]);


    if (!lavoriRes.rows.length) {
      return res.status(400).json({ error: 'Nessun lavoro da eseguire nell\'odontogramma' });
    }

    // Converte numero FDI in notazione con punto (es. "14" → "1.4")
    const fmtDente = (n) => n.length === 2 ? `${n[0]}.${n[1]}` : n;

    // Costruisce la descrizione della riga preventivo
    const buildDesc = (lavoro) => {
      const base = lavoro.prestazione_nome || 'Prestazione';
      const denti = (lavoro.denti || []).map(fmtDente).join(', ');
      const superfici = (lavoro.superfici || []);
      if (superfici.length && lavoro.richiede_superficie) {
        // Es.: "Otturazione composita — 1.4 (mesiale, distale)"
        return `${base} — ${denti} (${superfici.join(', ')})`;
      }
      // Es.: "Detartrasi — 1.4, 1.5, 1.6"
      return denti ? `${base} — ${denti}` : base;
    };

    const voci = lavoriRes.rows.map((l, i) => ({
      descrizione:            buildDesc(l),
      importo:                parseFloat(l.prezzo_concordato) || 0,
      ordine:                 i,
      odontogramma_lavoro_id: l.id,
      alt_descrizione:        l.alt_descrizione || null,
      alt_importo:            l.alt_importo != null ? parseFloat(l.alt_importo) : null,
    }));

    const totale = voci.reduce((s, v) => s + v.importo, 0);

    const result = await withTransaction(async (client) => {
      const pr = await client.query(
        `INSERT INTO preventivi (paziente_id, totale, creato_da, note)
         VALUES ($1,$2,$3,$4) RETURNING *`,
        [pazienteId, totale, req.user.id, 'Generato dall\'odontogramma']
      );
      for (const v of voci) {
        await client.query(
          `INSERT INTO preventivi_voci
             (preventivo_id, descrizione, importo, ordine, odontogramma_lavoro_id, alt_descrizione, alt_importo)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [pr.rows[0].id, v.descrizione, v.importo, v.ordine, v.odontogramma_lavoro_id, v.alt_descrizione, v.alt_importo]
        );
      }
      return pr.rows[0];
    });

    res.status(201).json({ ...result, voci, generato_da_odontogramma: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// DELETE /api/preventivi/:id
router.delete('/:id', requireRole('admin','medico','assistente','riunito'), async (req, res) => {
  try {
    const result = await query('DELETE FROM preventivi WHERE id=$1 RETURNING id', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Preventivo non trovato' });
    res.json({ message: 'Preventivo eliminato' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// PUT /api/preventivi/:id — aggiorna stato/note/voci/opzioni
router.put('/:id', requireRole('admin','medico','assistente','riunito'), async (req, res) => {
  try {
    const { stato, note, opzioni, voci } = req.body;

    const result = await withTransaction(async (client) => {
      // Se arrivano nuove voci le rimpiazza completamente
      if (Array.isArray(voci)) {
        await client.query('DELETE FROM preventivi_voci WHERE preventivo_id=$1', [req.params.id]);
        for (let i = 0; i < voci.length; i++) {
          await client.query(
            'INSERT INTO preventivi_voci (preventivo_id, descrizione, importo, ordine, opzione, alt_descrizione, alt_importo) VALUES ($1,$2,$3,$4,$5,$6,$7)',
            [req.params.id, voci[i].descrizione, parseFloat(voci[i].importo)||0, i, voci[i].opzione||null,
             voci[i].alt_descrizione||null, voci[i].alt_importo!=null ? parseFloat(voci[i].alt_importo) : null]
          );
        }
      }

      // Ricalcola totale (voci comuni + prima opzione, oppure opzione_accettata se già impostata)
      const voceRows = (await client.query(
        'SELECT importo, opzione FROM preventivi_voci WHERE preventivo_id=$1',
        [req.params.id]
      )).rows;

      const opRes = await client.query('SELECT opzioni, opzione_accettata FROM preventivi WHERE id=$1', [req.params.id]);
      const opzioniNuove = Array.isArray(opzioni) ? opzioni : (opRes.rows[0]?.opzioni || ['A']);
      const opzioneAccettata = opRes.rows[0]?.opzione_accettata;
      const opRef = opzioneAccettata || opzioniNuove[0];
      const totale = voceRows
        .filter(v => !v.opzione || v.opzione === opRef)
        .reduce((s, v) => s + parseFloat(v.importo), 0);

      const pr = await client.query(`
        UPDATE preventivi
        SET stato=COALESCE($1,stato), note=COALESCE($2,note),
            opzioni=COALESCE($3,opzioni), totale=$4, updated_at=NOW()
        WHERE id=$5 RETURNING *
      `, [stato||null, note||null, opzioniNuove, totale, req.params.id]);
      return pr.rows[0];
    });

    if (!result) return res.status(404).json({ error: 'Preventivo non trovato' });

    // Notifica se accettato
    if (stato === 'accettato') {
      const paz = await query('SELECT nome||chr(32)||cognome AS nome FROM pazienti WHERE id=$1', [result.paziente_id]);
      await notifyAdmin(`${paz.rows[0]?.nome} ha accettato il preventivo di €${result.totale}`, 'preventivo');
    }
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

// PATCH /api/preventivi/:id/accetta — il paziente accetta una specifica opzione
router.patch('/:id/accetta', requireRole('admin','medico','assistente','riunito'), async (req, res) => {
  try {
    const { opzione } = req.body; // es. 'A', 'B', 'C' — oppure null per annullare
    const result = await withTransaction(async (client) => {
      // Calcola il totale per questa opzione (comune + opzione scelta)
      const voceRows = (await client.query(
        'SELECT importo, opzione FROM preventivi_voci WHERE preventivo_id=$1',
        [req.params.id]
      )).rows;
      const totale = opzione
        ? voceRows.filter(v => !v.opzione || v.opzione === opzione).reduce((s, v) => s + parseFloat(v.importo), 0)
        : voceRows.filter(v => !v.opzione).reduce((s, v) => s + parseFloat(v.importo), 0);

      const pr = await client.query(`
        UPDATE preventivi
        SET opzione_accettata=$1, stato=CASE WHEN $1 IS NOT NULL THEN 'accettato' ELSE stato END,
            totale=$2, updated_at=NOW()
        WHERE id=$3 RETURNING *
      `, [opzione||null, totale, req.params.id]);
      return pr.rows[0];
    });
    if (!result) return res.status(404).json({ error: 'Preventivo non trovato' });

    if (result.stato === 'accettato') {
      const paz = await query('SELECT nome||chr(32)||cognome AS nome FROM pazienti WHERE id=$1', [result.paziente_id]);
      await notifyAdmin(`${paz.rows[0]?.nome} ha accettato il preventivo (opzione ${opzione}) di €${result.totale}`, 'preventivo');
    }
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Errore server' });
  }
});

module.exports = router;
