-- ============================================================
-- Permette di collegare PIÙ prestazioni a un singolo appuntamento
-- (prima era possibile una sola, tramite appuntamenti.prestazione_id).
-- appuntamenti.prestazione_id resta la prestazione "principale" (la prima
-- scelta), usata per il colore categoria in agenda — retrocompatibile con
-- gli appuntamenti già esistenti, che non avranno righe in questa tabella.
-- Eseguire UNA SOLA VOLTA sul DB gestionale.
-- ============================================================

CREATE TABLE IF NOT EXISTS appuntamento_prestazioni (
  id              SERIAL PRIMARY KEY,
  appuntamento_id INTEGER NOT NULL REFERENCES appuntamenti(id) ON DELETE CASCADE,
  prestazione_id  INTEGER NOT NULL REFERENCES listino_prestazioni(id),
  ordine          INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_appuntamento_prestazioni_app ON appuntamento_prestazioni(appuntamento_id);
