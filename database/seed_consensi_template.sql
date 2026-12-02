-- ============================================================
-- SEED: 18 template di consensi informati (Sardent)
-- Eseguire UNA SOLA VOLTA dopo schema_consensi.sql
-- ============================================================

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('privacy_gdpr', 'Privacy', 'Informativa Privacy e Consenso al Trattamento dei Dati (GDPR)', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
INFORMATIVA SUL TRATTAMENTO DEI DATI PERSONALI
ai sensi degli artt. 13 e 9 del Regolamento (UE) 2016/679 (GDPR) e del D.Lgs. 196/2003, come modificato dal D.Lgs. 101/2018
1. Titolare del trattamento
Il Titolare del trattamento è lo Studio Odontoiatrico indicato nell''intestazione del presente documento, nella persona del suo legale rappresentante / titolare, contattabile ai recapiti sopra riportati.
Eventuale Responsabile della Protezione dei Dati (DPO), se nominato: ____________________
2. Categorie di dati trattati
Dati anagrafici e di contatto (nome, cognome, data e luogo di nascita, residenza, codice fiscale, telefono, e-mail);
Dati relativi alla salute (art. 9 GDPR): anamnesi, diagnosi, radiografie, fotografie cliniche, impronte e scansioni digitali, piani di trattamento, referti, prescrizioni;
Dati amministrativi, contabili e fiscali connessi alle prestazioni erogate.
3. Finalità e basi giuridiche del trattamento
a) Finalità di diagnosi, cura e prevenzione odontoiatrica: base giuridica art. 9, par. 2, lett. h) GDPR (finalità di medicina preventiva, diagnosi e cura), in conformità al Provvedimento del Garante del 7 marzo 2019, che chiarisce che il trattamento dei dati per finalità di cura da parte di un professionista sanitario soggetto al segreto professionale non richiede il consenso dell''interessato.
b) Adempimenti amministrativi, contabili e fiscali (fatturazione, invio al Sistema Tessera Sanitaria salvo opposizione): base giuridica obbligo legale (art. 6, par. 1, lett. c) GDPR).
c) Difesa di un diritto in sede giudiziaria e gestione del contenzioso: legittimo interesse del Titolare (art. 6, par. 1, lett. f) GDPR).
d) Finalità facoltative, subordinate al consenso esplicito dell''interessato (art. 6, par. 1, lett. a) e art. 9, par. 2, lett. a) GDPR): invio di promemoria appuntamenti e richiami periodici di igiene/controllo; comunicazioni informative e promozionali sui servizi dello studio; utilizzo di fotografie cliniche in forma anonima per finalità scientifiche o divulgative.
4. Modalità di trattamento e conservazione
I dati sono trattati con strumenti cartacei ed elettronici, con misure di sicurezza adeguate ai sensi dell''art. 32 GDPR;
La documentazione sanitaria è conservata per il tempo necessario alle finalità di cura e, in ogni caso, per il periodo richiesto dagli obblighi di legge e dalle esigenze di tutela in sede giudiziaria (si raccomanda la conservazione della documentazione clinica per almeno 10 anni dall''ultima prestazione);
I dati fiscali e contabili sono conservati per 10 anni ai sensi dell''art. 2220 c.c.;
I dati trattati per finalità promozionali sono conservati fino a revoca del consenso.
5. Destinatari dei dati
I dati potranno essere comunicati, per le sole finalità sopra indicate, a: personale sanitario e di segreteria dello studio, autorizzato e istruito ai sensi dell''art. 29 GDPR; odontotecnici e laboratori per la realizzazione di dispositivi medici su misura; consulenti medici e strutture sanitarie coinvolte nel percorso di cura; commercialista e consulenti amministrativi; fornitori di software gestionali e servizi informatici, nominati Responsabili del trattamento ex art. 28 GDPR; enti pubblici nei casi previsti dalla legge (ASL, Agenzia delle Entrate, Sistema Tessera Sanitaria). I dati non sono oggetto di diffusione né di trasferimento extra-UE, salvo garanzie adeguate ai sensi degli artt. 44 e ss. GDPR.
6. Diritti dell''interessato
L''interessato può esercitare in qualsiasi momento i diritti di cui agli artt. 15-22 GDPR: accesso, rettifica, cancellazione (nei limiti degli obblighi di conservazione), limitazione, portabilità, opposizione, revoca del consenso (senza pregiudicare la liceità del trattamento antecedente). È inoltre possibile proporre reclamo al Garante per la Protezione dei Dati Personali (www.garanteprivacy.it). Le richieste vanno rivolte al Titolare ai recapiti indicati nell''intestazione.
7. Natura del conferimento
Il conferimento dei dati necessari alle finalità di cura e agli obblighi di legge è indispensabile: il rifiuto comporta l''impossibilità di erogare le prestazioni sanitarie. Il conferimento dei dati per le finalità facoltative di cui al punto 3, lett. d) è libero e il rifiuto non pregiudica in alcun modo l''accesso alle cure.
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
Presa visione e consensi facoltativi
Il/La sottoscritto/a dichiara di aver letto e compreso l''informativa che precede.
a) Invio di promemoria appuntamenti e richiami periodici (SMS, e-mail, telefono, WhatsApp):   ☐ PRESTO IL CONSENSO      ☐ NEGO IL CONSENSO
b) Invio di comunicazioni informative e promozionali sui servizi dello studio:   ☐ PRESTO IL CONSENSO      ☐ NEGO IL CONSENSO
c) Utilizzo di fotografie cliniche in forma anonima per finalità scientifiche/divulgative:   ☐ PRESTO IL CONSENSO      ☐ NEGO IL CONSENSO
N.B.: per le finalità di diagnosi e cura non è richiesto il consenso, essendo il trattamento fondato sull''art. 9, par. 2, lett. h) GDPR.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ___________________________________________________
Firma: ______________________________________________________
Genitore 2 (Cognome e Nome): ____________________________________________________________
Firma: ______________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.', 1)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('consenso_generale', 'Generale', 'Consenso Informato Generale alle Cure Odontoiatriche', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO GENERALE ALLE CURE ODONTOIATRICHE
ai sensi della Legge 22 dicembre 2017, n. 219 e del Codice di Deontologia Medica (art. 35)
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Diagnosi e piano di trattamento proposto
Diagnosi: _______________________________________________________________________________
 ________________________________________________________________________________________
Piano di trattamento proposto: __________________________________________________________
 ________________________________________________________________________________________
 ________________________________________________________________________________________
Numero di sedute previsto (indicativo): _______________________________
Il preventivo economico dettagliato è consegnato in documento separato, che il paziente dichiara di aver ricevuto e compreso.
2. Informazioni generali sulle cure odontoiatriche
Le cure odontoiatriche possono comprendere, a seconda del piano di trattamento: visite e diagnostica radiologica, igiene orale professionale e terapia parodontale, odontoiatria conservativa (otturazioni, ricostruzioni), endodonzia, estrazioni e chirurgia orale, protesi, implantologia, ortodonzia. Per i trattamenti a maggiore complessità o invasività verrà richiesto un consenso informato specifico aggiuntivo.
Ogni atto medico, anche se correttamente eseguito, comporta rischi e possibili complicanze. Tra quelli comuni alla generalità delle cure odontoiatriche:
reazioni all''anestesia locale (raramente reazioni allergiche, malessere, ematomi, transitorie alterazioni della sensibilità);
dolore, gonfiore, sanguinamento e fastidio post-operatorio;
sensibilità dentale transitoria o persistente dopo trattamenti conservativi o di igiene;
possibile necessità di modificare il piano di cura in corso d''opera, sulla base dei riscontri clinici (es. un dente destinato a otturazione può richiedere devitalizzazione o estrazione);
insuccesso o durata limitata nel tempo dei restauri, influenzata da igiene domiciliare, abitudini (fumo, bruxismo), controlli periodici e caratteristiche individuali.
3. Radiografie
Gli esami radiografici endorali e panoramici eseguiti nello studio sono giustificati da esigenze diagnostiche e ottimizzati secondo il principio ALARA, in conformità al D.Lgs. 101/2020. La dose di radiazioni impiegata è molto bassa; in caso di gravidanza, la paziente è tenuta a segnalarlo prima di ogni esame.
4. Alternative e conseguenze del mancato trattamento
Le alternative terapeutiche al piano proposto, comprese le rispettive implicazioni, sono state illustrate durante il colloquio. Il mancato trattamento delle patologie diagnosticate può comportare l''aggravamento delle stesse (progressione di carie e malattia parodontale, infezioni, ascessi, perdita di elementi dentali) con cure successive più complesse e costose.
5. Obblighi di collaborazione del paziente
presentarsi agli appuntamenti concordati e ai controlli periodici;
seguire le istruzioni di igiene orale domiciliare e le prescrizioni ricevute;
comunicare tempestivamente variazioni dello stato di salute e delle terapie farmacologiche;
segnalare prontamente qualsiasi problema insorto durante o dopo le cure.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di aver ricevuto dall''odontoiatra, in modo chiaro e comprensibile, informazioni complete su diagnosi, natura e finalità di il piano di cure odontoiatriche sopra indicato, modalità di esecuzione, benefici attesi, rischi e complicanze prevedibili, alternative terapeutiche disponibili e conseguenze dell''eventuale rifiuto del trattamento (art. 1, Legge 219/2017);
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver avuto tempo sufficiente per riflettere prima di sottoscrivere il presente consenso;
di aver fornito informazioni anamnestiche complete e veritiere sul proprio stato di salute;
di essere consapevole che la medicina non è una scienza esatta e che non è possibile garantire con certezza il risultato del trattamento;
di essere consapevole che il piano di trattamento potrà subire modifiche in corso d''opera per esigenze cliniche sopravvenute; ove possibile, ogni variazione significativa sarà preventivamente concordata;
di poter revocare il presente consenso in qualsiasi momento.
☐ ACCONSENTO  ad essere sottoposto/a al trattamento sopra descritto.
☐ NON ACCONSENTO  al trattamento proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ___________________________________________________
Firma: ______________________________________________________
Genitore 2 (Cognome e Nome): ____________________________________________________________
Firma: ______________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: ___________________________
Firma del paziente: _________________________________________', 2)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('chirurgia_estrazioni', 'Chirurgia', 'Consenso Chirurgia Orale ed Estrazioni', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO ALL''ESTRAZIONE DENTARIA E ALLA CHIRURGIA ORALE
ai sensi della Legge 22 dicembre 2017, n. 219
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Trattamento proposto
☐  Estrazione semplice — elemento/i n.: ________________________
☐  Estrazione chirurgica / dente incluso o semincluso — elemento/i n.: ________________________
☐  Estrazione di terzo molare (dente del giudizio) — elemento/i n.: ________________________
☐  Altro intervento di chirurgia orale (specificare): ______________________________________
Motivazione clinica: ____________________________________________________________________
 ________________________________________________________________________________________
