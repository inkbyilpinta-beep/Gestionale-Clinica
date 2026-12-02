# CONTESTO PROGETTO — Gestionale Clinica Sardent

## Come deve lavorare l'assistente (REGOLE FONDAMENTALI)
- **Spiegare ogni passaggio con la sua logica**, in stile "smanettone": Michele vuole capire cosa fa e perché, non eseguire alla cieca. Niente gergo senza traduzione.
- **Un passo alla volta.** Diagnosi prima, azione dopo. Mostrare sempre i comandi prima di eseguirli e attendere l'ok di Michele.
- **MAI usare "Yes, and don't ask again"** per comandi che toccano git, file di sistema, database o produzione. Approvazione singola, ogni volta.
- **Azioni irreversibili (cancellazioni, sovrascritture, restart) → doppio controllo del percorso esatto** prima di eseguire.
- Codice pulito e copia-incolla ready. Michele verifica i numeri da solo.
- **Regola margine (critica):** margine = prezzo incassato − costo materiali. NON margine lordo sul listino.
- **Modifiche allo schema in pezzi piccoli e verificabili**, una tabella/rotta alla volta, testando dopo ognuna. Le tabelle ora sono quasi vuote (dati di prova): è il momento giusto per cambiare lo schema, prima dei dati veri (settembre 2026).

## Server (produzione)
- Hetzner CPX22, Helsinki. IP `178.105.124.120`, accesso SSH come `root`.
- Stack: backend Node.js/Express (porta 4000), frontend React (porta 3000), PostgreSQL (db `gestionale`, user `clinica_user`), Nginx, PM2.
- **Cartella VERA e viva: `/root/gestionale/`**. pm2 esegue `/root/gestionale/backend/src/index.js`.
- psql: usare sempre `-h localhost`. Es: `psql -h localhost -U clinica_user -d gestionale`.
- Restart: `pm2 restart gestionale-backend` (solo backend, non `all`).
- Lavorare dentro tmux (sessione `lavoro`) per non perdere il lavoro se cade SSH: `tmux attach -t lavoro`.

## ====== NUOVO MODELLO DATI (architettura a RIUNITI) ======
Deciso con Michele. Sostituisce l'assunzione precedente "operatore = utente".

**Tre livelli:**
1. **Admin** (Michele + sorella) → fanno login. Tabella `utenti`. Sala comandi.
2. **Riuniti** (postazioni/poltrone: Riunito 1, 2, 3...) → fanno login. È la POSTAZIONE a loggarsi, non la persona.
3. **Operatori** (medici, assistenti) → NON fanno login. Si selezionano dentro un riunito.

**Chi fa login = `utenti`** (solo Admin + Riuniti).
**Chi NON fa login = nuova tabella `operatori`** (anagrafica: nome, cognome, ruolo, attivo).

**Flusso chiave:** quando un operatore si seleziona dentro un riunito, in UN solo gesto:
- risulta PRESENTE (mattina/pomeriggio, spartiacque ore 14:00 in fuso Europe/Rome)
- risulta ASSEGNATO a quel riunito
→ La presenza È l'assegnazione. Niente assegnazione manuale dall'admin, niente tabella assegnazioni separata.

## ====== PIANO DI MIGRAZIONE (in ordine, un pezzo alla volta) ======
1. **Creare tabella `operatori`** (id, nome, cognome, ruolo, attivo). Ruoli per ora: solo 'medico' e 'assistente' (predisporre per aggiungerne altri in futuro). Predisporre per un eventuale PIN futuro (non ora).
2. **Ripuntare `operatori_compensi`** → da `utenti` a `operatori`.
3. **Creare tabella `riuniti`** (postazioni che fanno login).
4. **Aggiungere colonna `riunito_id` a `presenze`** (la presenza che è anche assegnazione).
5. **Ripuntare `presenze` e `prestazioni_eseguite`** → da `utenti` a `operatori`.
6. **Aggiornare le 3 rotte** (operatori.js, presenze.js, prestazioni.js) di conseguenza.
7. **Frontend**, in ordine: Admin→Operatori → Admin→Listino → Admin→Pacchetti → Area Riuniti/Operatori (timbratura + registrazione prestazioni) → Admin→Report → Admin→Pazienti/appuntamenti.

NB: ogni passo che tocca lo schema va fatto con cautela e mostrato a Michele prima di eseguire. Le tabelle vecchie agganciate a `utenti` vanno ripuntate con attenzione ai vincoli (foreign key).

## Stato attuale — Modulo "Gestione Operatori" (già in produzione, DA ADEGUARE al nuovo modello)
- 4 tabelle nel DB: `operatori_compensi`, `presenze` (anti-doppione su utente+data+fascia), `listino_prestazioni` (con `costo_materiali_default` default 0), `prestazioni_eseguite`. ATTUALMENTE agganciate a `utenti` → da ripuntare su `operatori`.
- 3 rotte in `/root/gestionale/backend/src/routes/`: `operatori.js`, `presenze.js` (spartiacque 14:00 in Europe/Rome), `prestazioni.js` (listino + prestazioni + report compensi). `/api/operatori` risponde 401 = protetto, corretto.
- Logica compensi: FISSO = n° mezze giornate × importo; PERCENTUALE = % su incasso (lordo) o su incasso−materiali (netto), secondo `base_calcolo`.

