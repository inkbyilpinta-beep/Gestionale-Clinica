-- ============================================================
-- PRESCRIZIONI ODONTOTECNICHE — Schema additivo
-- D.Lgs. 46/97 — Registro Dispositivi Medici su Misura
-- Eseguire UNA SOLA VOLTA sul DB gestionale
-- ============================================================

-- ─── MIGRATION ADDITIVA: operatori ────────────────────────
-- Dati necessari per la stampa del modulo di legge
ALTER TABLE operatori ADD COLUMN IF NOT EXISTS n_iscrizione_albo TEXT;
ALTER TABLE operatori ADD COLUMN IF NOT EXISTS provincia_albo    TEXT;
ALTER TABLE operatori ADD COLUMN IF NOT EXISTS cf_piva           TEXT;

-- ─── MIGRATION ADDITIVA: pazienti ─────────────────────────
ALTER TABLE pazienti  ADD COLUMN IF NOT EXISTS bruxista BOOLEAN NOT NULL DEFAULT FALSE;

-- ─── DATI FISSI LABORATORIO (nella tabella impostazioni) ──
-- I campi lab_ vengono inseriti solo se non esistono già.
-- Vanno compilati dalla sezione Impostazioni dell'admin.
INSERT INTO impostazioni (chiave, valore) VALUES
  ('lab_ragione_sociale', ''),
  ('lab_indirizzo',       ''),
  ('lab_comune',          ''),
  ('lab_cap',             ''),
  ('lab_provincia',       ''),
  ('lab_telefono',        ''),
  ('lab_cf_piva',         ''),
  ('lab_reg_min_salute',  ''),
  ('lab_ri',              ''),
  ('lab_rea',             '')
ON CONFLICT (chiave) DO NOTHING;

-- ─── TABELLA PRINCIPALE ──────────────────────────────────
CREATE TABLE IF NOT EXISTS prescrizioni_odonto (
  id                            SERIAL PRIMARY KEY,
  -- numero progressivo annuale, es. "2026-0001" — mai duplicato
  numero_progressivo            TEXT NOT NULL UNIQUE,
  data                          DATE NOT NULL DEFAULT CURRENT_DATE,

  -- chi prescrive (solo ruolo medico) e per chi
  medico_id                     INTEGER NOT NULL REFERENCES operatori(id),
  paziente_id                   INTEGER NOT NULL REFERENCES pazienti(id) ON DELETE CASCADE,

  -- flag copiato dalla scheda paziente al momento della prescrizione
  bruxista                      BOOLEAN NOT NULL DEFAULT FALSE,

  -- note cliniche generali
  altri_dispositivi_presenti    TEXT,
  precauzioni_fabbricazione     TEXT,
  descrizione                   TEXT,

  -- documenti allegati (array di etichette fisse + testo per "altro")
  documenti_allegati            TEXT[]  NOT NULL DEFAULT '{}',
  documenti_altro               TEXT,

  -- registrazione occlusale (una sola scelta + campo se "altro")
  registrazione_occlusale       TEXT,
  registrazione_occlusale_altro TEXT,

  -- impronte
  impronte_rilevate_in          TEXT,
  impronte_rilevate_in_altro    TEXT,
  data_ora_rilevazione          TIMESTAMP,
  impronte_disinfettate_con     TEXT,

  -- materiali protesici
  tipo_lega                     TEXT,
  tipo_lega_altro               TEXT,

  -- tipo di lavoro (una sola scelta + campo se "altro")
  tipo_lavoro                   TEXT,
  tipo_lavoro_altro             TEXT,

  -- numerazione FDI in testo libero, es. "14, 15, 16"
  elementi_dentali              TEXT,

  -- morfologia del viso per la progettazione estetica
  morfologia_viso               TEXT CHECK (
    morfologia_viso IN ('ovale','triangolare','quadrata') OR morfologia_viso IS NULL
  ),

  -- opzioni tecniche
  richiede_progetto_tecnico     BOOLEAN NOT NULL DEFAULT FALSE,
  richiede_preventivo           BOOLEAN NOT NULL DEFAULT FALSE,

  -- indicazioni estetiche
  campionario                   TEXT,
  colore                        TEXT,
  caratterizzazioni             TEXT,

  -- stato del workflow
  stato TEXT NOT NULL DEFAULT 'richiesta' CHECK (
    stato IN ('richiesta','in_lavorazione','prova_1','prova_2','prova_3','prova_4','pronto','consegnato')
  ),

  -- date delle prove in laboratorio
  prova1_data DATE, prova1_tipo TEXT,
  prova2_data DATE, prova2_tipo TEXT,
  prova3_data DATE, prova3_tipo TEXT,
  prova4_data DATE, prova4_tipo TEXT,

  -- consegna
  data_consegna_prevista        DATE,
  data_consegna_effettiva       DATE,

  created_at                    TIMESTAMP DEFAULT NOW(),
  updated_at                    TIMESTAMP DEFAULT NOW()
);

-- Indici per le query più frequenti
CREATE INDEX IF NOT EXISTS idx_presc_odonto_paziente  ON prescrizioni_odonto(paziente_id);
CREATE INDEX IF NOT EXISTS idx_presc_odonto_medico    ON prescrizioni_odonto(medico_id);
CREATE INDEX IF NOT EXISTS idx_presc_odonto_stato     ON prescrizioni_odonto(stato);
CREATE INDEX IF NOT EXISTS idx_presc_odonto_consegna  ON prescrizioni_odonto(data_consegna_prevista);

-- ─── FUNZIONE NUMERO PROGRESSIVO ANNUALE ─────────────────
-- Deve essere chiamata DENTRO una transazione (BEGIN … COMMIT).
-- Il FOR UPDATE blocca le righe dell'anno in corso: se due sessioni
-- arrivano in contemporanea, la seconda aspetta che la prima finisca
-- prima di calcolare il proprio numero — nessun duplicato possibile.
CREATE OR REPLACE FUNCTION next_progressivo_prescrizione()
RETURNS TEXT AS $$
DECLARE
  anno     INT := EXTRACT(YEAR FROM CURRENT_DATE);
  prossimo INT;
BEGIN
  -- Blocco esclusivo sulle righe dell'anno corrente
  PERFORM id FROM prescrizioni_odonto
  WHERE numero_progressivo LIKE (anno::TEXT || '-%')
  FOR UPDATE;

  -- Calcola il prossimo numero
  SELECT COALESCE(
    MAX(CAST(SPLIT_PART(numero_progressivo, '-', 2) AS INT)), 0
  ) + 1
  INTO prossimo
  FROM prescrizioni_odonto
  WHERE numero_progressivo LIKE (anno::TEXT || '-%');

  RETURN anno::TEXT || '-' || LPAD(prossimo::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;