2. Descrizione dell''intervento
L''intervento viene eseguito in anestesia locale e consiste nella rimozione dell''elemento dentario o del tessuto patologico indicato. Negli interventi chirurgici può essere necessario incidere la gengiva, rimuovere una quota di osso circostante, sezionare il dente in più parti e applicare punti di sutura. La durata e la complessità dipendono dalla posizione dell''elemento e dai rapporti anatomici con strutture vicine (nervi, seno mascellare, denti adiacenti), valutati anche tramite esami radiografici.
3. Alternative terapeutiche
Ove clinicamente possibile, le alternative all''estrazione (terapie conservative, endodontiche o parodontali, mantenimento sotto controllo dell''elemento incluso asintomatico) sono state illustrate. Nel caso specifico, l''estrazione rappresenta l''opzione clinicamente indicata per le motivazioni sopra riportate.
4. Rischi e complicanze possibili
dolore, gonfiore, ematoma, difficoltà di apertura della bocca (trisma) nei giorni successivi;
sanguinamento post-operatorio, in genere controllabile con compressione;
infezione del sito chirurgico e alveolite (infiammazione dolorosa dell''alveolo, più frequente nei fumatori);
lesione temporanea o, raramente, permanente del nervo alveolare inferiore o del nervo linguale, con alterazioni della sensibilità di labbro, mento, lingua (parestesia, ipoestesia, disestesia), in particolare nell''estrazione degli ottavi inferiori;
comunicazione oro-antrale (apertura tra bocca e seno mascellare) nell''estrazione di elementi superiori posteriori, con eventuale necessità di chiusura chirurgica;
frattura di radici con possibile permanenza di frammenti, frattura di strumenti, danni a denti o restauri adiacenti;
rara frattura mandibolare in estrazioni complesse di elementi inclusi profondi;
reazioni all''anestetico locale;
nei pazienti in terapia con bifosfonati/antiriassorbitivi o sottoposti a radioterapia testa-collo: rischio di osteonecrosi dei mascellari (MRONJ/ORN), discusso specificamente.
5. Conseguenze del mancato trattamento
Il mancato trattamento può comportare persistenza o aggravamento di infezioni e ascessi (con possibile diffusione ai tessuti del collo e complicanze sistemiche anche gravi), dolore, danno agli elementi adiacenti, cisti e lesioni ossee.
6. Istruzioni post-operatorie
mantenere la compressione con garza per il tempo indicato; non sciacquare energicamente nelle prime 24 ore;
non fumare per almeno 48-72 ore; evitare alcol, cibi caldi e sforzi fisici nelle prime 24-48 ore;
applicare ghiaccio esternamente a intervalli nelle prime ore; assumere i farmaci prescritti secondo le indicazioni;
riprendere una delicata igiene orale dal giorno successivo, evitando la zona della ferita;
contattare lo studio in caso di sanguinamento persistente, dolore ingravescente dopo 2-3 giorni, febbre o gonfiore in aumento;
presentarsi al controllo/rimozione punti nella data concordata.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di aver ricevuto dall''odontoiatra, in modo chiaro e comprensibile, informazioni complete su diagnosi, natura e finalità di l''intervento di estrazione/chirurgia orale sopra indicato, modalità di esecuzione, benefici attesi, rischi e complicanze prevedibili, alternative terapeutiche disponibili e conseguenze dell''eventuale rifiuto del trattamento (art. 1, Legge 219/2017);
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver avuto tempo sufficiente per riflettere prima di sottoscrivere il presente consenso;
di aver fornito informazioni anamnestiche complete e veritiere sul proprio stato di salute;
di essere consapevole che la medicina non è una scienza esatta e che non è possibile garantire con certezza il risultato del trattamento;
di essere consapevole che il piano di trattamento potrà subire modifiche in corso d''opera per esigenze cliniche sopravvenute; ove possibile, ogni variazione significativa sarà preventivamente concordata;
di poter revocare il presente consenso in qualsiasi momento.
☐ ACCONSENTO  ad essere sottoposto/a al trattamento sopra descritto.
☐ NON ACCONSENTO  al trattamento proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ___________________________________________________
Firma: ______________________________________________________
Genitore 2 (Cognome e Nome): ____________________________________________________________
Firma: ______________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: ___________________________
Firma del paziente: _________________________________________', 3)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('implantologia', 'Chirurgia', 'Consenso Implantologia', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO AL TRATTAMENTO IMPLANTOLOGICO
ai sensi della Legge 22 dicembre 2017, n. 219
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Trattamento proposto
Numero di impianti previsti e sedi (elementi n.): _______________________________________
☐  Rialzo del seno mascellare (grande / piccolo rialzo)
☐  Rigenerazione ossea guidata (GBR) / innesto osseo
☐  Carico immediato
☐  Carico differito (protesizzazione dopo osteointegrazione, indicativamente 2-6 mesi)
Tipo di riabilitazione protesica prevista (corona singola, ponte, protesi fissa su impianti, overdenture): ________
 ________________________________________________________________________________________
2. Descrizione del trattamento
L''implantologia consiste nell''inserimento chirurgico, in anestesia locale, di una o più viti in titanio (impianti) nell''osso mascellare o mandibolare, destinate a sostituire le radici di denti mancanti e a sostenere una riabilitazione protesica. Il trattamento si articola in: fase diagnostica (esame clinico, radiografie, eventuale TC cone beam), fase chirurgica, periodo di guarigione/osteointegrazione e fase protesica. In presenza di volume osseo insufficiente possono rendersi necessarie procedure aggiuntive di aumento osseo (innesti, rigenerazione, rialzo del seno mascellare), con tempi e costi ulteriori.
3. Alternative terapeutiche
protesi fissa tradizionale (ponte) con preparazione dei denti adiacenti;
protesi rimovibile parziale o totale;
nessun trattamento, con le conseguenze descritte al punto 5.
4. Rischi, complicanze e limiti del trattamento
Fase chirurgica e post-operatoria:
dolore, gonfiore, ematomi, sanguinamento, infezione del sito chirurgico, deiscenza della ferita;
lesione temporanea o, raramente, permanente del nervo alveolare inferiore o linguale con alterazioni della sensibilità di labbro, mento o lingua (impianti mandibolari posteriori);
perforazione della membrana del seno mascellare, sinusite (impianti mascellari posteriori e rialzo del seno);
danno a denti adiacenti o a strutture anatomiche contigue; rara frattura ossea.
Esito del trattamento:
mancata osteointegrazione con perdita precoce dell''impianto (l''implantologia presenta percentuali di successo elevate, ma non è possibile garantire il risultato nel singolo caso);
perimplantite: infezione dei tessuti attorno all''impianto che può condurre, anche a distanza di anni, a riassorbimento osseo e perdita dell''impianto;
complicanze protesiche: allentamento o frattura di viti, componenti o ceramiche, necessità di riparazioni o rifacimenti nel tempo;
esiti estetici non ottimali (recessioni dei tessuti molli, visibilità di componenti), in particolare in zona estetica;
fattori che riducono significativamente le probabilità di successo: fumo, diabete non compensato, malattia parodontale non trattata, scarsa igiene orale, bruxismo, terapie con bifosfonati/antiriassorbitivi (rischio di osteonecrosi dei mascellari), radioterapia testa-collo.
In caso di perdita dell''impianto, potrà essere valutato un nuovo inserimento dopo adeguata guarigione, oppure una soluzione protesica alternativa.
5. Conseguenze del mancato trattamento
La mancata sostituzione degli elementi dentali persi può comportare: progressivo riassorbimento dell''osso, migrazione e sovraeruzione dei denti contigui e antagonisti, alterazioni della masticazione e dell''occlusione, difficoltà fonetiche ed estetiche.
6. Obblighi di mantenimento
igiene orale domiciliare scrupolosa secondo le istruzioni ricevute;
sedute di igiene professionale e controlli periodici secondo il richiamo programmato (di norma ogni 4-6 mesi);
astensione dal fumo, fortemente raccomandata;
utilizzo del bite notturno, se prescritto per bruxismo.
Il mancato rispetto dei richiami e delle istruzioni di igiene costituisce fattore determinante di insuccesso e può incidere sull''applicabilità di eventuali garanzie sul manufatto protesico.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di aver ricevuto dall''odontoiatra, in modo chiaro e comprensibile, informazioni complete su diagnosi, natura e finalità di il trattamento implantologico e le eventuali procedure di aumento osseo sopra indicate, modalità di esecuzione, benefici attesi, rischi e complicanze prevedibili, alternative terapeutiche disponibili e conseguenze dell''eventuale rifiuto del trattamento (art. 1, Legge 219/2017);
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver avuto tempo sufficiente per riflettere prima di sottoscrivere il presente consenso;
di aver fornito informazioni anamnestiche complete e veritiere sul proprio stato di salute;
di essere consapevole che la medicina non è una scienza esatta e che non è possibile garantire con certezza il risultato del trattamento;
di essere consapevole che il piano di trattamento potrà subire modifiche in corso d''opera per esigenze cliniche sopravvenute; ove possibile, ogni variazione significativa sarà preventivamente concordata;
di poter revocare il presente consenso in qualsiasi momento.
☐ ACCONSENTO  ad essere sottoposto/a al trattamento sopra descritto.
☐ NON ACCONSENTO  al trattamento proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ___________________________________________________
Firma: ______________________________________________________
Genitore 2 (Cognome e Nome): ____________________________________________________________
Firma: ______________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: ___________________________
Firma del paziente: _________________________________________', 4)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('endodonzia', 'Conservativa', 'Consenso Endodonzia (Devitalizzazione)', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO AL TRATTAMENTO ENDODONTICO
(devitalizzazione / ritrattamento canalare) — ai sensi della Legge 22 dicembre 2017, n. 219
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Trattamento proposto
☐  Trattamento endodontico (devitalizzazione) — elemento/i n.: ________________________
☐  Ritrattamento endodontico (rifacimento di cura canalare precedente) — elemento/i n.: ________________________
Motivazione clinica (carie profonda, pulpite, necrosi, lesione periapicale, esigenze protesiche): ________
 ________________________________________________________________________________________
