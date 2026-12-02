-- ============================================================
-- CARTELLA PARODONTALE — Schema additivo
-- Sondaggio a 4 siti (V, P/L, M, D) per 32 denti in FDI
-- Eseguire UNA SOLA VOLTA sul DB gestionale
-- ============================================================

-- ─── FLAG PAZIENTE ────────────────────────────────────────
ALTER TABLE pazienti ADD COLUMN IF NOT EXISTS parodontosico BOOLEAN NOT NULL DEFAULT FALSE;

-- ─── TESTATA CARTELLA (una per seduta/rivalutazione) ──────
-- eliminata = soft delete: non compare nella lista ma i dati restano
CREATE TABLE IF NOT EXISTS cartelle_parodontali (
  id           SERIAL PRIMARY KEY,
  paziente_id  INTEGER NOT NULL REFERENCES pazienti(id) ON DELETE CASCADE,
  operatore_id INTEGER REFERENCES operatori(id),
  data_visita  DATE NOT NULL DEFAULT CURRENT_DATE,
  note         TEXT,
  eliminata    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMP DEFAULT NOW(),
  updated_at   TIMESTAMP DEFAULT NOW()
);

-- ─── RILEVAZIONI PER DENTE ────────────────────────────────
-- Una riga per dente per cartella.
-- sondaggio_pl = palatale (sup) o linguale (inf) — stesso campo DB, etichetta cambia in UI.
-- BOP: boolean per ciascuno dei 4 siti.
-- mobilita: scala 0-3, un solo valore per dente.
CREATE TABLE IF NOT EXISTS rilevazioni_parodontali (
  id           SERIAL PRIMARY KEY,
  cartella_id  INTEGER NOT NULL REFERENCES cartelle_parodontali(id) ON DELETE CASCADE,
  dente        SMALLINT NOT NULL,
  assente      BOOLEAN NOT NULL DEFAULT FALSE,

  sondaggio_v  SMALLINT CHECK (sondaggio_v  BETWEEN 0 AND 15),
  sondaggio_pl SMALLINT CHECK (sondaggio_pl BETWEEN 0 AND 15),
  sondaggio_m  SMALLINT CHECK (sondaggio_m  BETWEEN 0 AND 15),
  sondaggio_d  SMALLINT CHECK (sondaggio_d  BETWEEN 0 AND 15),

  bop_v  BOOLEAN NOT NULL DEFAULT FALSE,
  bop_pl BOOLEAN NOT NULL DEFAULT FALSE,
  bop_m  BOOLEAN NOT NULL DEFAULT FALSE,
  bop_d  BOOLEAN NOT NULL DEFAULT FALSE,

  mobilita SMALLINT CHECK (mobilita BETWEEN 0 AND 3),

  UNIQUE (cartella_id, dente)
);

CREATE INDEX IF NOT EXISTS idx_cartelle_paro_paziente  ON cartelle_parodontali(paziente_id);
CREATE INDEX IF NOT EXISTS idx_rilevazioni_paro_cartella ON rilevazioni_parodontali(cartella_id);