## Login & ruoli
- Login FUNZIONANTE, con distinzione di ruolo (admin vede più cose). Backend protetto con `requireRole('admin')` sulle scritture di configurazione.

## ====== WhatsApp Reminder — OpenWA (ATTIVO dal 2026-11-09) ======
SendApp.ai/Meta è stato **dismesso il 2026-11-09** e sostituito da **OpenWA** (WhatsApp self-hosted sul server).
Il vecchio codice SendApp è rimasto **commentato** in `backend/src/cron/jobs.js` e `backend/src/routes/webhook.js` (non gira).

**Pezzi coinvolti:**
- `backend/src/services/openwa.js` → invio messaggi (`inviaWhatsApp`) verso OpenWA locale.
- `backend/src/services/reminders.js` → `preparaRemindersDomani` (crea la bozza), `eseguiBozzaReminder` (invia), `rifiutaBozzaReminder`. Testo del messaggio in `costruisciTesto`.
- `backend/src/routes/webhook.js` → `POST /api/webhook/openwa`: risposte dei pazienti. Firma HMAC verificata con `OPENWA_WEBHOOK_SECRET` (se manca → scarta tutto, fail-closed).
- `backend/src/routes/interno.js` → `/api/interno/*`: rotte usate SOLO dal bot Telegram segretario (Jarvis), protette da `SEGRETARIO_INTERNAL_TOKEN`.
- Agente IA pazienti (porta locale, `AGENTE_PAZIENTI_URL`) → classifica le risposte in linguaggio naturale.
- Bot Telegram Jarvis: `/home/agenti/team-agenti/centralino` (PM2 utente `agenti`), comandi `/reminder`, `/ping`, `/oggi`.

**Variabili nel `.env` del backend** (valori SOLO lì, mai in questo file):
`OPENWA_URL`, `OPENWA_API_KEY`, `OPENWA_SESSION_ID`, `OPENWA_WEBHOOK_SECRET`, `SEGRETARIO_INTERNAL_TOKEN`, `AGENTE_PAZIENTI_URL`, `TELEGRAM_TOKEN_SEGRETARIO`, `TELEGRAM_OWNER_ID`.
Le vecchie `SENDAPP_*` sono inutilizzate.

**Come funziona (niente parte senza l'ok di Michele):**
1. **Ogni sera alle 18:00** (Europe/Rome) il cron prepara la **bozza** dei reminder per domani: solo appuntamenti non cancellati/no-show/completati, non ancora avvisati, con telefono **e `consenso_whatsapp = true`**. Salvata in `bozze_reminder`.
2. Michele riceve la bozza su **Telegram** con i bottoni **✅ Approva e invia / ❌ Rifiuta**. Si può generare a mano con `/reminder` su Jarvis.
3. Approvata → messaggio inviato via OpenWA; l'appuntamento diventa `incerto` ("Att. conferma" in agenda) con `reminder_inviato = true`.
4. Risposta del paziente → l'agente IA ne capisce l'intento:
   - **conferma** → `confermato` + notifica;
   - **domanda** → l'IA risponde al paziente (unico caso in cui l'IA scrive da sola);
   - **annulla / sposta** → NON cambia nulla: crea una **proposta** in `proposte_riprogrammazione` (nuovo slot + miglior candidato dalla lista d'attesa per lo slot liberato) e la manda su Telegram con **Approva / Rifiuta**;
   - **non chiara** → solo notifica su Telegram, da gestire a mano.
5. Nessuna risposta → resta `incerto` (non confermato) in agenda.

**Problemi noti aperti:** Jarvis a volte risponde in ritardo a `/reminder` e `/ping` (causa non trovata). La sincronizzazione Google Calendar di Jarvis creava l'impegno solo su Notion (da verificare).

## ====== DA FARE — Connettere pagine ancora su dati mock ======
Queste pagine admin usano ancora dati fittizi (costanti PAZIENTI/PREVENTIVI/etc.):
- **PacchettiPage** → collegare a `/api/pacchetti` (CRUD esiste già)
- **PremiPage** → usa UTENTI mock + VENDITE mock (bassa priorità)
- **FattPage (Fatturazione Genya)** → setTimeout mock, dipende da API Genya
- **PianiPage admin** → usa PIANI mock (ma i piani reali sono già in SchedaPaz/Riunito)

## Altri lavori in sospeso
- **Password DB dei cron**: fix applicata in db.js (dotenv caricato in cima, prima del Pool). Verificare che i log non mostrino più `client password must be a string`.
- **Pulizia matrioska**: cartella duplicata `/root/gestionale/gestionale/` da eliminare (inerte). Prima salvare schema_operatori.sql nella cartella vera se non c'è già.
- **Moduli informativa/consensi con OTP** — template editabili, firma via SMS/WhatsApp
- **Listino Sardent 2026/2027** — da caricare nel DB (l'operatore seleziona dal listino, non scrive a mano)

## Note studio
- Ruoli operatore per ora: medico, assistente (gli altri dopo).
- PIN operatore per selezionarsi nel riunito: rimandato, valutare in corso d'opera.
- Listino: caricare il Listino Sardent 2026/2027 (l'operatore seleziona, non scrive a mano).
- Admin gestisce: operatori, compensi, listino, pacchetti (BASE/PRO/PREMIUM), pazienti/appuntamenti, report economici.
