-- ============================================================
-- CONSENSI INFORMATI — v2: luogo di nascita e residenza
-- Aggiunti come campi compilabili al momento dell'emissione
-- (per scelta di Michele: non in anagrafica paziente, un modulo
-- ad ogni emissione), ma salvati sulla singola emissione così
-- che una ristampa riproduca esattamente lo stesso documento.
-- Eseguire UNA SOLA VOLTA sul DB gestionale.
-- ============================================================

ALTER TABLE consensi_emessi ADD COLUMN IF NOT EXISTS luogo_nascita TEXT;
ALTER TABLE consensi_emessi ADD COLUMN IF NOT EXISTS residenza     TEXT;

-- Sblocca i due segnaposto nei 18 template (finora questi due campi
-- restavano un rigo bianco da scrivere a mano, senza fonte dati).
UPDATE consensi_template
SET testo = REPLACE(
      REPLACE(testo,
        'Nato/a a _________________________________ il {{paziente_data_nascita}}',
        'Nato/a a {{paziente_luogo_nascita}} il {{paziente_data_nascita}}'),
      'Residente in (indirizzo, città): ________________________________________________________',
      'Residente in (indirizzo, città): {{paziente_residenza}}'
    );
