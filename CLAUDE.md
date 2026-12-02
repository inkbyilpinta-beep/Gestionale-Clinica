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

## ====== DA FARE — WhatsApp Reminder (SendApp.ai) ======
Il codice backend è COMPLETO e pronto. Manca solo la configurazione su SendApp.ai.

**Credenziali (valori SOLO nel .env, mai qui):**
- `SENDAPP_APIKEY=<vedi .env>`
- `SENDAPP_TOKEN=<vedi .env>`
- `SENDAPP_TEMPLATE_NAME=DA_CONFIGURARE` ← da aggiornare dopo approvazione
- `SENDAPP_WEBHOOK_VERIFY_TOKEN=<vedi .env>`

**Passi da completare (in ordine) — Michele li fa sul pannello SendApp.ai:**
1. **Upgrade piano** su app.sendapp.ai → sbloccare accesso API
2. **Collegare numero WhatsApp Business** → creare istanza Meta nel pannello
3. **Creare template** con questo testo esatto (categoria: Utility, lingua: Italiano):
   ```
   Ciao {{1}}! 🦷 Ti ricordiamo l'appuntamento {{2}} alle {{3}} presso {{4}}.
   Rispondi:
   ✅ SI per confermare
   ❌ NO per cancellare
   Grazie!
   ```
4. **Aspettare approvazione Meta** (1-3 giorni lavorativi)
5. **Configurare webhook in SendApp** → URL: `http://178.105.124.120/api/webhook/whatsapp`, verify token: quello di `SENDAPP_WEBHOOK_VERIFY_TOKEN` nel .env
6. **Aggiornare SENDAPP_TEMPLATE_NAME nel .env** con il nome del template approvato, poi `pm2 restart gestionale-backend`

**Come funziona una volta attivo:**
- Ogni giorno alle 10:00 → reminder automatico WA a tutti gli appuntamenti del giorno dopo
- Appuntamento → stato `incerto` (agenda arancione "Att. conferma")
- Paziente risponde SI → `confermato` (verde) + notifica admin
- Paziente risponde NO → `cancellato` + notifica admin slot libero
- Nessuna risposta → rimane `incerto` = non confermato in agenda
- Tasto "Reminder" manuale in agenda per inviarlo subito senza aspettare il cron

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