2. Descrizione del trattamento
Il trattamento endodontico consiste nella rimozione della polpa dentale infiammata o infetta, nella detersione, sagomatura e disinfezione dei canali radicolari e nella loro otturazione tridimensionale con materiali idonei. Viene eseguito in anestesia locale, di norma con isolamento del campo tramite diga di gomma, in una o più sedute, con controlli radiografici intraoperatori. Nel ritrattamento si rimuovono inoltre i materiali della precedente otturazione canalare, con complessità e incertezza di risultato maggiori. Al termine, il dente dovrà essere restaurato in modo adeguato (ricostruzione e, ove indicato, corona protesica), poiché l''elemento trattato endodonticamente risulta più fragile e soggetto a frattura.
3. Alternative terapeutiche
estrazione dell''elemento e successiva eventuale sostituzione (impianto, ponte, protesi rimovibile);
nessun trattamento, con le conseguenze descritte al punto 5.
4. Rischi, complicanze e limiti del trattamento
dolore o fastidio post-operatorio per alcuni giorni; possibile riacutizzazione infettiva (flare-up) tra le sedute, gestibile con terapia adeguata;
anatomia canalare complessa: canali calcificati, curvi o accessori possono impedire la completa detersione e otturazione;
frattura di strumenti all''interno dei canali, con eventuale permanenza del frammento (non sempre rimovibile e non necessariamente causa di insuccesso);
perforazioni radicolari o del pavimento della camera pulpare, in particolare nei ritrattamenti;
estrusione oltre apice di materiali o irriganti, con possibile irritazione dei tessuti;
colorazione scura del dente trattato nel tempo;
insuccesso della terapia (persistenza o comparsa di lesione periapicale): il trattamento endodontico presenta percentuali di successo elevate ma non garantibili nel singolo caso; in caso di insuccesso possono rendersi necessari ritrattamento, chirurgia endodontica (apicectomia) o estrazione;
frattura del dente trattato, anche a distanza di tempo, soprattutto se non protetto da adeguato restauro.
5. Conseguenze del mancato trattamento
La mancata cura di un dente con polpa infiammata o necrotica comporta la persistenza o l''aggravamento dell''infezione, con dolore, ascessi, granulomi, cisti, riassorbimento osseo e, nei casi più gravi, diffusione dell''infezione ai tessuti circostanti; l''unica alternativa diviene l''estrazione.
6. Indicazioni successive
evitare di masticare cibi duri sul dente trattato fino al restauro definitivo;
completare il restauro definitivo (ricostruzione/corona) nei tempi indicati dall''odontoiatra;
presentarsi ai controlli clinici e radiografici periodici programmati.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di aver ricevuto dall''odontoiatra, in modo chiaro e comprensibile, informazioni complete su diagnosi, natura e finalità di il trattamento endodontico sopra indicato, modalità di esecuzione, benefici attesi, rischi e complicanze prevedibili, alternative terapeutiche disponibili e conseguenze dell''eventuale rifiuto del trattamento (art. 1, Legge 219/2017);
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver avuto tempo sufficiente per riflettere prima di sottoscrivere il presente consenso;
di aver fornito informazioni anamnestiche complete e veritiere sul proprio stato di salute;
di essere consapevole che la medicina non è una scienza esatta e che non è possibile garantire con certezza il risultato del trattamento;
di essere consapevole che il piano di trattamento potrà subire modifiche in corso d''opera per esigenze cliniche sopravvenute; ove possibile, ogni variazione significativa sarà preventivamente concordata;
di poter revocare il presente consenso in qualsiasi momento.
☐ ACCONSENTO  ad essere sottoposto/a al trattamento sopra descritto.
☐ NON ACCONSENTO  al trattamento proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ___________________________________________________
Firma: ______________________________________________________
Genitore 2 (Cognome e Nome): ____________________________________________________________
Firma: ______________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: ___________________________
Firma del paziente: _________________________________________', 5)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('protesi', 'Protesi', 'Consenso Protesi Dentaria', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO AL TRATTAMENTO PROTESICO
protesi fissa e protesi rimovibile — ai sensi della Legge 22 dicembre 2017, n. 219
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Trattamento proposto
☐  Corona singola — elemento/i n.: ________________________
☐  Ponte — elementi n.: ________________________
☐  Intarsio / faccetta — elemento/i n.: ________________________
☐  Protesi parziale rimovibile (scheletrato)
☐  Protesi totale rimovibile
☐  Protesi su impianti (vedere anche consenso implantologico)
Materiali previsti (metallo-ceramica, zirconia, disilicato, resina, ecc.): ______________
2. Descrizione del trattamento
La riabilitazione protesica sostituisce o ricopre elementi dentali compromessi o mancanti. La protesi fissa richiede la preparazione (limatura) dei denti pilastro, la rilevazione di impronte o scansioni digitali, l''applicazione di manufatti provvisori e la cementazione dei manufatti definitivi realizzati da laboratorio odontotecnico, che rilascia la dichiarazione di conformità del dispositivo su misura ai sensi del Regolamento (UE) 2017/745. La protesi rimovibile viene realizzata tramite impronte e prove successive e può richiedere ribasature e adattamenti nel tempo.
3. Alternative terapeutiche
Le alternative dipendono dal caso clinico e comprendono: restauri conservativi diretti ove possibile, implantologia, diverse tipologie di protesi (fissa/rimovibile), o il mancato trattamento con le conseguenze indicate al punto 5. Le opzioni applicabili al caso specifico, con relativi vantaggi, limiti e costi, sono state illustrate.
4. Rischi, complicanze e limiti del trattamento
Protesi fissa:
la preparazione del dente vitale può causare sensibilità transitoria o, in una percentuale di casi, infiammazione irreversibile della polpa con successiva necessità di devitalizzazione (anche a distanza di tempo);
decementazione, infiltrazione ai margini, carie secondaria dei pilastri;
scheggiatura o frattura del rivestimento ceramico;
recessioni gengivali con esposizione del margine protesico ed esiti estetici non ottimali;
possibile necessità di rifacimento del manufatto nel tempo: ogni protesi ha una durata limitata, influenzata da igiene, carico masticatorio, bruxismo e controlli periodici.
Protesi rimovibile:
periodo di adattamento con possibile fastidio, difficoltà fonetiche e masticatorie iniziali, aumento della salivazione;
zone di compressione e decubiti, che richiedono ritocchi;
progressiva perdita di stabilità per il fisiologico riassorbimento osseo, con necessità di ribasature periodiche o rifacimento;
sollecitazione dei denti di ancoraggio, che nel tempo possono subire mobilità o carie;
possibile frattura della protesi o dei ganci.
5. Conseguenze del mancato trattamento
Il mancato trattamento può comportare: frattura o perdita degli elementi compromessi, migrazioni dentali, alterazioni dell''occlusione e della masticazione, sovraccarico degli elementi residui, peggioramento estetico e fonetico, con successive riabilitazioni più complesse e costose.
6. Obblighi di mantenimento
igiene orale domiciliare accurata, incluse le tecniche specifiche per manufatti protesici (scovolini, filo con passafilo, pulizia della protesi rimovibile);
controlli periodici e sedute di igiene professionale secondo il programma indicato;
utilizzo del bite notturno, se prescritto;
segnalazione tempestiva di decementazioni, fratture, dolore o instabilità.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di aver ricevuto dall''odontoiatra, in modo chiaro e comprensibile, informazioni complete su diagnosi, natura e finalità di il trattamento protesico sopra indicato, modalità di esecuzione, benefici attesi, rischi e complicanze prevedibili, alternative terapeutiche disponibili e conseguenze dell''eventuale rifiuto del trattamento (art. 1, Legge 219/2017);
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver avuto tempo sufficiente per riflettere prima di sottoscrivere il presente consenso;
di aver fornito informazioni anamnestiche complete e veritiere sul proprio stato di salute;
di essere consapevole che la medicina non è una scienza esatta e che non è possibile garantire con certezza il risultato del trattamento;
di essere consapevole che il piano di trattamento potrà subire modifiche in corso d''opera per esigenze cliniche sopravvenute; ove possibile, ogni variazione significativa sarà preventivamente concordata;
di poter revocare il presente consenso in qualsiasi momento.
☐ ACCONSENTO  ad essere sottoposto/a al trattamento sopra descritto.
☐ NON ACCONSENTO  al trattamento proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ___________________________________________________
Firma: ______________________________________________________
Genitore 2 (Cognome e Nome): ____________________________________________________________
Firma: ______________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: ___________________________
Firma del paziente: _________________________________________', 6)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('ortodonzia', 'Ortodonzia', 'Consenso Ortodonzia', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO AL TRATTAMENTO ORTODONTICO
apparecchiature fisse, rimovibili e allineatori trasparenti — ai sensi della Legge 22 dicembre 2017, n. 219
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Trattamento proposto
☐  Terapia ortodontica fissa (multibracket)
☐  Terapia con allineatori trasparenti
☐  Terapia ortodontica intercettiva / apparecchiatura rimovibile o funzionale
☐  Estrazioni a fini ortodontici previste — elementi n.: ________________________
☐  Dispositivi ausiliari previsti (miniviti, trazione extraorale, elastici intermascellari): ______________________
Diagnosi ortodontica: ___________________________________________________________________
 ________________________________________________________________________________________
