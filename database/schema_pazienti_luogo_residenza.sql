-- ============================================================
-- Aggiunge luogo di nascita e residenza all'anagrafica paziente.
-- Finora questi due dati vivevano solo come snapshot per singolo
-- consenso emesso (consensi_emessi.luogo_nascita/residenza), mai
-- salvati in anagrafica (scelta precedente di Michele). Ora si
-- possono anche salvare in anagrafica dal modulo di emissione
-- consensi, per non doverli ridigitare ogni volta.
-- Eseguire UNA SOLA VOLTA sul DB gestionale.
-- ============================================================

ALTER TABLE pazienti ADD COLUMN IF NOT EXISTS luogo_nascita TEXT;
ALTER TABLE pazienti ADD COLUMN IF NOT EXISTS residenza     TEXT;
