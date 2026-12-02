-- ============================================================
-- SEED — Sedute predefinite per voce di listino
-- Eseguire UNA SOLA VOLTA. Aggiungere sedute per ogni categoria
-- che richiede più appuntamenti.
-- ============================================================

-- ── ENDODONZIA ─────────────────────────────────────────────
-- Terapia canalare monoradicolare (11)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (11, 'Apertura, anestesia, accesso canalare', 0),
  (11, 'Sagomatura e detersione', 1),
  (11, 'Otturazione canalare', 2),
  (11, 'Ricostruzione corono-radicolare', 3);

-- Terapia canalare biradicolare (12)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (12, 'Apertura, anestesia, accesso canalare', 0),
  (12, 'Sagomatura e detersione', 1),
  (12, 'Otturazione canalare', 2),
  (12, 'Ricostruzione corono-radicolare', 3);

-- Terapia canalare triradicolare (13)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (13, 'Apertura, anestesia, accesso canalare', 0),
  (13, 'Sagomatura e detersione', 1),
  (13, 'Otturazione canalare', 2),
  (13, 'Ricostruzione corono-radicolare', 3);

-- Ritrattamento monoradicolare (14)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (14, 'Rimozione otturazione + riaccesso canalare', 0),
  (14, 'Sagomatura e detersione', 1),
  (14, 'Otturazione canalare', 2),
  (14, 'Ricostruzione finale', 3);

-- Ritrattamento biradicolare (15)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (15, 'Rimozione otturazione + riaccesso canalare', 0),
  (15, 'Sagomatura e detersione', 1),
  (15, 'Otturazione canalare', 2),
  (15, 'Ricostruzione finale', 3);

-- Ritrattamento triradicolare (16)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (16, 'Rimozione otturazione + riaccesso canalare', 0),
  (16, 'Sagomatura e detersione', 1),
  (16, 'Otturazione canalare', 2),
  (16, 'Ricostruzione finale', 3);

-- ── IMPLANTOLOGIA ──────────────────────────────────────────
-- Impianto solo fixture (50)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (50, 'Chirurgia inserimento fixture', 0),
  (50, 'Controllo post-op (1 settimana)', 1),
  (50, 'Scopertura impianti', 2),
  (50, 'Prima impronta', 3),
  (50, 'Impronta di precisione', 4),
  (50, 'Impronta di posizione', 5);

-- Impianto completo (fixture + corona) (51)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (51, 'Chirurgia inserimento fixture', 0),
  (51, 'Controllo post-op (1 settimana)', 1),
  (51, 'Scopertura impianti', 2),
  (51, 'Prima impronta', 3),
  (51, 'Impronta di precisione', 4),
  (51, 'Impronta di posizione', 5),
  (51, 'Primo provvisorio', 6),
  (51, 'Prova struttura', 7),
  (51, 'Prova estetica', 8),
  (51, 'Consegna protesi definitiva', 9);

-- Corona su impianto — Implantologia (52)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (52, 'Scopertura impianti', 0),
  (52, 'Prima impronta', 1),
  (52, 'Impronta di precisione', 2),
  (52, 'Impronta di posizione', 3),
  (52, 'Primo provvisorio', 4),
  (52, 'Prova struttura', 5),
  (52, 'Prova estetica', 6),
  (52, 'Cementazione definitiva', 7);

-- GBR Rigenerazione ossea (53)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (53, 'Chirurgia rigenerativa (GBR)', 0),
  (53, 'Controllo post-op (1 settimana)', 1),
  (53, 'Controllo post-op (1 mese)', 2),
  (53, 'Reentry / inserimento fixture', 3);

-- Elevazione seno mascellare (54)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (54, 'Chirurgia elevazione seno', 0),
  (54, 'Controllo post-op (1 settimana)', 1),
  (54, 'Controllo post-op (1 mese)', 2),
  (54, 'Inserimento fixture (se differito)', 3);

-- ── PROTESI FISSA ──────────────────────────────────────────
-- Corona provvisoria (36)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (36, 'Preparazione e impronta', 0),
  (36, 'Consegna provvisorio', 1);

-- Corona definitiva zirconio/ceramica (37)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (37, 'Preparazione e impronta', 0),
  (37, 'Provvisorio', 1),
  (37, 'Prima impronta', 2),
  (37, 'Impronta di precisione', 3),
  (37, 'Prova struttura', 4),
  (37, 'Prova estetica', 5),
  (37, 'Cementazione definitiva', 6);

-- Corona su impianto — Protesi Fissa (38)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (38, 'Scopertura impianti', 0),
  (38, 'Prima impronta', 1),
  (38, 'Impronta di precisione', 2),
  (38, 'Impronta di posizione', 3),
  (38, 'Primo provvisorio', 4),
  (38, 'Prova struttura', 5),
  (38, 'Prova estetica', 6),
  (38, 'Cementazione definitiva', 7);

-- Protesi provvisoria (40)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (40, 'Prima impronta', 0),
  (40, 'Consegna provvisorio', 1);

-- Grande rialzo (42)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (42, 'Chirurgia rialzo occlusale', 0),
  (42, 'Controllo post-op', 1),
  (42, 'Regolazione finale', 2);

-- Mini rialzo (43)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (43, 'Chirurgia mini rialzo', 0),
  (43, 'Controllo e regolazione', 1);

-- Locator (44)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (44, 'Prima impronta con transfer', 0),
  (44, 'Inserimento locator', 1),
  (44, 'Consegna e attivazione', 2);