Durata stimata del trattamento (indicativa): __________________________
2. Descrizione del trattamento
Il trattamento ortodontico corregge le malposizioni dentali e/o le anomalie dei rapporti tra le arcate mediante l''applicazione di forze controllate. La diagnosi si basa su esame clinico, fotografie, modelli o scansioni e radiografie (ortopantomografia, teleradiografia). La durata indicata è una stima: la risposta biologica individuale, la crescita e la collaborazione del paziente possono allungare o modificare i tempi. Al termine della fase attiva è indispensabile una fase di contenzione (apparecchi fissi o rimovibili) per stabilizzare il risultato.
3. Alternative terapeutiche
Le alternative dipendono dal caso: diverse tipologie di apparecchiature, compromessi terapeutici con obiettivi più limitati, trattamento ortodontico-chirurgico nei casi scheletrici severi, o il mancato trattamento con le conseguenze indicate al punto 5.
4. Rischi, complicanze e limiti del trattamento
fastidio o dolenzia nei giorni successivi alle attivazioni; irritazioni di guance e labbra; difficoltà fonetiche transitorie (soprattutto con apparecchi rimovibili e allineatori);
decalcificazioni dello smalto (macchie bianche), carie e infiammazione gengivale in caso di igiene orale inadeguata durante la terapia;
riassorbimento radicolare: un accorciamento lieve delle radici è frequente e generalmente privo di conseguenze; in rari casi può essere marcato e richiedere la modifica o l''interruzione della terapia;
possibile perdita di vitalità di elementi già compromessi da traumi o carie profonde;
problemi all''articolazione temporo-mandibolare: possono manifestarsi durante la terapia, senza che sia dimostrato un rapporto causale diretto con il trattamento ortodontico;
distacco di attacchi o bande, rottura di fili con possibili piccole lesioni; ingestione o inalazione accidentale di piccole parti (evento eccezionale);
recidiva: i denti tendono naturalmente a muoversi per tutta la vita; senza un uso corretto e protratto della contenzione, il risultato può in parte perdersi;
con allineatori: il risultato dipende in modo determinante dal numero di ore di utilizzo quotidiano (di norma 22 ore/die); un uso insufficiente compromette l''esito e può richiedere il passaggio ad apparecchiature fisse o la ripianificazione del caso;
possibile necessità di ridefinire il piano in corso di trattamento (es. estrazioni non inizialmente previste, stripping interprossimale, fasi aggiuntive di allineatori).
5. Conseguenze del mancato trattamento
Il mancato trattamento può comportare la persistenza o l''aggravamento della malocclusione: affollamento con maggiore difficoltà di igiene, usura dentale anomala, traumi occlusali, problematiche estetiche e funzionali, maggiore complessità di eventuali future riabilitazioni.
6. Obblighi di collaborazione del paziente
igiene orale domiciliare rigorosa e sedute di igiene professionale periodiche durante tutta la terapia;
rispetto degli appuntamenti di controllo e attivazione;
utilizzo di elastici, apparecchi rimovibili o allineatori secondo le ore prescritte;
limitazione di cibi duri, appiccicosi e zuccherati; astensione da abitudini dannose;
utilizzo della contenzione secondo le indicazioni, anche a lungo termine, e partecipazione ai controlli post-trattamento;
segnalazione tempestiva di rotture o distacchi dell''apparecchiatura.
La mancata collaborazione del paziente costituisce la principale causa di allungamento dei tempi, risultati parziali o insuccesso della terapia.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di aver ricevuto dall''odontoiatra, in modo chiaro e comprensibile, informazioni complete su diagnosi, natura e finalità di il trattamento ortodontico sopra indicato, modalità di esecuzione, benefici attesi, rischi e complicanze prevedibili, alternative terapeutiche disponibili e conseguenze dell''eventuale rifiuto del trattamento (art. 1, Legge 219/2017);
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver avuto tempo sufficiente per riflettere prima di sottoscrivere il presente consenso;
di aver fornito informazioni anamnestiche complete e veritiere sul proprio stato di salute;
di essere consapevole che la medicina non è una scienza esatta e che non è possibile garantire con certezza il risultato del trattamento;
di essere consapevole che il piano di trattamento potrà subire modifiche in corso d''opera per esigenze cliniche sopravvenute; ove possibile, ogni variazione significativa sarà preventivamente concordata;
di poter revocare il presente consenso in qualsiasi momento.
☐ ACCONSENTO  ad essere sottoposto/a al trattamento sopra descritto.
☐ NON ACCONSENTO  al trattamento proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ___________________________________________________
Firma: ______________________________________________________
Genitore 2 (Cognome e Nome): ____________________________________________________________
Firma: ______________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: ___________________________
Firma del paziente: _________________________________________', 7)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('parodontologia', 'Parodontologia', 'Consenso Parodontologia', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO ALLA TERAPIA PARODONTALE
terapia non chirurgica, chirurgica e di mantenimento — ai sensi della Legge 22 dicembre 2017, n. 219
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Diagnosi e trattamento proposto
Diagnosi parodontale (es. parodontite — stadio e grado, gengivite): _____________________
 ________________________________________________________________________________________
