-- ============================================================
-- GESTIONALE CLINICA — Step delle prestazioni (multi-seduta/fasi)
-- Schema additivo. Crea solo la tabella piani_step.
-- Copre sia sedute (conservativa/endodonzia) sia fasi (orto/protesi).
-- ============================================================

CREATE TABLE IF NOT EXISTS piani_step (
  id            SERIAL PRIMARY KEY,
  piano_cura_id INTEGER NOT NULL REFERENCES piani_cura(id) ON DELETE CASCADE,
  nome          VARCHAR(200) NOT NULL,        -- es. "Sagomatura", "Presa impronte", "2ª seduta"
  ordine        INTEGER DEFAULT 0,            -- per mostrarli nell'ordine giusto
  stato         VARCHAR(20) NOT NULL DEFAULT 'da_eseguire'
                CHECK (stato IN ('da_eseguire','in_corso','concluso','sospeso')),
  data_esecuzione DATE,                       -- quando lo step è stato fatto (opzionale)
  note          TEXT,
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_piani_step_piano ON piani_step(piano_cura_id, ordine);
