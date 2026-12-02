const { query } = require('../db');
const { inviaWhatsApp } = require('./openwa');

// pg restituisce le colonne "date" come oggetti Date JS, non come testo: concatenare
// direttamente con 'T12:00:00' produce "Invalid Date". Normalizziamo sempre a YYYY-MM-DD.
function dataStringDaColonna(d) {
  if (d instanceof Date) return d.toISOString().slice(0, 10);
  return String(d).slice(0, 10);
}

function costruisciTesto(nome, dataStr, ora) {
  const giorno = new Date(dataStr + 'T12:00:00')
    .toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  return `Ciao ${nome}! 😊 Ti aspettiamo domani ${giorno} alle ${ora} presso la Sardent. Fammi sapere se confermi ✅, se vuoi cambiare orario 🔄 o se non riesci a venire ❌.`;
}

// FASE 1: prepara la bozza (nessun invio, nessuna scrittura su appuntamenti/reminder_log).
// Salva la bozza su DB e la ritorna per essere mostrata e approvata.
async function preparaRemindersDomani() {
  const domani = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const appuntamenti = await query(`
    SELECT a.id, a.paziente_id, a.data, a.start_time, p.nome, p.telefono
    FROM appuntamenti a
    JOIN pazienti p ON p.id = a.paziente_id
    WHERE a.data = $1
      AND a.stato NOT IN ('cancellato','no_show','completato')
      AND a.reminder_inviato = false
      AND p.telefono IS NOT NULL
      AND p.consenso_whatsapp = true
    ORDER BY a.start_time
  `, [domani]);

  const righe = appuntamenti.rows.map((app) => {
    const dataStr = dataStringDaColonna(app.data);
    const ora = String(app.start_time).slice(0, 5);
    return {
      appuntamentoId: app.id,
      pazienteId: app.paziente_id,
      nome: app.nome,
      telefono: app.telefono,
      ora,
      testo: costruisciTesto(app.nome, dataStr, ora),
    };
  });

  const ins = await query(
    `INSERT INTO bozze_reminder (dati) VALUES ($1) RETURNING id`,
    [JSON.stringify({ data: domani, righe })]
  );

  return { bozzaId: ins.rows[0].id, data: domani, righe };
}

// FASE 2: invia davvero una bozza già approvata (chiamata solo dopo il tuo ok).
async function eseguiBozzaReminder(bozzaId) {
  const bozzaRes = await query(`SELECT * FROM bozze_reminder WHERE id=$1`, [bozzaId]);
  if (!bozzaRes.rows.length) throw new Error('Bozza non trovata');
  const bozza = bozzaRes.rows[0];
  if (bozza.stato !== 'in_attesa') throw new Error(`Bozza già decisa (${bozza.stato})`);

  const { righe } = bozza.dati;

  let inviati = 0;
  let falliti = 0;

  for (const riga of righe) {
    const res = await inviaWhatsApp(riga.telefono, riga.testo);

    if (res.ok) {
      await query(
        `UPDATE appuntamenti SET reminder_inviato=true, stato='incerto', updated_at=NOW() WHERE id=$1`,
        [riga.appuntamentoId]
      );
      await query(
        `INSERT INTO reminder_log (paziente_id, appuntamento_id, canale, messaggio) VALUES ($1,$2,'whatsapp',$3)`,
        [riga.pazienteId, riga.appuntamentoId, riga.testo]
      );
      inviati++;
    } else {
      await query(
        `INSERT INTO reminder_log (paziente_id, appuntamento_id, canale, messaggio, stato) VALUES ($1,$2,'whatsapp',$3,'errore')`,
        [riga.pazienteId, riga.appuntamentoId, `ERRORE (${res.error}): ${riga.testo}`]
      );
      falliti++;
    }
  }

  await query(`UPDATE bozze_reminder SET stato='approvata', decisa_at=NOW() WHERE id=$1`, [bozzaId]);

  return { inviati, falliti, totale: righe.length, data: bozza.dati.data };
}

async function rifiutaBozzaReminder(bozzaId) {
  const r = await query(
    `UPDATE bozze_reminder SET stato='rifiutata', decisa_at=NOW() WHERE id=$1 AND stato='in_attesa' RETURNING id`,
    [bozzaId]
  );
  if (!r.rows.length) throw new Error('Bozza non trovata o già decisa');
}

module.exports = { preparaRemindersDomani, eseguiBozzaReminder, rifiutaBozzaReminder };