☐  Terapia parodontale non chirurgica (strumentazione sopra e sottogengivale / levigatura radicolare)
☐  Rivalutazione parodontale a distanza di 6-12 settimane
☐  Terapia parodontale chirurgica (resettiva / rigenerativa) — sedi: ________________________
☐  Chirurgia mucogengivale (copertura recessioni, innesti) — sedi: ________________________
☐  Terapia parodontale di supporto (mantenimento) — richiamo ogni ______ mesi
2. Descrizione del trattamento
La parodontite è una malattia infettivo-infiammatoria cronica che distrugge i tessuti di sostegno dei denti (gengiva e osso) e rappresenta una delle principali cause di perdita degli elementi dentali. La terapia si articola per fasi: istruzione e motivazione all''igiene domiciliare, strumentazione professionale sopra e sottogengivale in una o più sedute (in anestesia locale ove necessario), rivalutazione e, nei siti che non rispondono, eventuale terapia chirurgica. La parodontite è una malattia controllabile ma non guaribile in senso definitivo: il risultato si mantiene solo con una terapia di supporto periodica per tutta la vita.
3. Alternative terapeutiche
Non esistono alternative efficaci alla rimozione professionale dei depositi batterici associata a un''igiene domiciliare adeguata. L''alternativa al trattamento è la progressione della malattia, con le conseguenze indicate al punto 5. Nei casi avanzati, l''alternativa alla terapia può essere l''estrazione degli elementi compromessi e la successiva riabilitazione.
4. Rischi, complicanze e limiti del trattamento
sensibilità dentinale al freddo, transitoria ma talvolta persistente, dopo la strumentazione;
retrazione delle gengive con allungamento apparente dei denti, comparsa di spazi scuri interdentali ed eventuali inestetismi: è una conseguenza attesa della guarigione e della riduzione del gonfiore, non un danno da trattamento;
mobilità transitoria degli elementi trattati; sanguinamento e fastidio post-operatorio;
dopo chirurgia: gonfiore, ematoma, dolore, esposizione radicolare, esiti estetici non prevedibili con certezza; nelle procedure rigenerative il risultato biologico non è garantibile;
risposta alla terapia ridotta o imprevedibile nei fumatori e nei pazienti con diabete non compensato;
possibile perdita, nonostante la terapia, degli elementi con prognosi già gravemente compromessa;
recidiva della malattia in caso di igiene domiciliare insufficiente o mancata adesione ai richiami di mantenimento.
5. Conseguenze del mancato trattamento
La parodontite non trattata progredisce con riassorbimento osseo, mobilità crescente, ascessi, migrazioni dentali e perdita degli elementi. La letteratura scientifica associa inoltre la parodontite non controllata a effetti negativi sulla salute generale (in particolare controllo glicemico nel diabete e rischio cardiovascolare).
6. Obblighi di collaborazione del paziente
igiene orale domiciliare quotidiana con le tecniche e gli strumenti indicati (spazzolino, scovolini, filo);
adesione al programma di terapia di supporto (di norma ogni 3-4 mesi nei pazienti parodontali);
riduzione o abbandono del fumo, fortemente raccomandati;
controllo delle patologie sistemiche concomitanti (in particolare diabete) con il proprio medico.
La mancata adesione ai richiami di mantenimento è la principale causa documentata di recidiva e perdita di elementi dentali nel paziente parodontale.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di aver ricevuto dall''odontoiatra, in modo chiaro e comprensibile, informazioni complete su diagnosi, natura e finalità di la terapia parodontale sopra indicata, modalità di esecuzione, benefici attesi, rischi e complicanze prevedibili, alternative terapeutiche disponibili e conseguenze dell''eventuale rifiuto del trattamento (art. 1, Legge 219/2017);
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver avuto tempo sufficiente per riflettere prima di sottoscrivere il presente consenso;
di aver fornito informazioni anamnestiche complete e veritiere sul proprio stato di salute;
di essere consapevole che la medicina non è una scienza esatta e che non è possibile garantire con certezza il risultato del trattamento;
di essere consapevole che il piano di trattamento potrà subire modifiche in corso d''opera per esigenze cliniche sopravvenute; ove possibile, ogni variazione significativa sarà preventivamente concordata;
di poter revocare il presente consenso in qualsiasi momento.
☐ ACCONSENTO  ad essere sottoposto/a al trattamento sopra descritto.
☐ NON ACCONSENTO  al trattamento proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ___________________________________________________
Firma: ______________________________________________________
Genitore 2 (Cognome e Nome): ____________________________________________________________
Firma: ______________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: ___________________________
Firma del paziente: _________________________________________', 8)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('anestesia_locale', 'Anestesia', 'Consenso Anestesia Locale', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO ALL''ANESTESIA LOCALE IN ODONTOIATRIA
ai sensi della Legge 22 dicembre 2017, n. 219 — valido per l''intero piano di cura, salvo revoca o variazioni anamnestiche
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Descrizione del trattamento
L''anestesia locale consente di eseguire le cure odontoiatriche senza dolore, mediante iniezione di un farmaco anestetico (es. articaina, lidocaina, mepivacaina), di norma associato a un vasocostrittore (adrenalina) che ne prolunga l''effetto e riduce il sanguinamento. Le tecniche impiegate comprendono l''anestesia plessica (in prossimità del dente) e l''anestesia tronculare (del nervo alveolare inferiore, per i settori posteriori mandibolari). L''effetto ha durata variabile da una a diverse ore. La scelta del farmaco e della tecnica è effettuata dall''odontoiatra sulla base dell''anamnesi e del tipo di intervento; per questo è indispensabile che la scheda anamnestica sia completa e aggiornata (patologie cardiache, ipertensione, allergie, farmaci assunti, gravidanza).
2. Rischi e complicanze possibili
dolore, bruciore o fastidio nella sede di iniezione; ematoma locale;
reazioni vaso-vagali (pallore, sudorazione, sensazione di svenimento), in genere transitorie e legate all''emotività;
palpitazioni e senso di batticuore di breve durata, legati al vasocostrittore;
limitazione transitoria dell''apertura della bocca (trisma) dopo anestesia tronculare;
morsicatura involontaria di labbra, guance o lingua durante la persistenza dell''effetto anestetico (rischio particolarmente rilevante nei bambini);
alterazioni della sensibilità (parestesie) di labbro, mento o lingua, quasi sempre transitorie; in casi rari possono essere di lunga durata o permanenti, in particolare dopo anestesia tronculare;
reazioni allergiche agli anestetici locali o ai loro conservanti: rare, nella maggior parte dei casi lievi (eruzioni cutanee), eccezionalmente gravi (reazione anafilattica);
reazioni tossiche da assorbimento sistemico: eccezionali alle dosi utilizzate in odontoiatria;
inefficacia parziale dell''anestesia in presenza di infezione acuta o varianti anatomiche, con necessità di dosi aggiuntive o rinvio della cura.
3. Alternative
Non esistono alternative equivalenti all''anestesia locale per il controllo del dolore nella maggior parte delle cure odontoiatriche. Eseguire i trattamenti senza anestesia è possibile solo per procedure minori e comporta dolore; per pazienti particolarmente ansiosi o non collaboranti possono essere valutate tecniche di sedazione, oggetto di consenso separato.
4. Raccomandazioni per il paziente
segnalare prima di ogni seduta variazioni di salute, nuovi farmaci, gravidanza o precedenti reazioni ad anestetici;
non assumere cibi fino alla completa scomparsa dell''effetto anestetico, per evitare morsicature (sorvegliare i bambini);
segnalare immediatamente malessere, prurito, difficoltà respiratorie o gonfiore durante o dopo la seduta;
riferire allo studio alterazioni della sensibilità che persistano oltre le ore attese.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di aver ricevuto dall''odontoiatra, in modo chiaro e comprensibile, informazioni complete su diagnosi, natura e finalità di l''anestesia locale necessaria all''esecuzione delle cure odontoiatriche programmate, modalità di esecuzione, benefici attesi, rischi e complicanze prevedibili, alternative terapeutiche disponibili e conseguenze dell''eventuale rifiuto del trattamento (art. 1, Legge 219/2017);
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver avuto tempo sufficiente per riflettere prima di sottoscrivere il presente consenso;
di aver fornito informazioni anamnestiche complete e veritiere sul proprio stato di salute;
di essere consapevole che la medicina non è una scienza esatta e che non è possibile garantire con certezza il risultato del trattamento;
di essere consapevole che il piano di trattamento potrà subire modifiche in corso d''opera per esigenze cliniche sopravvenute; ove possibile, ogni variazione significativa sarà preventivamente concordata;
di poter revocare il presente consenso in qualsiasi momento.
☐ ACCONSENTO  ad essere sottoposto/a al trattamento sopra descritto.
☐ NON ACCONSENTO  al trattamento proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ___________________________________________________
Firma: ______________________________________________________
Genitore 2 (Cognome e Nome): ____________________________________________________________
Firma: ______________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: ___________________________
Firma del paziente: _________________________________________', 9)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('pedodonzia_minori', 'Pedodonzia', 'Consenso Pedodonzia — Pazienti Minorenni', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO ALLE CURE ODONTOIATRICHE DEL PAZIENTE MINORENNE
(pedodonzia) — ai sensi dell''art. 3 della Legge 22 dicembre 2017, n. 219 e degli artt. 316 e ss. c.c.
Dati del minore
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Esercenti la responsabilità genitoriale / tutore
Genitore 1 — Cognome e Nome: ____________________________________________________________
Documento e recapito: ___________________________________________________________________
Genitore 2 — Cognome e Nome: ____________________________________________________________
Documento e recapito: ___________________________________________________________________
1. Trattamenti proposti
☐  Visita, igiene orale professionale e applicazione topica di fluoro
☐  Sigillature dei solchi — elementi n.: ________________________
☐  Otturazioni su denti decidui e/o permanenti — elementi n.: ________________________
☐  Terapia della polpa su denti decidui (pulpotomia / pulpectomia) — elementi n.: ________________
☐  Estrazione di denti decidui — elementi n.: ________________________
☐  Mantenitore di spazio
☐  Radiografie endorali / ortopantomografia, se necessarie ai fini diagnostici
☐  Altro: ______________________________________________________
2. Informazioni sulle cure del paziente in età evolutiva
La cura dei denti decidui ("da latte") è importante: la loro perdita precoce o le infezioni non trattate possono danneggiare i denti permanenti in formazione, compromettere lo spazio in arcata, la masticazione e la fonazione. Le sedute sono condotte con tecniche di approccio comportamentale graduale (es. tell-show-do), adattando tempi e modalità all''età e alla collaborazione del bambino; per questo il piano di cura può richiedere più appuntamenti o essere modulato in corso d''opera. L''anestesia locale, ove necessaria, è oggetto delle informazioni riportate nel relativo modulo.
3. Rischi e limiti specifici
collaborazione limitata del bambino: alcune sedute possono dover essere interrotte, rinviate o riprogrammate; nei casi non gestibili in studio può essere proposta la sedazione o l''invio a struttura idonea;
morsicatura di labbra o guance dopo anestesia locale, per il persistere dell''effetto: è necessaria la sorveglianza del genitore fino alla scomparsa dell''anestesia;
possibile insuccesso delle terapie della polpa sui decidui, con successiva necessità di estrazione;
caduta o frattura di otturazioni e sigillature, che richiedono controlli periodici ed eventuali rifacimenti;
esfoliazione naturale dei decidui trattati, che può rendere temporaneo il beneficio delle cure eseguite;
rischi generali delle singole procedure (otturazioni, estrazioni), analoghi a quelli illustrati per il paziente adulto e discussi in sede di colloquio.
4. Conseguenze del mancato trattamento
Il mancato trattamento delle patologie diagnosticate può comportare dolore, ascessi e infezioni con possibile danno ai permanenti in formazione, perdita precoce di spazio con future malocclusioni, difficoltà masticatorie e maggiore complessità delle cure successive.
5. Obblighi di collaborazione della famiglia
supervisione quotidiana dell''igiene orale del minore e controllo del consumo di zuccheri;
rispetto degli appuntamenti programmati e dei controlli periodici;
sorveglianza del bambino dopo le sedute con anestesia locale;
comunicazione tempestiva di variazioni dello stato di salute e delle terapie farmacologiche del minore.
Dichiarazione e consenso degli esercenti la responsabilità genitoriale
I sottoscritti dichiarano di aver ricevuto informazioni chiare e complete su diagnosi, trattamenti proposti, benefici, rischi, alternative e conseguenze del mancato trattamento; di aver potuto porre domande ricevendo risposte esaurienti; di essere consapevoli che la volontà del minore è tenuta in considerazione in relazione alla sua età e maturità (art. 3, L. 219/2017); di poter revocare il consenso in qualsiasi momento.
☐ ACCONSENTIAMO  alle cure sopra indicate per il minore.
☐ NON ACCONSENTIAMO  alle cure proposte, informati delle possibili conseguenze del rifiuto.
Firma Genitore 1 / Tutore: ____________________________________________
Firma Genitore 2: _____________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso, e si impegna a informarlo.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: ___________________________
Firma del paziente: _________________________________________', 10)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('dissenso_rifiuto_cure', 'Dissenso', 'Dissenso Informato — Rifiuto delle Cure', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
DICHIARAZIONE DI RIFIUTO INFORMATO DELLE CURE
(dissenso informato) — ai sensi dell''art. 1, commi 5 e 6, della Legge 22 dicembre 2017, n. 219
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Trattamento proposto e rifiutato
Diagnosi: _______________________________________________________________________________
 ________________________________________________________________________________________
Trattamento/i proposto/i dall''odontoiatra: ______________________________________________
 ________________________________________________________________________________________
☐  Rifiuto totale del trattamento proposto
☐  Rifiuto parziale — il paziente rifiuta: ______________________________________________
☐  Interruzione di un trattamento già iniziato
Eventuale trattamento alternativo scelto dal paziente (se presente): ____________________
2. Conseguenze illustrate al paziente
L''odontoiatra ha illustrato al paziente, in modo chiaro e comprensibile, le conseguenze prevedibili del rifiuto o dell''interruzione del trattamento, tra cui in particolare:
 ________________________________________________________________________________________
 ________________________________________________________________________________________
 ________________________________________________________________________________________
