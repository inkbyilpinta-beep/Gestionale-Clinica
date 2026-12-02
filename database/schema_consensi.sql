-- ============================================================
-- CONSENSI INFORMATI — Schema additivo
-- Sostituisce la vecchia tabella "consensi" (0 righe, mai usata:
-- nessuna rotta backend né pagina frontend la referenziava).
-- Eseguire UNA SOLA VOLTA sul DB gestionale.
-- ============================================================

-- La vecchia tabella era uno stub con un ENUM fisso di soli 5 tipi,
-- inadatto a reggere una libreria di 18 moduli con testo versionabile.
-- È vuota e non referenziata da nessuna parte: sicura da rimuovere.
DROP TABLE IF EXISTS consensi;

-- ─── LIBRERIA TEMPLATE (i 18 moduli) ─────────────────────
CREATE TABLE IF NOT EXISTS consensi_template (
  id          SERIAL PRIMARY KEY,
  codice      VARCHAR(60) UNIQUE NOT NULL,   -- slug stabile, es. 'anestesia_locale'
  categoria   VARCHAR(60) NOT NULL,          -- es. 'Chirurgia', 'Privacy', 'Estetica'
  titolo      VARCHAR(200) NOT NULL,
  testo       TEXT NOT NULL,                 -- corpo del modulo con segnaposto {{paziente_nome}} ecc.
  versione    VARCHAR(10) NOT NULL DEFAULT 'v1',
  ordine      INTEGER NOT NULL DEFAULT 0,    -- ordine di visualizzazione nell'elenco
  attivo      BOOLEAN NOT NULL DEFAULT true, -- disattivabile senza perdere lo storico di chi l'ha firmato
  created_at  TIMESTAMP DEFAULT NOW(),
  updated_at  TIMESTAMP DEFAULT NOW()
);

-- ─── CONSENSI EMESSI (istanze per paziente) ──────────────
CREATE TABLE IF NOT EXISTS consensi_emessi (
  id                SERIAL PRIMARY KEY,
  paziente_id       INTEGER NOT NULL REFERENCES pazienti(id) ON DELETE CASCADE,
  template_id       INTEGER NOT NULL REFERENCES consensi_template(id),

  -- Snapshot di titolo/versione al momento dell'emissione: se in futuro
  -- il testo del template viene aggiornato (es. modifica normativa),
  -- qui resta la prova esatta di cosa il paziente ha letto e firmato.
  template_titolo   VARCHAR(200) NOT NULL,
  template_versione VARCHAR(10)  NOT NULL,

  medico_id         INTEGER REFERENCES operatori(id),  -- chi ha fornito le informazioni
  data_emissione    DATE NOT NULL DEFAULT CURRENT_DATE,
  stato             VARCHAR(20) NOT NULL DEFAULT 'emesso'
                     CHECK (stato IN ('emesso','firmato','revocato')),
  data_firma        DATE,
  note              TEXT,

  created_at        TIMESTAMP DEFAULT NOW(),
  updated_at        TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consensi_emessi_paziente ON consensi_emessi(paziente_id);
CREATE INDEX IF NOT EXISTS idx_consensi_emessi_template ON consensi_emessi(template_id);
CREATE INDEX IF NOT EXISTS idx_consensi_emessi_stato    ON consensi_emessi(stato);