-- ── PROTESI TOTALE E SCHELETRATA ───────────────────────────
-- Protesi totale mobile (45)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (45, 'Prima impronta (alginato)', 0),
  (45, 'Impronta di precisione', 1),
  (45, 'Impronta di posizione / relazione centrica', 2),
  (45, 'Prova denti in cera', 3),
  (45, 'Prova estetica', 4),
  (45, 'Consegna protesi', 5);

-- Protesi scheletrata (46)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (46, 'Prima impronta', 0),
  (46, 'Impronta di precisione', 1),
  (46, 'Prova struttura metallica', 2),
  (46, 'Impronta di posizione / relazione centrica', 3),
  (46, 'Prova estetica', 4),
  (46, 'Consegna protesi', 5);

-- Ribasatura protesi totale (47)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (47, 'Prima impronta di ribasatura', 0),
  (47, 'Consegna protesi ribasata', 1);

-- Overdenture (48)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (48, 'Prima impronta', 0),
  (48, 'Impronta di precisione', 1),
  (48, 'Impronta di posizione', 2),
  (48, 'Primo provvisorio', 3),
  (48, 'Prova struttura', 4),
  (48, 'Prova estetica', 5),
  (48, 'Consegna protesi definitiva', 6);

-- All on Four (49)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (49, 'Chirurgia inserimento fixture', 0),
  (49, 'Consegna provvisorio immediato', 1),
  (49, 'Prima impronta definitiva', 2),
  (49, 'Impronta di precisione', 3),
  (49, 'Impronta di posizione / relazione centrica', 4),
  (49, 'Prova struttura', 5),
  (49, 'Prova estetica', 6),
  (49, 'Consegna protesi definitiva', 7),
  (49, 'Controllo a 1 mese', 8);

-- ── INTARSI, ONLAY E FACCETTE ──────────────────────────────
-- Intarsio ceramica (28)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (28, 'Preparazione e impronta', 0),
  (28, 'Provvisorio', 1),
  (28, 'Prova estetica', 2),
  (28, 'Cementazione definitiva', 3);

-- Intarsio composito (29)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (29, 'Preparazione e impronta', 0),
  (29, 'Cementazione (diretta o laboratorio)', 1);

-- Onlay ceramica (30)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (30, 'Preparazione e impronta', 0),
  (30, 'Provvisorio', 1),
  (30, 'Prova estetica', 2),
  (30, 'Cementazione definitiva', 3);

-- Onlay composito (31)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (31, 'Preparazione e impronta', 0),
  (31, 'Cementazione', 1);

-- Overlay ceramica (32)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (32, 'Preparazione e impronta', 0),
  (32, 'Provvisorio', 1),
  (32, 'Prova struttura', 2),
  (32, 'Prova estetica', 3),
  (32, 'Cementazione definitiva', 4);

-- Faccetta ceramica (33)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (33, 'Preparazione e impronta', 0),
  (33, 'Prima impronta', 1),
  (33, 'Impronta di precisione', 2),
  (33, 'Provvisorio estetico', 3),
  (33, 'Prova struttura', 4),
  (33, 'Prova estetica', 5),
  (33, 'Cementazione definitiva', 6);

-- Faccetta composito diretto (34)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (34, 'Applicazione diretta (seduta unica)', 0);

-- ── IGIENE E PREVENZIONE ───────────────────────────────────
-- Sbiancamento professionale studio (4)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (4, 'Prima seduta sbiancamento', 0),
  (4, 'Seconda seduta sbiancamento', 1);

-- Sbiancamento home kit (5)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (5, 'Prima impronta per mascherine', 0),
  (5, 'Consegna kit e istruzioni', 1);

-- Bite occlusale (9)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (9, 'Impronta per bite', 0),
  (9, 'Consegna e regolazione bite', 1),
  (9, 'Controllo occlusale', 2);

-- Bite semplice (10)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (10, 'Impronta per bite', 0),
  (10, 'Consegna e regolazione', 1);

-- ── ORTODONZIA ─────────────────────────────────────────────
-- Studio del caso (63)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (63, 'Anamnesi e fotografie', 0),
  (63, 'Impronte / scansione digitale', 1),
  (63, 'Presentazione piano di cura', 2);

-- Trattamento fisso / anno (64)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (64, 'Incollaggio apparecchio', 0),
  (64, 'Controllo e attivazione', 1),
  (64, 'Riparazione attacchi', 2),
  (64, 'Rimozione apparecchio', 3);

-- Contenzioni fisso (65)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (65, 'Impronta per contenzione', 0),
  (65, 'Consegna e cementazione contenzione', 1);

-- Invisalign studio del caso (68)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (68, 'Scansione digitale (iTero)', 0),
  (68, 'Presentazione ClinCheck', 1);

-- Invisalign trattamento completo (69)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (69, 'Applicazione attacchi + consegna 1ª serie', 0),
  (69, 'Consegna nuova serie allineatori', 1),
  (69, 'Controllo intermedio', 2),
  (69, 'Rimozione attacchi + impronte contenzioni', 3);

-- Contenzioni Invisalign (70)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (70, 'Impronta / scansione per contenzione', 0),
  (70, 'Consegna contenzione Invisalign', 1);

-- ── CHIRURGIA ──────────────────────────────────────────────
-- Terzo molare incluso (60)
INSERT INTO listino_sedute (prestazione_id, nome, ordine) VALUES
  (60, 'Chirurgia estrattiva', 0),
  (60, 'Controllo post-op e rimozione punti', 1);