A titolo generale, il mancato trattamento delle patologie odontoiatriche diagnosticate può comportare: progressione di carie e malattia parodontale, dolore, infezioni e ascessi anche con complicanze sistemiche, perdita di elementi dentali, aggravamento dei costi e della complessità delle cure future.
3. Dichiarazione del paziente
dichiaro di aver ricevuto informazioni complete e comprensibili sulla mia condizione clinica, sul trattamento proposto, sulle alternative e sulle conseguenze prevedibili del rifiuto;
dichiaro di aver potuto porre domande e di aver ricevuto risposte esaurienti;
consapevolmente e liberamente RIFIUTO il trattamento sopra indicato, assumendomi ogni conseguenza derivante da tale decisione;
sono consapevole che potrò in qualsiasi momento modificare la presente decisione e richiedere il trattamento, compatibilmente con l''evoluzione clinica nel frattempo intervenuta;
sollevo l''odontoiatra e lo studio da ogni responsabilità per le conseguenze derivanti dal rifiuto qui documentato, fermo restando il diritto a ricevere le altre cure.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Eventuale rifiuto di sottoscrizione
Il paziente, pur informato come sopra, rifiuta anche di sottoscrivere la presente dichiarazione. Se ne dà atto in presenza del seguente testimone (art. 1, comma 4, L. 219/2017: la volontà è documentata nelle forme consentite dalle condizioni del paziente):
Testimone (Cognome, Nome, qualifica): ___________________________________________________
Firma del testimone: __________________________________________________
Firma dell''odontoiatra: _______________________________________________
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ___________________________________________________
Firma: ______________________________________________________
Genitore 2 (Cognome e Nome): ____________________________________________________________
Firma: ______________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.', 11)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('sbiancamento', 'Estetica', 'Consenso Sbiancamento Dentale', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO ALLO SBIANCAMENTO DENTALE
professionale in studio e/o domiciliare con mascherine — ai sensi della Legge 219/2017 e del Regolamento (CE) 1223/2009 come modificato dalla Direttiva 2011/84/UE
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Trattamento proposto
☐  Sbiancamento professionale in studio — n. sedute previste: ________
☐  Sbiancamento domiciliare con mascherine individuali — durata prevista: ________
☐  Trattamento combinato (studio + domiciliare)
☐  Sbiancamento del dente singolo devitalizzato (tecnica interna) — elemento n.: ________
Prodotto e concentrazione utilizzati: ___________________________________________________
2. Descrizione del trattamento e quadro normativo
Lo sbiancamento dentale schiarisce il colore dei denti mediante gel a base di perossido di idrogeno o di carbammide. Ai sensi della normativa europea sui prodotti cosmetici (Reg. CE 1223/2009, come modificato dalla Direttiva 2011/84/UE), i prodotti contenenti perossido di idrogeno tra 0,1% e 6% (presente o liberato) possono essere utilizzati solo previa visita odontoiatrica, con primo ciclo di applicazione eseguito dall''odontoiatra o sotto la sua diretta supervisione, e non possono essere impiegati su pazienti di età inferiore a 18 anni. Prima del trattamento è necessaria la valutazione clinica di carie, restauri infiltrati, lesioni cervicali e stato gengivale.
3. Alternative terapeutiche
Igiene professionale con rimozione delle pigmentazioni superficiali; restauri estetici (faccette, corone) nei casi di discromie non responsive; nessun trattamento, trattandosi di procedura elettiva a finalità estetica.
4. Rischi, limiti e complicanze
sensibilità dentale al freddo durante e dopo il trattamento: frequente, in genere transitoria (ore o giorni);
irritazione gengivale o delle mucose per contatto con il gel, in genere reversibile;
risultato non garantibile né prevedibile con esattezza: la risposta dipende dalla natura della discromia (le pigmentazioni da tetracicline e le discromie grigie rispondono poco);
otturazioni, corone e faccette NON si schiariscono: dopo lo sbiancamento potrebbero risultare visibilmente più scure e richiedere la sostituzione a spese del paziente;
recidiva del colore nel tempo (mesi o anni), influenzata da fumo, caffè, tè, vino rosso e pigmenti alimentari; possibili richiami periodici;
nello sbiancamento domiciliare il risultato dipende dalla costanza di utilizzo delle mascherine secondo le istruzioni;
nello sbiancamento interno del dente devitalizzato: possibile riassorbimento cervicale della radice (raro), risultato parziale o recidiva;
controindicazioni: gravidanza e allattamento (in via prudenziale), minori di 18 anni, patologie del cavo orale non trattate.
5. Raccomandazioni
nei giorni successivi alle sedute, limitare cibi e bevande pigmentanti e il fumo ("dieta bianca" per 48 ore);
utilizzare i prodotti desensibilizzanti eventualmente prescritti;
seguire scrupolosamente tempi e modalità d''uso delle mascherine domiciliari, senza superare le dosi indicate;
sospendere l''applicazione e contattare lo studio in caso di sensibilità intensa o irritazione delle gengive.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di aver ricevuto dall''odontoiatra, in modo chiaro e comprensibile, informazioni complete su diagnosi, natura e finalità di il trattamento di sbiancamento dentale sopra indicato, di natura elettiva ed estetica, modalità di esecuzione, benefici attesi, rischi e complicanze prevedibili, alternative terapeutiche disponibili e conseguenze dell''eventuale rifiuto del trattamento (art. 1, Legge 219/2017);
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver avuto tempo sufficiente per riflettere prima di sottoscrivere il presente consenso;
di aver fornito informazioni anamnestiche complete e veritiere sul proprio stato di salute;
di essere consapevole che la medicina non è una scienza esatta e che non è possibile garantire con certezza il risultato del trattamento;
di essere consapevole che il piano di trattamento potrà subire modifiche in corso d''opera per esigenze cliniche sopravvenute; ove possibile, ogni variazione significativa sarà preventivamente concordata;
di poter revocare il presente consenso in qualsiasi momento.
☐ ACCONSENTO  ad essere sottoposto/a al trattamento sopra descritto.
☐ NON ACCONSENTO  al trattamento proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: ___________________________
Firma del paziente: _________________________________________', 12)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('sedazione_protossido', 'Sedazione', 'Consenso Sedazione Cosciente con Protossido d''Azoto', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO ALLA SEDAZIONE COSCIENTE CON PROTOSSIDO D''AZOTO
analgesia sedativa inalatoria con miscela protossido d''azoto/ossigeno — ai sensi della Legge 219/2017
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Descrizione del trattamento
La sedazione cosciente inalatoria consiste nella somministrazione, attraverso una mascherina nasale, di una miscela di protossido d''azoto e ossigeno, titolata individualmente dall''odontoiatra. Induce uno stato di rilassamento e riduzione dell''ansia mantenendo il paziente cosciente, collaborante e con i riflessi protettivi integri. Non sostituisce l''anestesia locale, che resta necessaria per il controllo del dolore. Al termine della seduta viene somministrato ossigeno puro per alcuni minuti; l''effetto si esaurisce rapidamente e in modo pressoché completo. La tecnica è particolarmente indicata per pazienti ansiosi o fobici, con riflesso del vomito accentuato, e in pedodonzia.
2. Controindicazioni — da segnalare prima della seduta
ostruzione nasale o respiratoria (raffreddore, sinusite acuta) e impossibilità di respirare con il naso;
broncopneumopatia cronica ostruttiva severa e insufficienza respiratoria;
primo trimestre di gravidanza;
recenti interventi all''orecchio medio o all''occhio con impiego di gas, pneumotorace, occlusione intestinale;
carenza nota di vitamina B12 o alterazioni del suo metabolismo;
gravi disturbi psichiatrici, stato di intossicazione da alcol o sostanze;
scarsa collaborazione tale da impedire il mantenimento della mascherina nasale.
3. Rischi ed effetti collaterali
nausea e, raramente, vomito (più frequenti dopo pasti abbondanti: si raccomanda un pasto leggero, evitando cibi pesanti nelle 2-3 ore precedenti);
vertigini, cefalea, sudorazione, sensazione di formicolio, sonnolenza transitoria;
eccitazione paradossa o disforia (raro), che comporta l''interruzione della somministrazione;
efficacia variabile individuale: in una quota di pazienti l''effetto ansiolitico può risultare insufficiente;
la tecnica presenta un profilo di sicurezza elevato; gli effetti si risolvono in pochi minuti dalla sospensione con ossigenazione finale.
4. Alternative
Trattamento senza sedazione con sole tecniche comportamentali; premedicazione farmacologica ansiolitica per via orale (su prescrizione e con diverse avvertenze); sedazione endovenosa o anestesia generale in ambiente idoneo, per i casi non gestibili in studio.
5. Raccomandazioni post-seduta
attendere in studio fino al completo recupero, valutato dall''odontoiatra;
per i pazienti adulti è prudente evitare la guida di veicoli nelle ore immediatamente successive se residuano sonnolenza o vertigini; per i minori è richiesto l''accompagnamento;
segnalare allo studio eventuali disturbi persistenti dopo la seduta.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di aver ricevuto dall''odontoiatra, in modo chiaro e comprensibile, informazioni complete su diagnosi, natura e finalità di la sedazione cosciente inalatoria con protossido d''azoto/ossigeno, in associazione alle cure programmate, modalità di esecuzione, benefici attesi, rischi e complicanze prevedibili, alternative terapeutiche disponibili e conseguenze dell''eventuale rifiuto del trattamento (art. 1, Legge 219/2017);
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver avuto tempo sufficiente per riflettere prima di sottoscrivere il presente consenso;
di aver fornito informazioni anamnestiche complete e veritiere sul proprio stato di salute;
di essere consapevole che la medicina non è una scienza esatta e che non è possibile garantire con certezza il risultato del trattamento;
di essere consapevole che il piano di trattamento potrà subire modifiche in corso d''opera per esigenze cliniche sopravvenute; ove possibile, ogni variazione significativa sarà preventivamente concordata;
di poter revocare il presente consenso in qualsiasi momento.
☐ ACCONSENTO  ad essere sottoposto/a al trattamento sopra descritto.
☐ NON ACCONSENTO  al trattamento proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ___________________________________________________
Firma: ______________________________________________________
Genitore 2 (Cognome e Nome): ____________________________________________________________
Firma: ______________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: ___________________________
Firma del paziente: _________________________________________', 13)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('liberatoria_foto_video', 'Privacy/Marketing', 'Liberatoria per Fotografie e Riprese Video', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO E LIBERATORIA PER FOTOGRAFIE E RIPRESE VIDEO
ai sensi degli artt. 6 e 9 GDPR, dell''art. 10 c.c. e degli artt. 96-97 della Legge 633/1941 (diritto d''autore)
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Finalità della documentazione fotografica e video
Le immagini del cavo orale e del volto possono essere acquisite per finalità diverse, con regimi giuridici distinti:
a) Documentazione clinica: fotografie e video acquisiti a fini diagnostici, di pianificazione, di comunicazione con il laboratorio e di documentazione del trattamento. Rientrano nella finalità di cura (art. 9, par. 2, lett. h) GDPR) e sono conservati nella documentazione sanitaria del paziente;
b) Finalità scientifiche e didattiche in forma anonima: utilizzo di immagini prive di elementi identificativi (volto oscurato, nessun dato associato) in corsi, congressi, pubblicazioni;
c) Finalità divulgative e promozionali con paziente riconoscibile: pubblicazione di immagini del volto o comunque identificabili sui canali dello studio (sito web, Instagram, Facebook, materiale informativo), casi clinici "prima e dopo" riconoscibili.
2. Condizioni per l''utilizzo con paziente riconoscibile
il consenso è libero, facoltativo e specifico per ciascun canale: il rifiuto non incide in alcun modo sull''accesso alle cure;
l''utilizzo avviene a titolo gratuito, senza corrispettivo presente o futuro, in contesti decorosi e non lesivi della dignità della persona (art. 97 L. 633/1941);
le immagini non saranno cedute a terzi per finalità diverse da quelle autorizzate;
il consenso è revocabile in qualsiasi momento con comunicazione scritta allo studio; la revoca comporta la rimozione delle immagini dai canali gestiti dallo studio entro un termine ragionevole, ferma restando l''impossibilità tecnica di eliminare copie già diffuse da terzi;
il paziente ha diritto di visionare in anteprima le immagini destinate alla pubblicazione, su richiesta.
3. Consensi specifici
Il/La sottoscritto/a, letta l''informativa che precede:
a) Acquisizione di fotografie/video clinici a fini di documentazione sanitaria (parte integrante della cura):   ☐ PRESTO IL CONSENSO      ☐ NEGO IL CONSENSO
b) Utilizzo di immagini in forma ANONIMA per finalità scientifiche, didattiche e congressuali:   ☐ PRESTO IL CONSENSO      ☐ NEGO IL CONSENSO
c) Pubblicazione di immagini RICONOSCIBILI sul sito web dello studio:   ☐ PRESTO IL CONSENSO      ☐ NEGO IL CONSENSO
d) Pubblicazione di immagini RICONOSCIBILI sui profili social dello studio (Instagram, Facebook):   ☐ PRESTO IL CONSENSO      ☐ NEGO IL CONSENSO
e) Utilizzo di immagini RICONOSCIBILI su materiale informativo/promozionale cartaceo dello studio:   ☐ PRESTO IL CONSENSO      ☐ NEGO IL CONSENSO
N.B.: le fotografie di documentazione clinica (lett. a) rientrano nella finalità di cura; la casella è proposta a fini di trasparenza e buona pratica.
4. Durata e conservazione
Il consenso alle finalità c), d), e) è valido fino a revoca ovvero fino al: ________
Le immagini di documentazione clinica sono conservate con la documentazione sanitaria; le immagini pubblicate sono rimosse in caso di revoca secondo quanto indicato al punto 2.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ___________________________________________________
Firma: ______________________________________________________
Genitore 2 (Cognome e Nome): ____________________________________________________________
Firma: ______________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.', 14)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('gnatologia_bite', 'Gnatologia', 'Consenso Gnatologia e Bite', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO ALLA TERAPIA GNATOLOGICA CON DISPOSITIVO OCCLUSALE (BITE)
ai sensi della Legge 219/2017 — dispositivo medico su misura ex Regolamento (UE) 2017/745
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Diagnosi e trattamento proposto
Diagnosi (bruxismo/serramento, disordine temporo-mandibolare, dolore miofasciale, altro): ________
 ________________________________________________________________________________________
