-- ============================================================
-- GESTIONALE CLINICA — Sedute predefinite per voce di listino
-- Ogni prestazione può avere N sedute template (es. endodonzia → 3 sedute).
-- Usate come suggerimento durante la prenotazione appuntamento.
-- ============================================================

CREATE TABLE IF NOT EXISTS listino_sedute (
  id             SERIAL PRIMARY KEY,
  prestazione_id INTEGER NOT NULL REFERENCES listino_prestazioni(id) ON DELETE CASCADE,
  nome           VARCHAR(200) NOT NULL,   -- es. "Prima seduta", "Presa impronte", "Cementazione"
  ordine         INTEGER DEFAULT 0,
  durata_minuti  INTEGER                  -- sovrascrive la durata della voce madre (opzionale)
);

CREATE INDEX IF NOT EXISTS idx_listino_sedute_prest ON listino_sedute(prestazione_id, ordine);
