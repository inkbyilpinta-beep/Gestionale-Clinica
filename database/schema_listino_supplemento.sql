-- Supplemento opzionale per voce di listino (es. stabilizzazione protesi mobili su locator)
-- Migrazione ADDITIVA: aggiunge 2 colonne nullable, nessun DROP/RENAME/cambio tipo.
-- Data: 2026-12-02

BEGIN;

ALTER TABLE listino_prestazioni
  ADD COLUMN IF NOT EXISTS supplemento_descrizione TEXT,
  ADD COLUMN IF NOT EXISTS supplemento_importo     NUMERIC(10,2);

-- Protesi mobili parziali: + 250 €
UPDATE listino_prestazioni
   SET supplemento_descrizione = 'Con stabilizzazione su locator',
       supplemento_importo     = 250
 WHERE codice IN ('PRT02','PRT07','PRT08','PRT11');

-- Protesi mobili totali (definitive e provvisorie): + 300 €
UPDATE listino_prestazioni
   SET supplemento_descrizione = 'Con stabilizzazione su locator',
       supplemento_importo     = 300
 WHERE codice IN ('PRT01','PRT12','PRT13','PRT14');

COMMIT;