☐  Bite di svincolo / placca di stabilizzazione — arcata: superiore / inferiore
☐  Bite di protezione notturna per bruxismo
☐  Altro dispositivo (specificare): ______________________________________
Modalità d''uso prescritta (ore, notturno/diurno): _______________________________________
2. Descrizione del trattamento
Il dispositivo occlusale (bite) è una placca rimovibile in resina, realizzata su misura da laboratorio odontotecnico sulla base di impronte o scansioni, che si interpone tra le arcate dentarie. Le sue finalità principali sono: proteggere i denti e i restauri dall''usura da bruxismo, ridurre il sovraccarico muscolare e articolare, contribuire al controllo dei sintomi dei disordini temporo-mandibolari (DTM). Il trattamento richiede controlli periodici per la verifica e la regolazione dei contatti occlusali. I DTM hanno natura multifattoriale (componenti muscolari, articolari, posturali, psico-emotive): il bite è un presidio sintomatico e protettivo, non una cura risolutiva della causa, e può essere affiancato da consigli comportamentali, fisioterapia o altre terapie.
3. Alternative terapeutiche
Terapia comportamentale e auto-gestione (consapevolezza delle parafunzioni, igiene del sonno, gestione dello stress); fisioterapia e terapia manuale; terapia farmacologica sintomatica su prescrizione; nessun trattamento, con monitoraggio dell''usura e dei sintomi.
4. Rischi, limiti e complicanze
risultato non garantibile: la risposta dei sintomi (dolore, rumori articolari, cefalea) è variabile e in alcuni pazienti parziale o assente;
fastidio iniziale, aumento della salivazione, transitorie difficoltà fonetiche; periodo di adattamento di alcuni giorni;
possibile transitorio incremento del serramento nelle prime fasi;
uso scorretto o dispositivi non controllati (in particolare bite parziali o l''uso protratto senza controlli) possono determinare spostamenti dentali e modifiche occlusali anche permanenti: per questo sono indispensabili i controlli programmati;
usura, frattura o deformazione del dispositivo nel tempo, con necessità di ritocchi, ribasature o rifacimento;
il dispositivo è un ausilio individuale: non deve essere utilizzato da altri né modificato autonomamente.
5. Conseguenze del mancato trattamento
In presenza di bruxismo non protetto: usura progressiva di smalto e restauri, fratture dentali, sensibilità, possibile aggravamento della sintomatologia muscolo-articolare. Nei DTM, l''evoluzione è variabile e non sempre prevedibile.
6. Obblighi del paziente
utilizzare il dispositivo secondo le ore e le modalità prescritte;
presentarsi ai controlli periodici di verifica e regolazione;
pulire quotidianamente il dispositivo con spazzolino e prodotti idonei (non acqua calda), conservandolo nell''apposito contenitore;
sospendere l''uso e contattare lo studio in caso di dolore in aumento, mobilità dentale o alterazioni del combaciamento.
Il dispositivo è realizzato su misura ed è accompagnato dalla documentazione prevista dal Regolamento (UE) 2017/745 per i dispositivi su misura.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di aver ricevuto dall''odontoiatra, in modo chiaro e comprensibile, informazioni complete su diagnosi, natura e finalità di la terapia gnatologica con dispositivo occlusale sopra indicata, modalità di esecuzione, benefici attesi, rischi e complicanze prevedibili, alternative terapeutiche disponibili e conseguenze dell''eventuale rifiuto del trattamento (art. 1, Legge 219/2017);
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver avuto tempo sufficiente per riflettere prima di sottoscrivere il presente consenso;
di aver fornito informazioni anamnestiche complete e veritiere sul proprio stato di salute;
di essere consapevole che la medicina non è una scienza esatta e che non è possibile garantire con certezza il risultato del trattamento;
di essere consapevole che il piano di trattamento potrà subire modifiche in corso d''opera per esigenze cliniche sopravvenute; ove possibile, ogni variazione significativa sarà preventivamente concordata;
di poter revocare il presente consenso in qualsiasi momento.
☐ ACCONSENTO  ad essere sottoposto/a al trattamento sopra descritto.
☐ NON ACCONSENTO  al trattamento proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ___________________________________________________
Firma: ______________________________________________________
Genitore 2 (Cognome e Nome): ____________________________________________________________
Firma: ______________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: ___________________________
Firma del paziente: _________________________________________', 15)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('faccette_estetica', 'Estetica', 'Consenso Faccette Estetiche', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO AL TRATTAMENTO CON FACCETTE ESTETICHE
faccette in ceramica/disilicato e restauri estetici adesivi — ai sensi della Legge 219/2017
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Trattamento proposto
Elementi da trattare (n.): ______________________________________________________________
☐  Faccette in ceramica / disilicato di litio
☐  Faccette/restauri in composito (tecnica diretta o indiretta)
☐  Preparazione minimale o "no-prep" (ove le condizioni cliniche lo consentano)
☐  Mock-up / prova estetica preliminare prevista
Eventuali trattamenti propedeutici (sbiancamento, ortodonzia pre-protesica, terapia parodontale): ________
2. Descrizione del trattamento
Le faccette sono sottili restauri che ricoprono la superficie visibile dei denti anteriori per correggerne forma, colore, dimensioni o piccole malposizioni. Il trattamento prevede: pianificazione estetica (fotografie, ceratura diagnostica ed eventuale mock-up di prova), preparazione dei denti — che nella maggior parte dei casi comporta la rimozione irreversibile di una quota di smalto —, impronte o scansioni, faccette provvisorie e cementazione adesiva dei manufatti definitivi realizzati dal laboratorio (dispositivi su misura ex Reg. UE 2017/745). Il colore e la forma definitivi vengono concordati prima della cementazione: dopo la cementazione il colore non è più modificabile.
3. Alternative terapeutiche
Sbiancamento dentale (per le sole discromie); restauri diretti in composito (meno invasivi, più soggetti a pigmentazione e usura); trattamento ortodontico (per le malposizioni); corone complete (più invasive); nessun trattamento, trattandosi di procedura prevalentemente elettiva ed estetica.
4. Rischi, limiti e complicanze
irreversibilità: il dente preparato dovrà essere sempre protetto da un restauro; non è possibile tornare alla situazione originaria;
sensibilità post-operatoria, in genere transitoria; in una percentuale limitata di casi la preparazione può evolvere in infiammazione pulpare con necessità di devitalizzazione, anche a distanza di tempo;
distacco (decementazione), scheggiatura o frattura della faccetta, con necessità di ricementazione o rifacimento;
infiltrazione o pigmentazione dei margini nel tempo; recessioni gengivali con esposizione del margine;
risultato estetico: pur con la pianificazione e il mock-up, la percezione soggettiva del risultato può differire dalle aspettative; il colore definitivo non è modificabile dopo la cementazione;
durata limitata nel tempo: ogni restauro estetico è soggetto a invecchiamento e potrà richiedere sostituzione, con costi a carico del paziente;
bruxismo e parafunzioni aumentano significativamente il rischio di frattura: è prescritto l''uso del bite notturno di protezione, condizione anche per l''eventuale garanzia sul manufatto;
nei restauri in composito: maggiore tendenza a pigmentarsi e usurarsi, necessità di lucidature periodiche.
5. Conseguenze del mancato trattamento
Trattandosi di trattamento in prevalenza elettivo, il mancato trattamento comporta la persistenza della situazione estetica attuale; ove presenti difetti di struttura (fratture, erosioni, usure), la loro possibile progressione.
6. Obblighi del paziente
approvare espressamente forma e colore in fase di prova, prima della cementazione definitiva;
igiene orale accurata e controlli/igiene professionale periodici;
utilizzo del bite notturno, se prescritto;
evitare abitudini a rischio (mordere oggetti duri, unghie, ghiaccio; usare i denti come "strumento");
segnalare tempestivamente distacchi, fratture o sensibilità persistente.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di aver ricevuto dall''odontoiatra, in modo chiaro e comprensibile, informazioni complete su diagnosi, natura e finalità di il trattamento con faccette estetiche sopra indicato, comprensivo della preparazione irreversibile degli elementi ove prevista, modalità di esecuzione, benefici attesi, rischi e complicanze prevedibili, alternative terapeutiche disponibili e conseguenze dell''eventuale rifiuto del trattamento (art. 1, Legge 219/2017);
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver avuto tempo sufficiente per riflettere prima di sottoscrivere il presente consenso;
di aver fornito informazioni anamnestiche complete e veritiere sul proprio stato di salute;
di essere consapevole che la medicina non è una scienza esatta e che non è possibile garantire con certezza il risultato del trattamento;
di essere consapevole che il piano di trattamento potrà subire modifiche in corso d''opera per esigenze cliniche sopravvenute; ove possibile, ogni variazione significativa sarà preventivamente concordata;
di poter revocare il presente consenso in qualsiasi momento.
☐ ACCONSENTO  ad essere sottoposto/a al trattamento sopra descritto.
☐ NON ACCONSENTO  al trattamento proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: ___________________________
Firma del paziente: _________________________________________', 16)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('mronj_antiriassorbitivi', 'Chirurgia', 'Consenso MRONJ — Terapie Antiriassorbitive', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO PER PAZIENTI IN TERAPIA CON FARMACI ANTIRIASSORBITIVI O ANTIANGIOGENETICI
rischio di osteonecrosi dei mascellari farmaco-relata (MRONJ) — ai sensi della Legge 219/2017, in coerenza con le raccomandazioni ministeriali e delle società scientifiche (SIPMO-SICMF)
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Terapia farmacologica del paziente
☐  Bifosfonati per via ORALE (es. alendronato, risedronato) — dal: ____________
☐  Bifosfonati per via ENDOVENOSA (es. zoledronato) — dal: ____________
☐  Denosumab — dal: ____________  ultima somministrazione: ____________
☐  Farmaci antiangiogenetici / a bersaglio molecolare — specificare: ______________________
☐  Terapia SOSPESA — data di sospensione: ____________
Patologia per cui il farmaco è assunto (osteoporosi, neoplasia con metastasi ossee, altro): ________
Medico prescrittore / specialista di riferimento (nome e recapito): _____________________
2. Trattamento odontoiatrico proposto
☐  Estrazione dentaria / chirurgia orale — elementi/sede: ________________________
☐  Implantologia — sede: ________________________
☐  Chirurgia parodontale — sede: ________________________
☐  Altro trattamento invasivo: ______________________________________
Per il trattamento specifico si rinvia anche al relativo consenso informato dedicato, che il paziente sottoscrive unitamente al presente modulo.
3. Che cos''è la MRONJ
L''osteonecrosi dei mascellari farmaco-relata (MRONJ) è una reazione avversa caratterizzata dalla progressiva distruzione di tessuto osseo mandibolare o mascellare, che può manifestarsi in pazienti trattati con farmaci antiriassorbitivi (bifosfonati, denosumab) o antiangiogenetici, in assenza di precedente radioterapia sul distretto. Può presentarsi con esposizione di osso, dolore, gonfiore, secrezione, mobilità dentale o fistole, anche a distanza di tempo dall''intervento. Gli interventi che coinvolgono l''osso (estrazioni, implantologia, chirurgia parodontale) rappresentano il principale fattore scatenante locale, ma la MRONJ può insorgere anche spontaneamente.
4. Livello di rischio individuale
Il rischio dipende da: tipo di farmaco, via di somministrazione, durata della terapia, patologia di base (il rischio è più elevato nei pazienti oncologici trattati per via endovenosa rispetto ai pazienti osteoporotici in terapia orale), terapie concomitanti (cortisonici, chemioterapici), fumo, diabete, igiene orale e stato parodontale. Il rischio individuale stimato e le relative implicazioni sono stati discussi durante il colloquio.
Profilo di rischio valutato (basso / medio / alto) e note: ______________________________
 ________________________________________________________________________________________
