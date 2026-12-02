-- ============================================================
-- SEED: 19° template — Consenso Informato Esami Radiologici
-- Eseguire dopo seed_consensi_template.sql (idempotente)
-- ============================================================

INSERT INTO consensi_template (codice, categoria, titolo, testo, ordine) VALUES
  ('consenso_radiologico', 'Radiologia', 'Consenso Informato — Esami Radiologici Odontoiatrici', 'SPAZIO RISERVATO ALL''INTESTAZIONE / TIMBRO DELLO STUDIO
Denominazione dello Studio: {{studio_nome}}
Indirizzo: {{studio_indirizzo}}
Telefono / E-mail: {{studio_telefono}}
Direttore Sanitario / Titolare (nome e n. iscrizione Albo): {{studio_direttore}}
CONSENSO INFORMATO ALL''ESECUZIONE DI ESAMI RADIOLOGICI ODONTOIATRICI
ai sensi del D.Lgs. 31 luglio 2020, n. 101 (radioprotezione) e della Legge 22 dicembre 2017, n. 219
Dati del paziente
Cognome e Nome: {{paziente_nome}}
Nato/a a {{paziente_luogo_nascita}} il {{paziente_data_nascita}}
Residente in (indirizzo, città): {{paziente_residenza}}
Codice Fiscale: {{paziente_cf}}
Telefono / E-mail: {{paziente_contatti}}
Agente per conto di (se minore): ________________________________________________________
1. Descrizione dell''esame
L''odontoiatra prescrittore ha ritenuto necessario, ai fini diagnostici, sottoporre il/la paziente a una o più delle pratiche radiologiche odontoiatriche indicate al punto 2, secondo le procedure consuete e previste. Si tratta di tecniche affidabili e ampiamente sperimentate, ancorché talvolta non risolutive: durante l''esecuzione dell''esame può rendersi necessaria, a giudizio del Prescrittore, la modifica delle modalità o della tecnica impiegata. Il/La paziente può richiedere in qualsiasi momento la sospensione dell''esame; il buon esito dello stesso è correlato anche alla sua fattiva collaborazione.
2. Tipologie di esame per cui si richiede il consenso
Si acconsente in particolare alla pratica clinica di (barrare le voci di interesse):
a) Esame radiologico non specialistico endorale
benefici: diagnosi
rischi: esposizione a limitate dosi di radiazioni ionizzanti
controindicazioni: stato di gravidanza
☐ ACCONSENTO
b) Esame radiologico non specialistico ortopantomografico
benefici: diagnosi
rischi: esposizione a limitate dosi di radiazioni ionizzanti
controindicazioni: stato di gravidanza
☐ ACCONSENTO
c) Esame radiologico non specialistico tomografico "cone beam" dell''apparato stomatognatico
benefici: diagnosi
rischi: esposizione a limitate dosi di radiazioni ionizzanti
controindicazioni: stato di gravidanza
☐ ACCONSENTO
3. Rischi e complicanze possibili
esposizione a dosi limitate di radiazioni ionizzanti, comunque contenute entro i livelli diagnostici di riferimento previsti per l''odontoiatria;
possibile ripetizione dell''esame in caso di immagine non diagnostica (movimento del paziente, posizionamento non ottimale);
controindicazione assoluta in caso di gravidanza accertata, salvo motivate ed eccezionali esigenze cliniche valutate dal Prescrittore.
4. Alternative
In assenza dell''esame radiologico, la valutazione diagnostica dell''odontoiatra resterebbe limitata al solo esame clinico visivo, con maggiore incertezza diagnostica e possibile ritardo nell''individuazione di patologie non visibili clinicamente (carie interprossimali, lesioni ossee, patologie endodontiche e parodontali profonde).
5. Dichiarazione di esclusione di gravidanza
Se paziente in età fertile:
☐ Dichiaro, sotto la mia responsabilità, di escludere lo stato di gravidanza.
Dichiarazione del paziente
Il/La sottoscritto/a dichiara:
di essere stato/a esaurientemente informato/a in merito all''esame radiologico prescritto, alle tecniche impiegate, alle sue alternative e alle sue complicanze;
di aver avuto la possibilità di porre domande e di aver ricevuto risposte esaurienti;
di aver comunicato all''odontoiatra ogni informazione a propria conoscenza rilevante ai fini dell''esecuzione dell''esame, incluso l''eventuale stato di gravidanza;
di poter revocare il presente consenso in qualsiasi momento, anche richiedendo la sospensione dell''esame già iniziato.
☐ ACCONSENTO ad essere sottoposto/a alla pratica radiologica sopra indicata.
☐ NON ACCONSENTO all''esame proposto, essendo stato/a informato/a delle possibili conseguenze del rifiuto.
Luogo e data: ________________________________________________________
Firma del paziente
__________________________________
(o di chi esercita la responsabilità genitoriale / tutela)
Firma e timbro dell''odontoiatra
__________________________________
(Prescrittore, per prescrizione ed attestazione dell''avvenuto consenso)
Pazienti minorenni o legalmente incapaci
In caso di paziente minorenne, il consenso è espresso da entrambi gli esercenti la responsabilità genitoriale (art. 3, Legge 219/2017). In caso di paziente interdetto o sottoposto ad amministrazione di sostegno con poteri in ambito sanitario, il consenso è espresso dal tutore o dall''amministratore di sostegno, tenendo conto della volontà del paziente ove possibile.
Genitore 1 / Tutore (Cognome e Nome): ________________________________________
Firma: ____________________________________________________
Genitore 2 (Cognome e Nome): ________________________________________________
Firma: ____________________________________________________
In caso di firma di un solo genitore, il sottoscritto dichiara, ai sensi dell''art. 316 c.c., che l''altro esercente la responsabilità genitoriale è a conoscenza e non si oppone all''esame oggetto del presente consenso.
Revoca del consenso
Il consenso prestato può essere revocato in qualsiasi momento, anche quando la revoca comporti l''interruzione dell''esame in corso (art. 1, comma 5, Legge 219/2017).
Il sottoscritto REVOCA il consenso in data: __________________________________
Firma del paziente: ________________________________________________', 19)
  ON CONFLICT (codice) DO NOTHING;