5. Misure di precauzione adottate
valutazione preliminare, anche radiografica, dello stato dentale e parodontale;
raccordo, ove indicato, con il medico prescrittore in merito alla gestione della terapia farmacologica (l''eventuale sospensione temporanea — "drug holiday" — è di esclusiva competenza del medico prescrittore e non elimina il rischio);
tecnica chirurgica il meno traumatica possibile, con eventuale chiusura per prima intenzione della ferita;
profilassi/terapia antibiotica e sciacqui antisettici secondo i protocolli in uso;
controlli post-operatori programmati fino a completa guarigione della mucosa.
6. Rischi e limiti
nonostante tutte le precauzioni, non è possibile azzerare il rischio di MRONJ, che può insorgere anche a distanza di mesi dall''intervento;
la MRONJ può richiedere terapie mediche prolungate e, nei casi avanzati, interventi chirurgici anche demolitivi;
restano validi tutti i rischi propri del trattamento odontoiatrico specifico, illustrati nel relativo consenso dedicato.
7. Alternative e conseguenze del mancato trattamento
Ove clinicamente possibile, sono state valutate alternative meno invasive (terapie conservative, endodontiche o parodontali non chirurgiche, mantenimento dell''elemento). Va tuttavia considerato che NON trattare un''infezione dentale o parodontale attiva costituisce a sua volta un fattore di rischio per MRONJ e per complicanze infettive: in molti casi l''intervento proposto riduce il rischio complessivo rispetto al mantenimento di un focolaio infettivo.
8. Obblighi del paziente
mantenere un''igiene orale scrupolosa e presentarsi a controlli e richiami periodici ravvicinati;
astenersi dal fumo, fortemente raccomandato;
segnalare immediatamente allo studio: dolore persistente, gonfiore, esposizione di osso, secrezione, intorpidimento o mancata guarigione della ferita;
informare lo studio di ogni variazione della terapia farmacologica e informare sempre ogni altro odontoiatra della terapia in corso o pregressa;
non sospendere né modificare autonomamente la terapia farmacologica.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di aver ricevuto dall''odontoiatra, in modo chiaro e comprensibile, informazioni complete su diagnosi, natura e finalità di il trattamento odontoiatrico sopra indicato, nella piena consapevolezza del rischio di osteonecrosi dei mascellari (MRONJ) connesso alla terapia farmacologica in corso o pregressa, modalità di esecuzione, benefici attesi, rischi e complicanze prevedibili, alternative terapeutiche disponibili e conseguenze dell''eventuale rifiuto del trattamento (art. 1, Legge 219/2017);
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver avuto tempo sufficiente per riflettere prima di sottoscrivere il presente consenso;
di aver fornito informazioni anamnestiche complete e veritiere sul proprio stato di salute;
di essere consapevole che la medicina non è una scienza esatta e che non è possibile garantire con certezza il risultato del trattamento;
di essere consapevole che il piano di trattamento potrà subire modifiche in corso d''opera per esigenze cliniche sopravvenute; ove possibile, ogni variazione significativa sarà preventivamente concordata;
di poter revocare il presente consenso in qualsiasi momento.
☐ ACCONSENTO  ad essere sottoposto/a al trattamento sopra descritto.
☐ NON ACCONSENTO  al trattamento proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: __________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ___________________________________________________
Firma: ______________________________________________________
Genitore 2 (Cognome e Nome): ____________________________________________________________
Firma: ______________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: ___________________________
Firma del paziente: _________________________________________', 17)
  ON CONFLICT (codice) DO NOTHING;

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('ablazione_tartaro', 'Igiene', 'Consenso Ablazione del Tartaro', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO ALL''ABLAZIONE DEL TARTARO (IGIENE ORALE PROFESSIONALE)
ai sensi della Legge 22 dicembre 2017, n. 219 — valido per l''intero piano di cura, salvo revoca o variazioni anamnestiche
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a _________________________________ il {{paziente_data_nascita}}
Residente in (indirizzo, città): ________________________________________________________
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
1. Descrizione del trattamento
L''ablazione del tartaro (detartrasi) è la procedura di rimozione della placca batterica e dei depositi calcificati (tartaro) dalle superfici dentali, sopra e sotto il margine gengivale, nell''ambito della seduta di igiene orale professionale. Viene eseguita mediante strumenti a ultrasuoni e/o strumentazione manuale, eventualmente completata dalla rimozione delle pigmentazioni (air-polishing) e dalla lucidatura delle superfici; nei casi di depositi sottogengivali estesi può comprendere la levigatura delle superfici radicolari. La procedura è di norma indolore e non richiede anestesia; in casi selezionati (ipersensibilità marcata, strumentazione sottogengivale profonda) può essere proposta un''anestesia locale, oggetto di consenso separato. La scelta della tecnica è effettuata dall''operatore sulla base dell''anamnesi e dello stato clinico; per questo è indispensabile che la scheda anamnestica sia completa e aggiornata (patologie cardiache, portatori di pacemaker, terapie anticoagulanti, immunodepressione, gravidanza, allergie).
2. Rischi e complicanze possibili
sensibilità dentinale transitoria a caldo, freddo e stimoli, nei giorni successivi alla seduta;
sanguinamento gengivale durante e dopo la procedura, in presenza di infiammazione dei tessuti;
percezione di spazi interdentali o di colletti/radici esposti, dovuta alla rimozione di tartaro abbondante che mascherava recessioni gengivali preesistenti;
mobilità dentale transitoria, nei casi di parodontite avanzata, dopo la rimozione dei depositi;
distacco o mobilizzazione di otturazioni, ricostruzioni o restauri marginali già instabili;
fastidio o dolore transitorio, in particolare in presenza di infiammazione o di superfici radicolari esposte;
passaggio transitorio di batteri nel sangue (batteriemia): rilevante per i pazienti a rischio (es. portatori di protesi valvolari, pregressa endocardite), per i quali può rendersi necessaria una profilassi antibiotica;
possibili interferenze degli strumenti a ultrasuoni con alcuni dispositivi elettromedicali impiantati (es. pacemaker di vecchia generazione): da qui l''importanza della segnalazione anamnestica.
3. Alternative
L''unica alternativa alla rimozione professionale del tartaro è la sola igiene orale domiciliare, che tuttavia non consente di rimuovere i depositi già calcificati. Il non sottoporsi al trattamento comporta la possibile progressione dell''infiammazione gengivale e della malattia parodontale, con rischio di perdita di supporto e, nei casi avanzati, degli elementi dentali.
4. Raccomandazioni per il paziente
segnalare prima della seduta patologie cardiache, presenza di pacemaker, terapie anticoagulanti/antiaggreganti, stati di immunodepressione, gravidanza o allergie note;
in caso di sensibilità nei giorni successivi, preferire cibi e bevande non troppo caldi o freddi e utilizzare, ove indicati, prodotti desensibilizzanti;
seguire le manovre di igiene domiciliare illustrate e rispettare la frequenza dei richiami consigliata;
segnalare allo studio eventuali disturbi che persistano oltre i giorni attesi.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di aver ricevuto dall''odontoiatra, in modo chiaro e comprensibile, informazioni complete su diagnosi, natura e finalità dell''ablazione del tartaro / seduta di igiene orale professionale, modalità di esecuzione, benefici attesi, rischi e complicanze prevedibili, alternative terapeutiche disponibili e conseguenze dell''eventuale rifiuto del trattamento (art. 1, Legge 219/2017);
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver avuto tempo sufficiente per riflettere prima di sottoscrivere il presente consenso;
di aver fornito informazioni anamnestiche complete e veritiere sul proprio stato di salute;
di essere consapevole che la medicina non è una scienza esatta e che non è possibile garantire con certezza il risultato del trattamento;
di poter revocare il presente consenso in qualsiasi momento.
☐ ACCONSENTO  ad essere sottoposto/a al trattamento sopra descritto.
☐ NON ACCONSENTO  al trattamento proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: ________________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(che ha fornito le informazioni)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ________________________________________
Firma: ____________________________________________________
Genitore 2 (Cognome e Nome): ________________________________________________
Firma: ____________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone alle cure oggetto del presente consenso.
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione del trattamento (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: __________________________________
Firma del paziente: ________________________________________________', 18)
  ON CONFLICT (codice) DO NOTHING;
