import React, { useState, useEffect, useRef, useReducer, useCallback } from "react";
import * as XLSX from 'xlsx';

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
const daysAgo = (d) => Math.floor((Date.now() - new Date(d)) / 86400000);
// Apre WhatsApp Web con il numero del paziente (formato italiano +39)
const waLink = (tel) => {
  if (!tel) return null;
  const n = tel.replace(/\D/g, '');
  return `https://wa.me/${n.startsWith('39') ? n : '39' + n}`;
};
const waReminderLink = (a) => {
  if (!a?.paziente_tel) return null;
  const n = a.paziente_tel.replace(/\D/g, '');
  const num = n.startsWith('39') ? n : '39' + n;
  const nome = a.paziente_nome?.split(' ')[0] || '';
  const dataFmt = a.data
    ? new Date(a.data.slice(0,10) + 'T12:00:00').toLocaleDateString('it-IT', {weekday:'long', day:'numeric', month:'long'})
    : '';
  const ora = a.start_time?.slice(0,5) || '';
  const msg = `Ciao ${nome}! 🦷 Ti ricordiamo l'appuntamento ${dataFmt} alle ${ora} presso Sardent srls.\n\nRispondi:\n✅ SI per confermare\n❌ NO per cancellare\n\nGrazie!`;
  return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
};
const monthsAgo = (d) => Math.floor(daysAgo(d) / 30);

// ─── OPZIONI PRESCRIZIONI ODONTOTECNICHE (D.Lgs. 46/97) ─────────────────────
const TIPI_LAVORO_ODONTO = [
  'Protesi fissa','Protesi mobile','Scheletrica','Protesi provvisoria',
  'Corone provvisorie','Prove in Picuplast','Faccette','Corone su impianti',
  'Monconi personalizzati','Intarsi / Onlay','Combinata',
  'Ortodonzia','Assemblaggio denti/resina su scheletrato','Altro'
];
const TIPI_LEGA_ODONTO = ['Oro','Oro-palladio','Palladiata','Lega vile','Zirconio','Disilicato','Altro'];
const IMPRONTE_TIPO_ODONTO = ['Alginato','Silicone','Elastomero','Altro'];
const REGISTR_OCCLUSALE_ODONTO = ['Siliconi','Cere','Gesso','Arco facciale','Resine','Morso','Altro'];
const DOCUMENTI_ODONTO = [
  'Foto','Diapositive','RX',
  'Modelli sviluppati sup.','Modelli sviluppati inf.',
  'Modelli in studio sup.','Modelli in studio inf.',
  'Apparecchio scheletrico sup.','Apparecchio scheletrico inf.',
  'Ceratura diagnostica','Altro'
];
const STATI_ODONTO = [
  { v:'richiesta',      l:'Richiesta',      c:'#64748B', bg:'#F1F5F9' },
  { v:'in_lavorazione', l:'In lavorazione', c:'#B45309', bg:'#FEF3C7' },
  { v:'prova_1',        l:'Prova 1',        c:'#1D4ED8', bg:'#EFF6FF' },
  { v:'prova_2',        l:'Prova 2',        c:'#1D4ED8', bg:'#DBEAFE' },
  { v:'prova_3',        l:'Prova 3',        c:'#7C3AED', bg:'#EDE9FE' },
  { v:'prova_4',        l:'Prova 4',        c:'#7C3AED', bg:'#DDD6FE' },
  { v:'pronto',         l:'Pronto',         c:'#15803D', bg:'#DCFCE7' },
  { v:'consegnato',     l:'Consegnato',     c:'#374151', bg:'#E5E7EB' },
];
const STATI_ODONTO_NEXT = {
  richiesta:'in_lavorazione', in_lavorazione:'prova_1',
  prova_1:'prova_2', prova_2:'prova_3', prova_3:'prova_4',
  prova_4:'pronto', pronto:'consegnato'
};

const PAZIENTI = [
  { id:1, nome:"Marco",    cognome:"Bianchi",  cf:"BNCMRC78C12H501X", dataNascita:"1978-03-12", telefono:"333 1234567", email:"marco.bianchi@email.it", note:"Allergia amoxicillina", ultimaVisita:"2025-04-10", pacchetti:[1], score:87 },
  { id:2, nome:"Laura",    cognome:"Ferrari",  cf:"FRRLRA90L62H501Y", dataNascita:"1990-07-22", telefono:"347 9876543", email:"laura.ferrari@email.it",  note:"", ultimaVisita:"2025-11-20", pacchetti:[2], score:42 },
  { id:3, nome:"Giuseppe", cognome:"Russo",    cf:"RSSGPP65A30H501Z", dataNascita:"1965-01-30", telefono:"320 4567890", email:"g.russo@email.it",        note:"Preferisce mattina",  ultimaVisita:"2026-01-05", pacchetti:[], score:61 },
  { id:4, nome:"Alessia",  cognome:"Conti",    cf:"CNTLSS01P55H501W", dataNascita:"2001-09-15", telefono:"366 1122334", email:"ale.conti@gmail.com",      note:"", ultimaVisita:"2026-02-14", pacchetti:[1,3], score:28 },
  { id:5, nome:"Roberto",  cognome:"Marini",   cf:"MRNRRT70D15H501K", dataNascita:"1970-04-15", telefono:"349 5556677", email:"r.marini@email.it",        note:"Diabetico tipo 2",   ultimaVisita:"2024-10-01", pacchetti:[], score:95 },
  { id:6, nome:"Chiara",   cognome:"Esposito", cf:"SPTCHR88M45H501L", dataNascita:"1988-08-22", telefono:"334 7778899", email:"c.esposito@gmail.com",     note:"", ultimaVisita:"2025-06-15", pacchetti:[3], score:74 },
];

const PIANI = {
  1:[{ id:1, desc:"Detartrasi completa", prezzo:85, stato:"eseguito", data:"2025-04-10", medico:"Dr. Rossi" },{ id:2, desc:"Otturazione 2.6", prezzo:120, stato:"da_fare", data:null, medico:"Dr. Rossi" },{ id:3, desc:"Radiografia endorale", prezzo:30, stato:"da_fare", data:null, medico:"Dr. Rossi" }],
  2:[{ id:1, desc:"Visita ortodontica", prezzo:80, stato:"eseguito", data:"2025-11-20", medico:"Dr. Rossi" },{ id:2, desc:"Sbiancamento professionale", prezzo:350, stato:"da_fare", data:null, medico:"Dr. Rossi" }],
  3:[{ id:1, desc:"Detartrasi completa", prezzo:85, stato:"eseguito", data:"2026-01-05", medico:"Dr. Rossi" },{ id:2, desc:"Corona 2.7 zirconio", prezzo:900, stato:"da_fare", data:null, medico:"Dr. Rossi" }],
  4:[{ id:1, desc:"Prima visita + foto", prezzo:99, stato:"eseguito", data:"2026-02-14", medico:"Dr. Rossi" }],
  5:[{ id:1, desc:"Detartrasi completa", prezzo:85, stato:"da_fare", data:null, medico:"Dr. Rossi" },{ id:2, desc:"Implant 3.6", prezzo:1800, stato:"da_fare", data:null, medico:"Dr. Rossi" }],
  6:[{ id:1, desc:"Sbiancamento home", prezzo:180, stato:"da_fare", data:null, medico:"Dr. Rossi" }],
};

const PREVENTIVI = [
  { id:1, pazienteId:1, data:"2025-04-10", totale:235, stato:"accettato", voci:[{desc:"Detartrasi",imp:85},{desc:"Otturazione 2.6",imp:120},{desc:"Rx",imp:30}] },
  { id:2, pazienteId:2, data:"2025-11-20", totale:430, stato:"in_attesa", voci:[{desc:"Visita ortod.",imp:80},{desc:"Sbiancamento",imp:350}] },
  { id:3, pazienteId:3, data:"2026-01-05", totale:985, stato:"accettato", voci:[{desc:"Detartrasi",imp:85},{desc:"Corona 2.7",imp:900}] },
  { id:4, pazienteId:5, data:"2026-04-20", totale:1885, stato:"in_attesa", voci:[{desc:"Detartrasi",imp:85},{desc:"Implant 3.6",imp:1800}] },
  { id:5, pazienteId:6, data:"2026-05-01", totale:180, stato:"in_attesa", voci:[{desc:"Sbiancamento",imp:180}] },
];

const PACCHETTI = [
  { id:1, nome:"Piano Prevenzione Annuale", prezzo:300, rate:12, mensile:28, colore:"#2D6A4F", scadenza:"2026-06-01", prestazioni:["Detartrasi x2","Controllo x2","Coaching igiene","Recall automatico","Priorità urgenze"] },
  { id:2, nome:"Smile & Face", prezzo:850, rate:null, mensile:null, colore:"#7B2D8B", scadenza:"2026-07-15", prestazioni:["Consulenza sorriso-viso","Piano estetico","Primo trattamento incluso","Follow-up 3 mesi","Priorità agenda"] },
  { id:3, nome:"Ingresso Prevenzione", prezzo:99, rate:null, mensile:null, colore:"#1D4E89", scadenza:"2026-12-31", prestazioni:["Prima visita","Status fotografico","Indice placca","RX indicata","Piano scritto"] },
];

const UTENTI = [
  { id:1, nome:"Dr. Luca Rossi",    ruolo:"medico",     vendite:4, fatturato:3200 },
  { id:2, nome:"Dr.ssa Anna Verdi", ruolo:"medico",     vendite:2, fatturato:1850 },
  { id:3, nome:"Sofia Russo",       ruolo:"assistente", vendite:3, fatturato:849 },
  { id:4, nome:"Giulia Bianchi",    ruolo:"admin",      vendite:1, fatturato:300 },
];

const VENDITE = [
  { id:1, pacchettoId:1, pazienteId:1, venditoreId:1, data:"2026-01-15", importo:300 },
  { id:2, pacchettoId:3, pazienteId:4, venditoreId:3, data:"2026-02-14", importo:99 },
  { id:3, pacchettoId:2, pazienteId:2, venditoreId:2, data:"2025-12-10", importo:850 },
  { id:4, pacchettoId:1, pazienteId:4, venditoreId:3, data:"2026-02-14", importo:300 },
  { id:5, pacchettoId:1, pazienteId:3, venditoreId:1, data:"2026-01-22", importo:300 },
  { id:6, pacchettoId:3, pazienteId:2, venditoreId:4, data:"2025-12-06", importo:99 },
];

const APPUNTAMENTI = [
  { id:1, pazienteId:2, medicoId:1, riunito:"Riunito 1", tipo:"igiene",      start:"09:00", end:"09:30", stato:"confermato",  data:"2026-05-18" },
  { id:2, pazienteId:3, medicoId:1, riunito:"Riunito 1", tipo:"produzione",  start:"10:00", end:"11:00", stato:"confermato",  data:"2026-05-18" },
  { id:3, pazienteId:4, medicoId:2, riunito:"Riunito 2", tipo:"acquisizione",start:"09:30", end:"10:00", stato:"in_attesa",   data:"2026-05-18" },
  { id:4, pazienteId:6, medicoId:1, riunito:"Estetica",  tipo:"estetica",    start:"11:00", end:"11:30", stato:"confermato",  data:"2026-05-18" },
  { id:5, pazienteId:1, medicoId:1, riunito:"Riunito 1", tipo:"produzione",  start:"15:00", end:"16:30", stato:"confermato",  data:"2026-05-18" },
  { id:6, pazienteId:5, medicoId:2, riunito:"Riunito 2", tipo:"produzione",  start:"15:30", end:"17:00", stato:"no_show",     data:"2026-05-18" },
];

const calcolaEndTime = (startTime, durataMinuti) => {
  if (!startTime || !durataMinuti) return '';
  const [h, m] = startTime.split(':').map(Number);
  const tot = h * 60 + m + Number(durataMinuti);
  return `${String(Math.floor(tot/60)%24).padStart(2,'0')}:${String(tot%60).padStart(2,'0')}`;
};

const STEP_STATO = {
  da_eseguire: { label:'Da fare',  bg:'#F3F4F6', color:'#4B5563' },
  in_corso:    { label:'In corso', bg:'#FEF3C7', color:'#92400E' },
  concluso:    { label:'Fatto',    bg:'#DCFCE7', color:'#15803D' },
  sospeso:     { label:'Sospeso',  bg:'#FEE2E2', color:'#B91C1C' },
};

const NOTIFICHE_INIT = [
  { id:1, tipo:"preventivo", msg:"Marco Bianchi ha accettato il preventivo di €235", letto:false, ora:"08:42" },
  { id:2, tipo:"noshoww",    msg:"Roberto Marini non si è presentato — slot 15:30 libero", letto:false, ora:"15:35" },
  { id:3, tipo:"recall",     msg:"Chiara Esposito non risponde al recall da 14 giorni", letto:false, ora:"ieri" },
  { id:4, tipo:"abbonamento",msg:"Piano annuale di Marco Bianchi scade tra 14 giorni", letto:true,  ora:"ieri" },
];

// ─── HTML ESCAPER (per document.write nelle funzioni di stampa) ───────────────
const htmlEsc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Restituisce il valore solo se è un data-URL immagine valido, altrimenti ''
const safeImgSrc = (v) => /^data:image\/(png|jpe?g|gif|webp|svg\+xml);base64,[A-Za-z0-9+/]+=*$/.test(v||'') ? v : '';

// ─── ICONS ────────────────────────────────────────────────────────────────────
const I = ({ n, s=16 }) => {
  const m = {
    tooth:      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2C9.5 2 7 4 7 7c0 2 1 3.5 1 5.5C8 15 9 20 12 20s4-5 4-7.5c0-2 1-3.5 1-5.5 0-3-2.5-5-5-5z"/></svg>,
    users:      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
    clipboard:  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>,
    package:    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>,
    file:       <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
    award:      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>,
    invoice:    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/></svg>,
    bell:       <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
    calendar:   <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
    recall:     <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>,
    plus:       <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    check:      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
    x:          <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    edit:       <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
    trash:      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
    back:       <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>,
    search:     <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
    trend:      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
    star:       <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
    whatsapp:   <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>,
    genya:      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8"/><path d="M7.5 4.27l9 5.15"/><polyline points="3.29 7 12 12 20.71 7"/><line x1="12" y1="22" x2="12" y2="12"/></svg>,
    dashboard:  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>,
    shield:     <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3l8 4v5c0 4.5-3.2 7.7-8 9-4.8-1.3-8-4.5-8-9V7l8-4Z"/></svg>,
    euro:       <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="8.5"/><path d="M14.5 8.5A4 4 0 1 0 14.5 15.5"/><path d="M9 12h5M9 14h4"/></svg>,
    barchart:   <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>,
    listino:    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 4h14a1 1 0 0 1 1 1v15l-3-2-2 2-2-2-2 2-2-2-2 2V5a1 1 0 0 1 1-1Z"/><path d="M8.5 9h7M8.5 13h5"/></svg>,
    operatori:  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="8" cy="8" r="3"/><circle cx="17" cy="9.5" r="2.4"/><path d="M2.5 19c0-3 2.4-5 5.5-5s5.5 2 5.5 5M15 18c0-2 .6-3.4 2-4"/></svg>,
    paziente:   <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/></svg>,
  };
  return m[n] || null;
};

// ─── STYLES ───────────────────────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@300;400;500;600;700;800&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400;1,6..72,500&display=swap');

*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --petrolio:#2B7A85;--petrolio-deep:#1F5C66;--teal:#2E8B96;
  --azzurro:#7FCAD4;--azzurro-soft:#A5D8DF;--azzurro-wash:#E8F4F6;--azzurro-wash2:#F2F8F9;
  --white:#FFFFFF;--paper:#F7F9FA;--mist:#EEF2F3;
  --line:#E2E8EA;--line-soft:#EDF1F2;--gray-200:#D9DDDE;
  --slate:#6B7B82;--ink:#28383E;--ink-soft:#3E4F55;
  --st-da-eseguire:#4FA3B4;--st-da-eseguire-bg:#E9F3F5;
  --st-in-corso:#E0A23C;--st-in-corso-bg:#FBF1DF;
  --st-concluso:#45A283;--st-concluso-bg:#E6F2EC;
  --st-sospeso:#C97168;--st-sospeso-bg:#F8EBE9;
  --sans:'Manrope',system-ui,-apple-system,sans-serif;
  --serif:'Newsreader',Georgia,serif;
  --r-xs:8px;--r-sm:12px;--r-md:16px;--r-lg:22px;--r-xl:28px;--r-pill:999px;
  --sh-sm:0 1px 2px rgba(31,92,102,.05),0 1px 3px rgba(31,92,102,.04);
  --sh-md:0 4px 14px rgba(31,92,102,.07),0 2px 6px rgba(31,92,102,.04);
  --sh-lg:0 18px 50px rgba(31,92,102,.12),0 6px 18px rgba(31,92,102,.06);
  --ring:0 0 0 4px rgba(79,163,180,.22);
  /* alias backward compat */
  --bg:var(--paper);--surface:var(--white);--surface2:var(--mist);
  --border:var(--line);--text:var(--ink);--text2:var(--slate);--text3:var(--slate);
  --accent:var(--petrolio);--accent-l:var(--azzurro-wash);--accent-m:var(--teal);
  --sh:var(--sh-sm);--sh-lg-dark:var(--sh-lg);--r:var(--r-md);
  --sidebar:256px;--font:var(--sans);--font-display:var(--serif);
  --l1:#45A283;--l1bg:var(--st-concluso-bg);
  --l2:#E0A23C;--l2bg:var(--st-in-corso-bg);
  --l3:#C97168;--l3bg:var(--st-sospeso-bg);
  --l4:#4FA3B4;--l4bg:var(--st-da-eseguire-bg);
  --danger:#C97168;--warn:#E0A23C;--success:#45A283;--info:#4FA3B4;
}
html,body,#root{height:100%;font-family:var(--sans);background:var(--paper);color:var(--ink);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
html,body{overflow:hidden;overscroll-behavior:none}

/* ── LAYOUT ── */
.layout{display:grid;grid-template-columns:var(--sidebar) 1fr;height:100vh;overflow:hidden}
.sidebar{background:var(--white);border-right:1px solid var(--line);display:flex;flex-direction:column;padding:22px 16px 16px;overflow-y:auto;flex-shrink:0}

/* sidebar brand */
.sidebar-logo{display:flex;align-items:center;gap:11px;padding:6px 8px 22px}
.sidebar-logo-img{width:34px;height:34px;object-fit:contain;flex-shrink:0;border-radius:6px}
.sidebar-logo-name{font-weight:700;font-size:17px;letter-spacing:-.2px;color:var(--ink);line-height:1.2;display:block}
.sidebar-logo-sub{font-size:10px;color:var(--slate);letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;display:block}
.sidebar-nav{flex:1}
.nav-section{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--slate);padding:16px 12px 6px;font-weight:700}
.nav-item{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:var(--r-sm);color:var(--ink-soft);font-size:14px;font-weight:500;cursor:pointer;border:none;transition:background .12s,color .12s;position:relative}
.nav-item svg{opacity:.65;flex-shrink:0;transition:opacity .12s}
.nav-item:hover{background:var(--azzurro-wash2);color:var(--ink)}
.nav-item:hover svg{opacity:1}
.nav-item.active{background:var(--azzurro-wash);color:var(--petrolio-deep);font-weight:600}
.nav-item.active svg{opacity:1;color:var(--petrolio)}
.nav-badge{margin-left:auto;background:var(--danger);color:#fff;font-size:10px;font-weight:700;border-radius:var(--r-pill);padding:1px 7px;min-width:18px;text-align:center}
/* sidebar footer */
.sidebar-footer{padding:8px 0 0;margin-top:auto;border-top:1px solid var(--line-soft)}
.sidebar-user-chip{display:flex;align-items:center;gap:11px;padding:10px;border-radius:var(--r-md);background:var(--paper);margin-bottom:6px}
.sidebar-avatar{width:34px;height:34px;border-radius:var(--r-pill);background:var(--azzurro);color:#fff;display:grid;place-items:center;font-weight:700;font-size:13px;flex-shrink:0}
.sidebar-user{font-size:13px;font-weight:600;line-height:1.2;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sidebar-role{font-size:11px;color:var(--slate)}

/* ── MAIN ── */
.main{display:flex;flex-direction:column;min-width:0;overflow:hidden;height:100%}
.topbar{display:flex;align-items:center;gap:18px;padding:16px 32px;background:var(--paper);border-bottom:1px solid var(--line-soft);flex-shrink:0;z-index:5}
.topbar-left{display:flex;align-items:center;gap:12px;flex:1}
.topbar-title{font-size:21px;font-weight:700;letter-spacing:-.3px;color:var(--ink);font-family:var(--sans)}
.topbar-actions{display:flex;gap:10px;align-items:center}
.page{padding:28px 32px 80px;flex:1;overflow-y:auto;min-height:0}

/* topbar search */
.topbar-search{display:flex;align-items:center;gap:9px;background:var(--white);border:1px solid var(--line);border-radius:var(--r-pill);padding:8px 16px;color:var(--slate);font-size:13.5px;min-width:240px}
.topbar-search input{border:0;outline:0;background:transparent;font-family:var(--sans);font-size:13.5px;color:var(--ink);width:100%}
.topbar-search input::placeholder{color:var(--slate)}

/* ── NOTIFICHE DROPDOWN ── */
.notif-btn{position:relative;cursor:pointer;padding:8px;border-radius:var(--r-sm);color:var(--slate);transition:all .15s}
.notif-btn:hover{background:var(--mist);color:var(--ink)}
.notif-dot{position:absolute;top:5px;right:5px;width:8px;height:8px;background:var(--danger);border-radius:50%;border:2px solid var(--white)}
.notif-dropdown{position:absolute;top:calc(100% + 8px);right:0;width:320px;background:var(--white);border:1px solid var(--line);border-radius:var(--r-lg);box-shadow:var(--sh-lg);z-index:100;overflow:hidden}
.notif-header{padding:14px 18px;border-bottom:1px solid var(--line-soft);font-size:13.5px;font-weight:700;color:var(--ink)}
.notif-item{padding:12px 18px;border-bottom:1px solid var(--line-soft);cursor:pointer;transition:background .12s}
.notif-item:hover{background:var(--azzurro-wash2)}
.notif-item.unread{background:var(--azzurro-wash2)}
.notif-item:last-child{border-bottom:none}
.notif-msg{font-size:13px;color:var(--ink);line-height:1.45}
.notif-time{font-size:11.5px;color:var(--slate);margin-top:3px}
.notif-unread-dot{width:7px;height:7px;background:var(--danger);border-radius:50%;flex-shrink:0;margin-top:4px}

/* ── CARDS ── */
.card{background:var(--white);border:1px solid var(--line);border-radius:var(--r-lg);box-shadow:var(--sh-sm)}
.card-header{padding:18px 24px;border-bottom:1px solid var(--line-soft);display:flex;align-items:center;gap:12px}
.card-title{font-size:15px;font-weight:700;letter-spacing:-.1px;color:var(--ink)}
.card-body{padding:22px 24px}

/* ── STATS ── */
.stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-bottom:18px}
.stat{background:var(--white);border:1px solid var(--line);border-radius:var(--r-lg);padding:22px 24px;box-shadow:var(--sh-sm)}
.stat::before{display:none}
.stat.c-green::before,.stat.c-blue::before,.stat.c-warn::before,.stat.c-purple::before,.stat.c-red::before{display:none}
.stat-label{font-size:12.5px;font-weight:600;color:var(--slate);letter-spacing:.01em}
.stat-val{font-size:30px;font-weight:800;letter-spacing:-.5px;margin-top:6px;font-variant-numeric:tabular-nums;color:var(--ink);line-height:1.1}
.stat-val small{font-size:16px;font-weight:700;color:var(--slate)}
.stat-sub{font-size:12px;color:var(--slate);margin-top:4px}
.stat-trend{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;padding:3px 9px;border-radius:var(--r-pill);margin-top:10px;position:static;transform:none}
.stat-trend.up{color:#2F7D63;background:var(--st-concluso-bg)}
.stat-trend.down{color:#9B463C;background:var(--st-sospeso-bg)}

/* ── BUTTONS ── */
.btn{display:inline-flex;align-items:center;gap:8px;padding:10px 18px;border-radius:var(--r-pill);font-size:13.5px;font-weight:600;border:1px solid transparent;cursor:pointer;font-family:var(--sans);transition:transform .06s,background .15s,box-shadow .15s,border-color .15s;white-space:nowrap}
.btn:active{transform:translateY(1px)}
.btn-primary{background:var(--petrolio);color:#fff;box-shadow:0 6px 16px rgba(43,122,133,.25)}
.btn-primary:hover{background:var(--petrolio-deep)}
.btn-secondary{background:var(--white);color:var(--petrolio-deep);border-color:var(--line)}
.btn-secondary:hover{background:var(--azzurro-wash2);border-color:var(--azzurro-soft)}
.btn-danger{background:var(--st-sospeso-bg);color:#9B463C;border-color:#f0c8c4}
.btn-danger:hover{background:#f5d5d2}
.btn-sm{padding:7px 14px;font-size:12.5px}
.btn-ghost{background:transparent;color:var(--slate);border-color:transparent;padding:10px 12px}
.btn-ghost:hover{background:var(--mist);color:var(--ink)}
.btn-icon{padding:8px}

/* ── BADGES ── */
.badge{display:inline-flex;align-items:center;gap:5px;padding:4px 11px;border-radius:var(--r-pill);font-size:12px;font-weight:600;white-space:nowrap}
.bg-green{background:var(--st-concluso-bg);color:#2F7D63}
.bg-orange{background:var(--st-in-corso-bg);color:#8A5E12}
.bg-blue{background:var(--st-da-eseguire-bg);color:#2C6B77}
.bg-red{background:var(--st-sospeso-bg);color:#9B463C}
.bg-gray{background:var(--mist);color:var(--slate)}
.bg-purple{background:#F0ECF8;color:#5B2D8B}
.bg-teal{background:var(--azzurro-wash);color:var(--petrolio-deep)}
.b-da-eseguire{color:#2C6B77;background:var(--st-da-eseguire-bg)}
.b-in-corso{color:#8A5E12;background:var(--st-in-corso-bg)}
.b-concluso{color:#2F7D63;background:var(--st-concluso-bg)}
.b-sospeso{color:#9B463C;background:var(--st-sospeso-bg)}

/* ── SCORE BADGE ── */
.score{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;font-size:11.5px;font-weight:700}
.score.high{background:var(--st-sospeso-bg);color:#9B463C}
.score.med{background:var(--st-in-corso-bg);color:#8A5E12}
.score.low{background:var(--st-concluso-bg);color:#2F7D63}

/* ── TABLE ── */
.table-wrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:13.5px}
th{text-align:left;padding:12px 16px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--slate);background:transparent;border-bottom:1px solid var(--line)}
td{padding:13px 16px;border-bottom:1px solid var(--line-soft);vertical-align:middle;color:var(--ink-soft)}
tr:last-child td{border-bottom:none}
tr.clickable{cursor:pointer}
tr.clickable:hover td{background:var(--azzurro-wash2)}

/* ── FORM ── */
.form-group{margin-bottom:14px}
.form-label{display:block;font-size:12.5px;font-weight:600;color:var(--ink-soft);margin-bottom:7px}
.form-input,.form-select,.form-textarea{width:100%;padding:11px 14px;border:1px solid var(--line);border-radius:var(--r-sm);font-size:14px;font-family:var(--sans);background:var(--white);color:var(--ink);outline:none;transition:border-color .15s,box-shadow .15s}
.form-input:focus,.form-select:focus,.form-textarea:focus{border-color:var(--azzurro);box-shadow:var(--ring)}
.form-textarea{resize:vertical;min-height:70px}
.form-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.form-row3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}

/* ── MODAL ── */
.overlay{position:fixed;inset:0;background:rgba(28,56,62,.35);display:flex;align-items:center;justify-content:center;z-index:200;padding:20px;backdrop-filter:blur(2px)}
.modal{background:var(--white);border-radius:var(--r-xl);box-shadow:var(--sh-lg);width:100%;max-width:540px;max-height:90vh;display:flex;flex-direction:column}
.modal-lg{max-width:700px}
.modal-header{padding:20px 24px;border-bottom:1px solid var(--line-soft);display:flex;align-items:center;justify-content:space-between;flex-shrink:0}
.modal-title{font-size:18px;font-weight:700;letter-spacing:-.2px;color:var(--ink)}
.modal-body{padding:24px;overflow-y:auto;flex:1}
.modal-footer{padding:16px 24px;border-top:1px solid var(--line-soft);display:flex;justify-content:flex-end;gap:10px;flex-shrink:0}

/* ── GRID UTILS ── */
.g2{display:grid;grid-template-columns:1fr 1fr;gap:18px}
.g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:18px}
.mb3{margin-bottom:12px}.mb4{margin-bottom:16px}.mb5{margin-bottom:20px}
.flex{display:flex}.fac{align-items:center}.gap2{gap:8px}.gap3{gap:12px}.jsb{justify-content:space-between}
.text-sm{font-size:12.5px}.text-xs{font-size:11.5px}.text-muted{color:var(--slate)}.text-xs-muted{font-size:11px;color:var(--slate)}
.font-bold{font-weight:600}.font-serif{font-family:var(--serif)}

/* ── RECALL ITEMS ── */
.recall-item{display:flex;align-items:center;gap:12px;padding:12px 16px;border:1px solid var(--line);border-radius:var(--r-md);margin-bottom:8px;background:var(--white);cursor:pointer;transition:all .15s}
.recall-item:hover{border-color:var(--azzurro-soft);box-shadow:var(--sh-md);background:var(--azzurro-wash2)}
.recall-urgency{width:10px;height:10px;border-radius:50%;flex-shrink:0}

/* ── PIANO ITEMS ── */
.piano-item{display:flex;align-items:center;gap:11px;padding:11px 14px;border:1px solid var(--line);border-radius:var(--r-md);margin-bottom:7px;background:var(--white)}
.piano-item.done{opacity:.6}
.piano-check{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer;transition:all .15s}
.piano-check.done{background:var(--st-concluso);color:#fff}
.piano-check.todo{background:var(--mist);border:2px solid var(--line)}
.piano-check.todo:hover{border-color:var(--petrolio)}

/* ── AGENDA ── */
.agenda-grid{display:grid;grid-template-columns:60px 1fr 1fr 1fr;gap:0}
.agenda-header{padding:10px 12px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--slate);background:var(--mist);border:1px solid var(--line);text-align:center}
.agenda-time{padding:4px 8px;font-size:11.5px;color:var(--slate);border:1px solid var(--line);text-align:right;background:var(--white)}
.agenda-cell{border:1px solid var(--line);min-height:26px;position:relative;background:var(--white)}
.agenda-slot{position:absolute;inset:2px;border-radius:var(--r-sm);padding:4px 8px;font-size:11px;font-weight:500;overflow:hidden;cursor:pointer}
.slot-igiene{background:var(--st-da-eseguire-bg);color:#2C6B77;border-left:3px solid var(--st-da-eseguire)}
.slot-produzione{background:var(--st-concluso-bg);color:#2F7D63;border-left:3px solid var(--st-concluso)}
.slot-estetica{background:#F0ECF8;color:#5B2D8B;border-left:3px solid #9B59B6}
.slot-acquisizione{background:var(--st-in-corso-bg);color:#8A5E12;border-left:3px solid var(--st-in-corso)}
.slot-noshow{background:var(--st-sospeso-bg);color:#9B463C;border-left:3px solid var(--st-sospeso);opacity:.75}
.slot-incerto{background:#FEF9C3;color:#854D0E;border-left:3px solid #CA8A04}
.slot-arrivato{background:var(--azzurro-wash);color:var(--petrolio-deep);border-left:3px solid var(--azzurro)}
.slot-in-corso{background:#FEF3C7;color:#92400E;border-left:3px solid #F59E0B}
.slot-completato{background:var(--mist);color:var(--slate);border-left:3px solid var(--gray-200);opacity:.8}
.slot-controllo{background:var(--azzurro-wash2);color:var(--petrolio-deep);border-left:3px solid var(--azzurro-soft)}

/* ── TABS ── */
.tabs{display:flex;gap:4px;background:var(--mist);border-radius:var(--r-md);padding:4px;margin-bottom:18px}
.tab{padding:7px 16px;border-radius:var(--r-sm);font-size:13px;font-weight:500;cursor:pointer;color:var(--slate);transition:all .15s}
.tab.active{background:var(--white);color:var(--ink);font-weight:600;box-shadow:var(--sh-sm)}

/* ── LEVEL BADGES ── */
.lvl-badge{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:var(--r-pill);font-size:10px;font-weight:700;letter-spacing:.2px}
.lvl-1{background:var(--st-concluso-bg);color:#2F7D63}
.lvl-2{background:var(--st-in-corso-bg);color:#8A5E12}
.lvl-3{background:var(--st-sospeso-bg);color:#9B463C}
.lvl-4{background:var(--st-da-eseguire-bg);color:#2C6B77}

/* ── MISC ── */
.divider{border:none;border-top:1px solid var(--line);margin:16px 0}
.empty{text-align:center;padding:40px 20px;color:var(--slate);font-size:13px}
.pill-tipo{display:inline-block;padding:3px 10px;border-radius:var(--r-pill);font-size:11px;font-weight:600}
.section-title{font-family:var(--sans);font-size:15px;font-weight:700;margin-bottom:12px;color:var(--ink)}
.alert-banner{background:var(--st-in-corso-bg);border:1px solid #f0d999;border-radius:var(--r-md);padding:12px 16px;font-size:12.5px;color:#8A5E12;display:flex;align-items:center;gap:8px;margin-bottom:16px}
.alert-banner.red{background:var(--st-sospeso-bg);border-color:#f0c8c4;color:#9B463C}
.genya-bar{background:linear-gradient(135deg,var(--petrolio-deep),var(--petrolio));border-radius:var(--r-lg);padding:18px 22px;color:#fff;margin-bottom:18px;display:flex;align-items:center;justify-content:space-between}
.dot{width:8px;height:8px;border-radius:50%;display:inline-block}
.dot-green{background:var(--st-concluso)}.dot-yellow{background:var(--st-in-corso)}
.rank-bar{height:5px;background:var(--mist);border-radius:var(--r-pill);overflow:hidden;flex:1}
.rank-fill{height:100%;background:var(--petrolio);border-radius:var(--r-pill)}
.rank-num{width:22px;height:22px;border-radius:50%;background:var(--mist);display:flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:700;color:var(--slate);flex-shrink:0}
.rank-num.gold{background:var(--st-in-corso-bg);color:#8A5E12}
.pacchetto-card{border:1px solid var(--line);border-radius:var(--r-lg);overflow:hidden;background:var(--white);box-shadow:var(--sh-sm)}
.pacchetto-head{padding:18px 20px;color:#fff}
.pacchetto-body{padding:18px 20px}
.pacchetto-feat{font-size:12.5px;color:var(--slate);padding:4px 0;display:flex;align-items:flex-start;gap:7px}
/* alert msgs */
.alert-success{background:var(--st-concluso-bg);border:1px solid #a8d8c0;border-radius:var(--r-md);padding:10px 14px;font-size:12.5px;color:#2F7D63}
.alert-error{background:var(--st-sospeso-bg);border:1px solid #f0c8c4;border-radius:var(--r-md);padding:10px 14px;font-size:12.5px;color:#9B463C}
/* avatar */
.avatar{width:30px;height:30px;border-radius:var(--r-pill);display:grid;place-items:center;font-weight:700;font-size:11px;color:#fff;flex-shrink:0}
/* incassi chart */
.grid-main{display:grid;grid-template-columns:1.55fr 1fr;gap:18px;margin-top:18px}
.chart{display:flex;align-items:flex-end;gap:14px;height:180px;padding:8px 0 0}
.bar-col{flex:1;display:flex;flex-direction:column;align-items:center;gap:8px;height:100%;justify-content:flex-end}
.bar-rect{width:100%;max-width:46px;border-radius:10px 10px 4px 4px;background:linear-gradient(var(--azzurro-soft),var(--azzurro));min-height:8px}
.bar-rect.hi{background:linear-gradient(var(--teal),var(--petrolio))}
.bar-m{font-size:11.5px;color:var(--slate);font-weight:600}
/* today's agenda in dashboard */
.dash-agenda-item{display:flex;gap:14px;padding:13px 0;border-bottom:1px solid var(--line-soft);align-items:flex-start}
.dash-agenda-item:last-child{border-bottom:0}
.dash-agenda-rail{width:3px;border-radius:3px;align-self:stretch;flex-shrink:0;margin-top:2px}
.dash-agenda-time{font-size:13px;font-weight:700;color:var(--petrolio-deep);width:46px;font-variant-numeric:tabular-nums;flex-shrink:0;padding-top:1px}
.dash-agenda-who{font-size:13.5px;font-weight:600;color:var(--ink);line-height:1.3}
.dash-agenda-what{font-size:12px;color:var(--slate);margin-top:2px}

/* ── ANIMATIONS ── */
/* Niente transform qui: con animation-fill-mode:forwards il motore di rendering lo lascia
   applicato come matrice identità anche a fine animazione — visivamente invisibile, ma crea
   comunque un nuovo sistema di riferimento e rompe position:fixed di qualsiasi modale dentro
   la card (appare "incollato" in fondo alla card invece che centrato sullo schermo).
   Solo dissolvenza, niente scorrimento. */
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
.page>*{animation:fadeIn .2s ease forwards}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
.pulse{animation:pulse 2s infinite}

/* ── HAMBURGER ── */
.hamburger{display:none;align-items:center;justify-content:center;width:44px;height:44px;border:none;background:transparent;cursor:pointer;border-radius:var(--r-sm);color:var(--ink);padding:0;flex-shrink:0;-webkit-tap-highlight-color:transparent}
.hamburger:hover{background:var(--mist)}

/* ── SIDEBAR BACKDROP ── */
.sidebar-backdrop{display:none;position:fixed;inset:0;background:rgba(0,0,0,.32);z-index:149;-webkit-backdrop-filter:blur(1px);backdrop-filter:blur(1px)}
.sidebar-backdrop.open{display:block}

/* ── TAP HIGHLIGHT (globale: rimuove il flash grigio iOS al tap) ── */
button,a,[role="button"],.nav-item,.btn,.notif-btn,.tab,.recall-item,.piano-item{-webkit-tap-highlight-color:transparent}

/* ── iOS: layout height — dvh si adatta alla barra Safari che appare/scompare ── */
.layout{height:100dvh}

/* ── iOS SCROLLING FLUIDO ── */
.page,.sidebar,.modal-body,.table-wrap{-webkit-overflow-scrolling:touch}
/* overscroll-behavior:contain SOLO sui contenitori con vero scroll verticale (page/sidebar/modal):
   su .table-wrap blocca la rotella del mouse quando la tabella non ha overflow verticale proprio,
   impedendo lo scroll della pagina sottostante */
.page,.sidebar,.modal-body{overscroll-behavior:contain}

/* ═══════════════════════════════════════════════════════════════
   RESPONSIVE MOBILE — regole minime, sicure, senza effetti collaterali
   ═══════════════════════════════════════════════════════════════ */

/* Box model corretto globalmente: padding NON gonfia la larghezza */
*,*::before,*::after{box-sizing:border-box}

@media(max-width:1024px){
  /* ── Sidebar: drawer da sinistra ── */
  .layout{grid-template-columns:1fr}
  .sidebar{
    position:fixed;left:0;top:0;height:100%;
    z-index:150;
    transform:translateX(-100%);
    transition:transform .25s cubic-bezier(.4,0,.2,1);
    box-shadow:var(--sh-lg);
    width:var(--sidebar);
    padding-top:max(22px,calc(12px + env(safe-area-inset-top,0px)))
  }
  .sidebar.sidebar-open{transform:translateX(0)}
  .hamburger{display:flex}

  /* ── Topbar — notch/Dynamic Island ── */
  .topbar{padding:max(10px,calc(6px + env(safe-area-inset-top,0px))) 14px 10px;gap:8px}
  .topbar-search{min-width:0;max-width:200px;flex-shrink:1}

  /* ── Pagina — bottom nav + home indicator ── */
  .page{padding:16px 12px max(76px,calc(56px + env(safe-area-inset-bottom,0px)))}

  /* ── Header card e barre azioni: vanno a capo invece di tagliarsi ── */
  .card-header{flex-wrap:wrap}
  .card-header>div{flex-wrap:wrap}

  /* ── Griglie: da desktop a mobile ── */
  .stats-grid{grid-template-columns:1fr 1fr;gap:10px}
  .stat{padding:14px 16px}
  .form-row,.form-row3,.g2,.g3{grid-template-columns:1fr}
  .grid-main{grid-template-columns:1fr}
  .riunito-split{
    grid-template-columns:1fr!important;
    height:auto!important;
    overflow:visible!important
  }
  .riunito-split>:first-child{
    max-height:300px;
    overflow-y:auto;
    -webkit-overflow-scrolling:touch
  }

  /* ── Nav items: area tap ampia ── */
  .nav-item{min-height:44px}
  .notif-btn{min-width:44px;min-height:44px;padding:8px}

  /* ── Form: previene zoom iOS al focus ── */
  .form-input,.form-select,.form-textarea{font-size:16px}

  /* ── Modal ── */
  .modal{max-width:calc(100vw - 20px)}

  /* ── Tab bar: scroll interno senza wrapping ── */
  .tabs{overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;flex-wrap:nowrap}
  .tabs::-webkit-scrollbar{display:none}
  .tab{flex-shrink:0;white-space:nowrap}

  /* ── Agenda: griglia oraria visibile (scroll orizzontale se serve), nascondi solo le viste multi-colonna ── */
  .agenda-week-wrap{display:none!important}
  .agenda-vista-multi{display:none!important}
  .agenda-col-riunito,.agenda-col-tipo{display:none!important}

  /* ── Foglio Giornaliere: troppo largo per mobile ── */
  .foglio-table-wrap{display:none!important}
  .foglio-mobile-note{display:block!important}
}

@media(max-width:600px){
  /* ── Topbar compatta ── */
  .topbar{padding:6px 10px;gap:6px}
  .topbar-title{font-size:16px}
  .topbar-search{display:none}

  /* ── Pagina ── */
  .page{padding:12px 10px max(76px,calc(56px + env(safe-area-inset-bottom,0px)))}
  .stats-grid{gap:8px}
  .stat{padding:12px}
  .card-header{padding:12px 14px}

  /* ── Nasconde testo lungo nel bottone topbar ── */
  .btn-label{display:none}

  /* ── Modale dal basso (bottom sheet) ── */
  .overlay{align-items:flex-end;padding:0}
  .modal{
    border-radius:20px 20px 0 0;
    max-width:100%;
    width:100%;
    max-height:92dvh
  }
  .modal-footer{
    flex-direction:column-reverse;
    gap:8px;
    padding:12px 16px max(12px,env(safe-area-inset-bottom,0px))
  }
  .modal-footer .btn{width:100%;justify-content:center}

  /* ── Notifiche dal basso ── */
  .notif-dropdown{
    position:fixed;
    bottom:0;left:0;right:0;
    width:100%;
    border-radius:20px 20px 0 0;
    max-height:65dvh;
    overflow-y:auto;
    -webkit-overflow-scrolling:touch;
    padding-bottom:max(8px,env(safe-area-inset-bottom,0px))
  }

  /* ── Tabelle dentro .table-wrap: schede impilate, niente scroll laterale ──
     Ogni <td> con data-label diventa una riga etichetta/valore; la prima colonna
     resta il "titolo" della scheda, l'ultima (di solito azioni) si stacca in fondo. */
  .table-wrap table thead{display:none}
  .table-wrap table, .table-wrap tbody, .table-wrap tr{display:block;width:100%}
  .table-wrap table{min-width:0}
  .table-wrap tr{padding:12px 4px;border-bottom:1px solid var(--line-soft)}
  .table-wrap td{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:3px 0;border:none;text-align:right;font-size:13px;width:auto!important;min-width:0!important}
  .table-wrap td::before{content:attr(data-label);font-size:11px;font-weight:600;color:var(--text3);text-align:left;flex-shrink:0}
  .table-wrap td:first-child{display:block;text-align:left;padding-bottom:6px}
  .table-wrap td:first-child::before{display:none}
  .table-wrap td:last-child{border-top:1px solid var(--line-soft);margin-top:6px;padding-top:8px}
  .table-wrap td:last-child::before{display:none}
  .table-wrap td[colspan]{display:block;text-align:center;border:none;padding:0}
  /* celle con contenuto ricco (form/pulsanti multipli): etichetta sopra, contenuto sotto a piena larghezza */
  .table-wrap td.td-stack{display:block;text-align:left;padding-top:6px}
  .table-wrap td.td-stack::before{display:block;margin-bottom:4px}

  /* ── Agenda dettaglio: tabella nascosta, cards visibili ── */
  .agenda-detail-table{display:none!important}
  .agenda-detail-cards{display:block!important}
}

/* ── AGENDA DETAIL — tabella su desktop, cards su mobile ── */
.agenda-detail-table{display:block}
.agenda-detail-cards{display:none}
@media(max-width:1024px){
  .agenda-detail-table{display:none!important}
  .agenda-detail-cards{display:block}
}
.aac{padding:14px 16px;border-bottom:1px solid var(--line-soft)}
.aac:last-child{border-bottom:none}
.aac-top{display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap}
.aac-time{font-size:13px;font-weight:700;color:var(--petrolio-deep);font-variant-numeric:tabular-nums;white-space:nowrap}
.aac-sep{color:var(--line);font-size:13px}
.aac-riunito{font-size:11px;color:var(--slate);background:var(--mist);padding:2px 8px;border-radius:20px;flex-shrink:0}
.aac-tipo-badge{font-size:11px;font-weight:600;padding:2px 8px;border-radius:20px;flex-shrink:0}
.aac-nome{font-size:15px;font-weight:700;color:var(--ink);line-height:1.3;margin-bottom:2px}
.aac-nome.link{color:var(--petrolio);cursor:pointer;text-decoration:none}
.aac-sub{font-size:12px;color:var(--slate);margin-bottom:10px;min-height:18px}
.aac-stato-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.aac-stato-row .form-select{min-height:36px;font-size:13px;flex:1;min-width:130px}
.aac-btn-row{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
.aac-btn-row .btn{min-height:36px;font-size:12px;padding:6px 12px}
.aac-footer{display:flex;gap:6px;padding-top:10px;border-top:1px solid var(--line-soft)}
.aac-footer .btn{flex:1;min-height:40px;justify-content:center;font-size:12.5px}

/* ── BOTTOM NAV (iPhone / mobile) ── */
.bottom-nav{
  display:none;
  position:fixed;bottom:0;left:0;right:0;
  background:rgba(255,255,255,.92);
  -webkit-backdrop-filter:saturate(180%) blur(12px);
  backdrop-filter:saturate(180%) blur(12px);
  border-top:1px solid var(--line);
  z-index:90
}
.bottom-nav-inner{
  display:flex;align-items:stretch;
  padding-bottom:env(safe-area-inset-bottom,0px)
}
.bottom-nav-item{
  flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:3px;padding:8px 2px;min-height:52px;
  border:none;background:transparent;cursor:pointer;
  color:var(--slate);font-size:10px;font-weight:500;font-family:var(--sans);
  -webkit-tap-highlight-color:transparent;
  transition:color .1s,opacity .1s;
  letter-spacing:.01em;white-space:nowrap
}
.bottom-nav-item:active{opacity:.6}
.bottom-nav-item.active{color:var(--petrolio)}
.bottom-nav-item.active svg{color:var(--petrolio)}
@media(max-width:1024px){.bottom-nav{display:block}}
`;

// ─── API FETCH ────────────────────────────────────────────────────────────────
const apiFetch = (url, opts = {}) => {
  const token = localStorage.getItem("gestionale_token");
  return fetch(url, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(opts.headers || {}),
    },
  });
};

// ─── XLSX UTILS ───────────────────────────────────────────────────────────────
const parseXlsxFile = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const wb = XLSX.read(e.target.result, { type: 'array', raw: false });
      const ws = wb.Sheets[wb.SheetNames[0]];
      resolve(XLSX.utils.sheet_to_json(ws, { defval: '' }));
    } catch (err) { reject(err); }
  };
  reader.onerror = reject;
  reader.readAsArrayBuffer(file);
});

const xlsCol = (row, ...keys) => {
  for (const [k, v] of Object.entries(row)) {
    if (keys.some(key => k.toLowerCase().replace(/[\s_]/g,'') === key.toLowerCase().replace(/[\s_]/g,''))) {
      const val = String(v||'').trim();
      if (val) return val;
    }
  }
  return '';
};

const parseDataIt = (s) => {
  if (!s) return null;
  s = String(s).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/);
  if (m) {
    const [, d, mo, y] = m;
    return `${y.length===2?`19${y}`:y}-${mo.padStart(2,'0')}-${d.padStart(2,'0')}`;
  }
  return null;
};

const mapListinoRow = (row) => {
  // Cerca la descrizione con molti alias italiani, poi fallback sulla prima colonna testuale lunga
  let descrizione = xlsCol(row,
    'descrizione','description','denominazione','denominazionedellaprestazione',
    'nome','nomeprestazione','prestazione','prestazioneodontoiatrica',
    'voce','name','atto','titolo','descrizioneprestazione','testo',
  );
  if (!descrizione) {
    for (const [, v] of Object.entries(row)) {
      const s = String(v||'').trim();
      if (s && isNaN(parseFloat(s)) && s.length > 3) { descrizione = s; break; }
    }
  }
  return {
    codice:    xlsCol(row,'codice','code','cod','sigla','n','numero','codiceprestazione','codicenomenclatore','codiceatto') || null,
    descrizione,
    prezzo:    parseFloat(String(xlsCol(row,'prezzo','price','importo','tariffa','tariffario','costo','euro','valore','€')).replace(',','.')) || 0,
    costo_materiali_default: parseFloat(String(xlsCol(row,'costo_materiali','costomateriali','costo','materiali','costomat','costo_mat')).replace(',','.')) || 0,
    categoria: xlsCol(row,'categoria','category','tipo','gruppo','reparto','branca','area','sezione','specialita') || null,
  };
};

const mapPazienteRow = (row) => {
  let nome    = xlsCol(row,'nome','name','firstname','first_name','pazientenome','primo nome');
  let cognome = xlsCol(row,'cognome','surname','lastname','last_name','pazientecognome','secondo nome');
  // Colonna unica "Cognome Nome" o "Nome Cognome" (nominativo, paziente, anagrafica…)
  if (!nome || !cognome) {
    const combined = xlsCol(row,
      'nominativo','paziente','anagrafica','intestatario','paziente','cliente',
      'cognomenome','nomecognome','nomeecognome','cognomeenome','descrizionepaziente',
    );
    if (combined) {
      const parts = combined.trim().split(/\s+/);
      if (parts.length >= 2) {
        // I gestionali italiani tipicamente mettono COGNOME prima
        if (!cognome) cognome = parts[0];
        if (!nome)    nome    = parts.slice(1).join(' ');
      } else if (parts.length === 1) {
        if (!cognome) cognome = parts[0];
      }
    }
  }
  return {
    nome,
    cognome,
    data_nascita: parseDataIt(xlsCol(row,'data_nascita','nascita','birth_date','datanascita','dob','data di nascita')) || null,
    telefono:     xlsCol(row,'telefono','tel','phone','cellulare','mobile','cell','numero','recapito') || null,
    email:        xlsCol(row,'email','mail','e-mail','posta elettronica') || null,
    cf:           xlsCol(row,'cf','codice_fiscale','codicefiscale','fiscal_code','codicefis','c.f.','cf paziente') || null,
    note:         xlsCol(row,'note','notes','annotazioni','memo','osservazioni') || null,
  };
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const recallUrgency = (p) => {
  if (!p.ultima_visita) return null;
  const m = monthsAgo(p.ultima_visita);
  if (m >= 12) return { level: "alta", color: "#DC2626", label: `${m} mesi fa` };
  if (m >= 9)  return { level: "media", color: "#D97706", label: `${m} mesi fa` };
  if (m >= 6)  return { level: "bassa", color: "#16A34A", label: `${m} mesi fa` };
  return null;
};

const abbScadenza = (pid) => {
  const pk = PACCHETTI.find(p => p.id === pid);
  if (!pk) return null;
  const days = Math.floor((new Date(pk.scadenza) - Date.now()) / 86400000);
  if (days < 0)  return { stato: "scaduto",  color: "bg-red",    days };
  if (days <= 30) return { stato: "scadenza", color: "bg-orange", days };
  return { stato: "attivo", color: "bg-green", days };
};

const scoreBadge = (s) => {
  if (s >= 70) return "high";
  if (s >= 40) return "med";
  return "low";
};

// ─── LOGIN SCREEN ─────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Credenziali non valide"); return; }
      onLogin(data.token, data.utente);
    } catch {
      setError("Errore di connessione al server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{CSS}</style>
      <div style={{ height:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"linear-gradient(160deg, var(--white) 0%, var(--azzurro-wash2) 100%)" }}>
        <div style={{ width:380 }}>
          <div style={{ textAlign:"center", marginBottom:32 }}>
            <img src="/sardent-logo.png" alt="Sardent" style={{ width:56, height:56, objectFit:"contain", marginBottom:16, borderRadius:12 }} onError={e=>{ e.target.style.display='none'; }} />
            <div style={{ fontFamily:"var(--serif)", fontStyle:"italic", fontSize:28, fontWeight:500, letterSpacing:"-.4px", color:"var(--ink)", lineHeight:1.1 }}>Sardent</div>
            <div style={{ fontSize:11, color:"var(--slate)", textTransform:"uppercase", letterSpacing:".1em", marginTop:5 }}>F.lli Pintadu · Gestionale</div>
          </div>
          <div className="card" style={{ padding:"32px 36px", borderRadius:"var(--r-xl)" }}>
            <form onSubmit={submit}>
              <div className="form-group">
                <label className="form-label">Username o email</label>
                <input className="form-input" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} autoFocus autoComplete="username" />
              </div>
              <div className="form-group" style={{ marginBottom:22 }}>
                <label className="form-label">Password</label>
                <input type="password" className="form-input" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} autoComplete="current-password" />
              </div>
              {error && (
                <div className="alert-error" style={{ marginBottom:14 }}>{error}</div>
              )}
              <button type="submit" className="btn btn-primary" style={{ width:"100%", justifyContent:"center", padding:"12px 18px", fontSize:14 }} disabled={loading}>
                {loading ? "Accesso in corso…" : "Accedi"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── SELETTORE PRESTAZIONI AGGIUNTIVE ─────────────────────────────────────────
// ─── LAVORI INCERTI ───────────────────────────────────────────────────────────
// Un lavoro può essere: certo / eventuale (solo se serve) / alternativa (oppure X) /
// con supplemento (es. stabilizzazione su locator). Si salva nei campi già esistenti
// alt_descrizione + alt_importo di piani_cura / odontogramma_lavori / preventivi_voci:
//   eventuale   → alt_descrizione = 'Non necessario', alt_importo = 0
//   supplemento → alt_descrizione = '+ <descrizione>', alt_importo = prezzo + supplemento
//   alternativa → alt_descrizione = <altra prestazione>, alt_importo = suo prezzo
const ALT_EVENTUALE = 'Non necessario';
const tipoAlt = (desc, imp) => {
  if (!desc) return 'certo';
  if (desc === ALT_EVENTUALE) return 'eventuale';
  if (desc.startsWith('+ ')) return 'supplemento';
  return 'alternativa';
};
const rangeVoce = (imp, altDesc, altImp) => {
  const a = Number(imp) || 0;
  if (altDesc === ALT_EVENTUALE) return [0, a];           // "solo se serve": da 0 al prezzo pieno
  if (!altDesc || altImp == null || altImp === '') return [a, a];
  const b = Number(altImp) || 0;
  return [Math.min(a, b), Math.max(a, b)];
};
const eurIt = (n) => '€' + (Number(n) || 0).toLocaleString('it-IT', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const fmtRangeIt = (min, max) => min === max ? eurIt(min) : `da ${eurIt(min)} a ${eurIt(max)}`;
const ALT_BADGE = { eventuale: 'solo se serve', supplemento: 'opzionale', alternativa: 'incerto' };
// Testo descrittivo dell'incertezza (usato a schermo e nelle stampe)
const altTesto = (desc, altImp, base) => {
  const t = tipoAlt(desc, altImp);
  if (t === 'eventuale')   return 'solo se necessario';
  if (t === 'supplemento') return `${desc.slice(2)}: + ${eurIt((Number(altImp) || 0) - (Number(base) || 0))}`;
  if (t === 'alternativa') return `oppure: ${desc} — ${eurIt(altImp)}`;
  return '';
};

// Range totale di un preventivo salvato: voci comuni + opzione accettata (o la prima).
// Senza voci incerte restituisce [totale, totale] (identico a prima).
const rangePreventivo = (pr) => {
  const voci = pr?.voci || [];
  if (!voci.some(v => v.alt_descrizione)) { const t = Number(pr?.totale) || 0; return [t, t]; }
  const opBase = pr.opzione_accettata || (pr.opzioni || ['A'])[0];
  return voci.filter(v => !v.opzione || v.opzione === opBase).reduce(([a, b], v) => {
    const [x, y] = v.opzione ? [Number(v.importo) || 0, Number(v.importo) || 0] : rangeVoce(v.importo, v.alt_descrizione, v.alt_importo);
    return [a + x, b + y];
  }, [0, 0]);
};
const totPreventivoTxt = (pr) => { const [a, b] = rangePreventivo(pr); return fmtRangeIt(a, b); };

// Riga HTML di una voce di preventivo per la stampa (con eventuale incertezza sotto)
const escHtml = (x) => String(x ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const vRigaStampa = (v) => {
  const t = tipoAlt(v.alt_descrizione, v.alt_importo);
  const hasAlt = t !== 'certo';
  const destra = t === 'eventuale' ? '€0 se non serve'
               : t === 'supplemento' ? `totale ${eurIt(v.alt_importo)}`
               : t === 'alternativa' ? eurIt(v.alt_importo) : '';
  const alt = hasAlt
    ? `<tr><td style="padding:3px 0 6px 18px;border-bottom:1px solid #eee;font-size:11px;color:#92400e;font-style:italic">
        ↕ ${escHtml(altTesto(v.alt_descrizione, v.alt_importo, v.importo))}
        <span style="color:#bbb;margin:0 4px">|</span>☐ confermato</td>
       <td style="text-align:right;padding:3px 0 6px;border-bottom:1px solid #eee;font-size:11px;color:#92400e;white-space:nowrap">${destra}</td></tr>`
    : '';
  return `<tr><td style="padding:6px 0;border-bottom:${hasAlt?'none':'1px solid #eee'};font-size:13px">
      ${escHtml(v.descrizione)}${hasAlt?` <span style="font-size:10px;color:#d97706;background:#fef3c7;padding:1px 5px;border-radius:3px;font-weight:600">${ALT_BADGE[t]}</span>`:''}
    </td>
    <td style="text-align:right;padding:6px 0;border-bottom:${hasAlt?'none':'1px solid #eee'};white-space:nowrap;font-size:13px">€${Number(v.importo).toFixed(2)}</td></tr>${alt}`;
};

// Selettore "tipo di lavoro" — Certo / Eventuale / Alternativa / Con supplemento
function IncertoPicker({ prezzo, prestazione, listino, altDescrizione, altImporto, onChange, compact=false }) {
  const base = parseFloat(prezzo) || 0;
  const [modo, setModo] = useState(tipoAlt(altDescrizione, altImporto));
  const [supp, setSupp] = useState(() => tipoAlt(altDescrizione, altImporto) === 'supplemento'
    ? { desc: altDescrizione.slice(2), imp: String((Number(altImporto) || 0) - base) }
    : { desc: prestazione?.supplemento_descrizione || '', imp: prestazione?.supplemento_importo != null ? String(Number(prestazione.supplemento_importo)) : '' });
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);
  const altRef = useRef({ desc: tipoAlt(altDescrizione, altImporto) === 'alternativa' ? altDescrizione : '', imp: tipoAlt(altDescrizione, altImporto) === 'alternativa' ? String(altImporto ?? '') : '' });
  const [alt, setAlt] = useState(altRef.current);

  const emitSupp = (s, b = base) => {
    const imp = parseFloat(s.imp);
    if (!s.desc.trim() || isNaN(imp)) { onChange(null, null); return; }
    onChange('+ ' + s.desc.trim(), b + imp);
  };
  const emitAlt = (a) => {
    if (!a.desc.trim() || a.imp === '' || isNaN(parseFloat(a.imp))) { onChange(null, null); return; }
    onChange(a.desc.trim(), parseFloat(a.imp));
  };

  // Se cambia il prezzo base, il totale "con supplemento" va ricalcolato
  useEffect(() => { if (modo === 'supplemento') emitSupp(supp, base); }, [base]); // eslint-disable-line
  // Se cambia la prestazione, riprendi il supplemento di default dal listino
  useEffect(() => {
    if (!prestazione) return;
    const s = { desc: prestazione.supplemento_descrizione || '', imp: prestazione.supplemento_importo != null ? String(Number(prestazione.supplemento_importo)) : '' };
    setSupp(s);
    if (modo === 'supplemento') emitSupp(s);
  }, [prestazione?.id]); // eslint-disable-line

  const scegli = (m) => {
    setModo(m);
    if (m === 'certo') onChange(null, null);
    else if (m === 'eventuale') onChange(ALT_EVENTUALE, 0);
    else if (m === 'supplemento') emitSupp(supp);
    else emitAlt(alt);
  };

  const [min, max] = modo === 'certo' ? [base, base] : rangeVoce(base, altDescrizione, altImporto);
  const haSuppListino = prestazione?.supplemento_importo != null;
  const MODI = [['certo', 'Certo'], ['eventuale', 'Solo se serve'], ['alternativa', 'Alternativa'], ['supplemento', 'Con supplemento']];
  const items = q ? listino.filter(l => l.attivo !== false && l.descrizione.toLowerCase().includes(q.toLowerCase())).slice(0, 12) : [];

  return (
    <div style={{ marginBottom: compact ? 0 : 12 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text2)', marginBottom: 5 }}>Il lavoro è…</div>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {MODI.map(([m, l]) => (
          <button key={m} type="button" onClick={() => scegli(m)}
            style={{ fontSize: 11.5, fontWeight: 600, padding: '5px 10px', borderRadius: 999, cursor: 'pointer',
              border: `1px solid ${modo === m ? 'var(--accent)' : 'var(--border)'}`,
              background: modo === m ? 'var(--accent)' : 'transparent', color: modo === m ? '#fff' : 'var(--text2)' }}>
            {l}{m === 'supplemento' && haSuppListino && modo !== m ? ` (+${eurIt(prestazione.supplemento_importo)})` : ''}
          </button>
        ))}
      </div>
      {modo === 'certo' && haSuppListino && (
        <div style={{ marginTop: 6, fontSize: 11.5, color: '#92400e' }}>
          Disponibile: {prestazione.supplemento_descrizione} + {eurIt(prestazione.supplemento_importo)} —{' '}
          <a href="#" onClick={e => { e.preventDefault(); scegli('supplemento'); }} style={{ color: 'var(--accent)', fontWeight: 600 }}>proponilo</a>
        </div>
      )}
      {modo === 'eventuale' && (
        <div style={{ marginTop: 6, fontSize: 11.5, color: 'var(--text3)' }}>Si fa solo se necessario: nel preventivo conta da €0 al prezzo pieno.</div>
      )}
      {modo === 'supplemento' && (
        <div style={{ marginTop: 6, display: 'flex', gap: 6, alignItems: 'center' }}>
          <input className="form-input" style={{ flex: 1, fontSize: 12 }} placeholder="Es. Con stabilizzazione su locator"
            value={supp.desc} onChange={e => { const s = { ...supp, desc: e.target.value }; setSupp(s); emitSupp(s); }} />
          <span style={{ fontSize: 12, color: 'var(--text3)' }}>+ €</span>
          <input type="number" className="form-input" style={{ width: 80, fontSize: 12 }} value={supp.imp}
            onChange={e => { const s = { ...supp, imp: e.target.value }; setSupp(s); emitSupp(s); }} />
        </div>
      )}
      {modo === 'alternativa' && (
        <div style={{ marginTop: 6 }}>
          <div style={{ position: 'relative' }}>
            <input className="form-input" style={{ fontSize: 12 }} placeholder="oppure… (cerca nel listino o scrivi)"
              value={alt.desc}
              onChange={e => { const a = { ...alt, desc: e.target.value }; setAlt(a); setQ(e.target.value); setFocus(true); emitAlt(a); }}
              onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 200)} />
            {focus && items.length > 0 && (
              <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 400, background: '#fff', border: '1px solid var(--border)',
                borderRadius: 6, boxShadow: '0 4px 12px rgba(0,0,0,.1)', maxHeight: 180, overflowY: 'auto' }}>
                {items.map(l => (
                  <div key={l.id} onMouseDown={e => { e.preventDefault(); const a = { desc: l.descrizione, imp: String(Number(l.prezzo) || 0) }; setAlt(a); setQ(''); setFocus(false); emitAlt(a); }}
                    style={{ display: 'flex', gap: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 12, borderBottom: '1px solid var(--border)' }}>
                    <span style={{ flex: 1 }}>{l.descrizione}</span>
                    <span style={{ fontWeight: 600, color: 'var(--accent)' }}>{eurIt(l.prezzo)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 5 }}>
            <span style={{ fontSize: 12, color: 'var(--text3)' }}>Prezzo alternativa €</span>
            <input type="number" className="form-input" style={{ width: 90, fontSize: 12 }} value={alt.imp}
              onChange={e => { const a = { ...alt, imp: e.target.value }; setAlt(a); emitAlt(a); }} />
          </div>
        </div>
      )}
      {modo !== 'certo' && (
        <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text2)' }}>
          Nel preventivo: <strong>{fmtRangeIt(min, max)}</strong>
        </div>
      )}
    </div>
  );
}

// Usato nei form appuntamento (Riunito, Scheda Paziente, Agenda) per aggiungere
// più prestazioni allo stesso appuntamento, oltre a quella "principale" già
// selezionata — così in agenda si vede a colpo d'occhio tutto ciò che il
// paziente deve fare in quello slot.
// Denti in numerazione FDI, nell'ordine in cui si guardano in bocca (superiore 1.8→2.8, inferiore 4.8→3.8)
const DENTI_FDI_RIGHE = [
  [18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28],
  [48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38],
].map(r=>r.map(n=>`${String(n)[0]}.${String(n)[1]}`));
const DENTI_FDI_ORDINE = DENTI_FDI_RIGHE.flat();
const ordinaDentiFDI = (arr) => [...arr].sort((a,b)=>DENTI_FDI_ORDINE.indexOf(a)-DENTI_FDI_ORDINE.indexOf(b));

// ── Pazienti: ricerca tollerante e controllo telefono (stesse regole del backend) ──
const normTxtPaz = (t) => String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .replace(/['’]/g,'').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
// true se OGNI parola cercata compare in nome/cognome/CF (qualsiasi ordine) o, per i numeri, nel telefono
const pazCorrisponde = (p, q) => {
  const testo = normTxtPaz(`${p.nome||p.paziente_nome||''} ${p.cognome||p.paziente_cognome||''} ${p.cf||''}`);
  const tel = String(p.telefono||'').replace(/\D/g,'');
  const soloNum = /^[\d\s+\-.()/]+$/.test(String(q).trim());
  if (soloNum) { const d = String(q).replace(/\D/g,'').replace(/^(0039|39)(?=\d{9,})/,''); return d.length>=4 && tel.includes(d); }
  return normTxtPaz(q).split(' ').filter(Boolean).every(w => testo.includes(w));
};
const telValido = (t) => { const n = String(t||'').replace(/\D/g,'').length; return n>=9 && n<=15; };

function ExtraPrestazioniPicker({ listino, value, onChange, excludeId, label='Altre prestazioni' }) {
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);
  const escludi = new Set([excludeId, ...value.map(v=>v.id)].filter(x=>x!=null).map(String));
  const matches = focus
    ? listino.filter(p => !escludi.has(String(p.id)) && (!q || p.descrizione.toLowerCase().includes(q.toLowerCase()))).slice(0,8)
    : [];
  const aggiungi = (p) => {
    onChange([...value, { id:p.id, nome:p.descrizione, durata_minuti:p.durata_minuti||0 }]);
    setQ(''); setFocus(false);
  };
  return (
    <div className="form-group mb3" style={{position:'relative'}}>
      <label className="form-label">{label} <span style={{fontWeight:400,color:'var(--text3)'}}>(opzionale)</span></label>
      {value.length > 0 && (
        <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:6}}>
          {value.map(p=>(
            <span key={p.id} style={{display:'inline-flex',alignItems:'center',gap:5,fontSize:12,padding:'3px 9px',background:'var(--accent-l)',border:'1px solid var(--accent-m)',borderRadius:14}}>
              {p.nome}{p.durata_minuti?<span style={{opacity:.65}}> · {p.durata_minuti}min</span>:null}
              <span style={{cursor:'pointer',fontWeight:700,opacity:.6,lineHeight:1}} onClick={()=>onChange(value.filter(v=>v.id!==p.id))}>×</span>
            </span>
          ))}
        </div>
      )}
      <input className="form-input" placeholder="+ Aggiungi un'altra prestazione…" value={q}
        onChange={e=>setQ(e.target.value)}
        onFocus={()=>setFocus(true)}
        onBlur={()=>setTimeout(()=>setFocus(false),150)}/>
      {focus && matches.length > 0 && (
        <div style={{position:'absolute',zIndex:300,top:'100%',left:0,right:0,background:'white',border:'1px solid var(--border)',borderRadius:6,boxShadow:'0 4px 16px rgba(0,0,0,.12)',maxHeight:180,overflowY:'auto'}}>
          {matches.map(p=>(
            <div key={p.id} onMouseDown={()=>aggiungi(p)} style={{padding:'7px 12px',cursor:'pointer',fontSize:12,borderBottom:'1px solid var(--border)'}}>
              <span style={{fontWeight:600}}>{p.descrizione}</span>
              {p.categoria && <span style={{color:'var(--text3)',marginLeft:6,fontSize:11}}>{p.categoria}</span>}
              <span style={{float:'right',color:'var(--accent)',fontSize:11,fontWeight:600}}>{p.durata_minuti||30} min</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── RIUNITO PAGE ─────────────────────────────────────────────────────────────
function RiunitoPage({ utenteAuth }) {
  const oggi = new Date().toISOString().slice(0, 10);
  const [riunitoNome, setRiunitoNome] = useState("");
  const [appuntamenti, setAppuntamenti] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selApp, setSelApp] = useState(null);
  const [paziente, setPaziente] = useState(null);
  const [piani, setPiani] = useState([]);
  const [preventivi, setPreventivi] = useState([]);
  const [loadingPaz, setLoadingPaz] = useState(false);
  const [editPaz, setEditPaz] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [showNuovoPaz, setShowNuovoPaz] = useState(false);
  const [nuovoPazForm, setNuovoPazForm] = useState({nome:"",cognome:"",telefono:"",email:"",cf:"",data_nascita:"",note:""});
  const [showAddPiano, setShowAddPiano] = useState(false);
  const [nuovoPiano, setNuovoPiano] = useState({descrizione:"",prezzo:"",medico_nome:"",prestazione_id:null,alt_descrizione:null,alt_importo:null});
  const [pianoAltOpen, setPianoAltOpen] = useState(false);
  const [pianoAltQ, setPianoAltQ] = useState('');
  const [pianoAltFocus, setPianoAltFocus] = useState(false);
  const [showAddPrevR, setShowAddPrevR] = useState(false);
  const [nuovoPrevR, setNuovoPrevR] = useState({opzioni:['A'],activeTab:'comune',pianoSel:{},voci:[]});
  const [prevListinoQR, setPrevListinoQR] = useState('');
  const [prevListinoFocusR, setPrevListinoFocusR] = useState(false);
  const [prevAltQR, setPrevAltQR] = useState('');
  const [prevAltFocusR, setPrevAltFocusR] = useState(false);
  const [prevAltForIdR, setPrevAltForIdR] = useState(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const nomeRiunitoRef = useRef("");
  const [odonto, setOdonto] = useState({ denti: {}, lavori: [] });
  const [listino, setListino] = useState([]);
  const [denteSel, setDenteSel] = useState(null);
  const [formLav, setFormLav] = useState(null);
  const [savingLav, setSavingLav] = useState(false);
  const [odontAltOpen, setOdontAltOpen] = useState(false);
  const [odontAltQ, setOdontAltQ] = useState('');
  const [odontAltFocus, setOdontAltFocus] = useState(false);
  const [listinoQ, setListinoQ] = useState(null);
  const [dataAgenda, setDataAgenda] = useState(oggi);
  const [modalApp, setModalApp] = useState(null); // null | 'new' | appuntamento object
  const [formApp, setFormApp] = useState({paziente_id:'',paziente_nome:'',data:'',start_time:'',end_time:'',tipo:'igiene',riunito:'Riunito 1',note:'',prestazione_id:null,prestazione_nome:'',prestazione_durata:0,tecnico_presente:false});
  const [altrePrestazioni, setAltrePrestazioni] = useState([]); // prestazioni aggiuntive oltre a quella principale
  const [pazSearch, setPazSearch] = useState('');
  const [pazFound, setPazFound] = useState([]);
  const [errApp, setErrApp] = useState('');
  const [prestSearch, setPrestSearch] = useState('');
  const [prestFocus, setPrestFocus] = useState(false);
  const [stepsMap, setStepsMap]           = useState({});
  const [expandedPiani, setExpandedPiani] = useState(new Set());
  const [addingStepFor, setAddingStepFor] = useState(null);
  const [newStepNome, setNewStepNome]     = useState('');
  const [newStepPrestId, setNewStepPrestId]   = useState(null);
  const [newStepPrestNome, setNewStepPrestNome] = useState('');
  const [stepListinoFocus, setStepListinoFocus] = useState(false);
  const [pianoModal, setPianoModal]               = useState([]);
  const [pianoModalLoading, setPianoModalLoading] = useState(false);
  const [seduteModal, setSeduteModal]             = useState([]);
  const [sedutaSel, setSedutaSel]                 = useState('');
  const [modalPianoCuraId, setModalPianoCuraId]         = useState(null);
  const [modalPianoPrestazioneId, setModalPianoPrestazioneId] = useState(null);
  const [stepsModal, setStepsModal]               = useState([]);
  const [modalInitNote, setModalInitNote]         = useState('');
  const [pianoListinoSearch, setPianoListinoSearch] = useState('');
  const [pianoListinoFocus, setPianoListinoFocus]   = useState(false);
  const [impostazioni, setImpostazioni] = useState({});
  const [anamnesiPaz, setAnamnesiPaz] = useState({});
  const [showAnamnesi, setShowAnamnesi] = useState(false);
  const [anamnesiFmR, setAnamnesiFmR] = useState({});
  const [anamnesEditR, setAnamnesEditR] = useState(false);
  const [savingAnR, setSavingAnR] = useState(false);
  const [ricettePaz, setRicettePaz] = useState([]);
  const [showRxPanel, setShowRxPanel] = useState(false);
  const [showNewRx, setShowNewRx] = useState(false);
  const [formRx, setFormRx] = useState({ medico_nome:'', testo:'', data:'' });
  const [savingRx, setSavingRx] = useState(false);
  const [prescTemplate, setPrescTemplate] = useState([]);
  const [rxSearch, setRxSearch] = useState('');
  const [salvaPreferita, setSalvaPreferita] = useState(false);
  const [rxTitoloCustom, setRxTitoloCustom] = useState('');
  const [showCertR, setShowCertR] = useState(false);
  const [certMedicoR, setCertMedicoR] = useState('');
  const [certDataR, setCertDataR] = useState(oggi);
  const [viewR, setViewR] = useState("agenda");
  const [pazSearchR, setPazSearchR] = useState("");
  const [pazListR, setPazListR] = useState([]);
  const [prevListR, setPrevListR] = useState([]);
  const [pianiListR, setPianiListR] = useState([]);
  const [loadingListR, setLoadingListR] = useState(false);
  const [medici, setMedici] = useState([]);
  const [pianoNoteR, setPianoNoteR] = useState([]);
  const [nuovaNotaR, setNuovaNotaR] = useState('');
  const [notaDataR, setNotaDataR] = useState(new Date().toISOString().slice(0,10));
  const [autoreNotaR, setAutoreNotaR] = useState('');
  const [savingNotaR, setSavingNotaR] = useState(false);
  const [pacchettiPazR, setPacchettiPazR] = useState([]);
  const [pacchettiListinoR, setPacchettiListinoR] = useState([]);
  const [showAddPacchettoR, setShowAddPacchettoR] = useState(false);
  const [formPacchettoR, setFormPacchettoR] = useState({pacchetto_id:'',importo:'',data_vendita:new Date().toISOString().slice(0,10),data_scadenza:''});
  const [savingPacchettoR, setSavingPacchettoR] = useState(false);
  const [suggeritiSlotR, setSuggeritiSlotR] = useState([]);
  const [suggeritiTipoR, setSuggeritiTipoR] = useState('');

  const caricaPacchettiR = (pazId) =>
    apiFetch(`/api/pacchetti/paziente/${pazId}`).then(r=>r.json()).then(d=>setPacchettiPazR(Array.isArray(d)?d:[]));

  const caricaTemplate = () =>
    apiFetch('/api/prescrizioni-template').then(r=>r.json()).then(d=>setPrescTemplate(Array.isArray(d)?d:[]));

  const caricaNoteR = (pazId) =>
    apiFetch(`/api/piani/${pazId}/note`).then(r=>r.json()).then(d=>setPianoNoteR(Array.isArray(d)?d:[]));

  const salvaNotaR = async (pazId) => {
    if (!nuovaNotaR.trim()) return;
    setSavingNotaR(true);
    const r = await apiFetch(`/api/piani/${pazId}/note`, {
      method:'POST', body:JSON.stringify({testo:nuovaNotaR,data:notaDataR,autore:autoreNotaR||undefined})
    });
    if (r.ok) {
      const n = await r.json();
      setPianoNoteR(prev => [n, ...prev]);
      setNuovaNotaR('');
      setNotaDataR(new Date().toISOString().slice(0,10));
    }
    setSavingNotaR(false);
  };

  const eliminaNotaR = async (id) => {
    await apiFetch(`/api/piani/note/${id}`, {method:'DELETE'});
    setPianoNoteR(prev => prev.filter(n => n.id !== id));
  };

  const assegnaPacchettoR = async () => {
    if (!formPacchettoR.pacchetto_id || !formPacchettoR.importo || !paziente) return;
    setSavingPacchettoR(true);
    await apiFetch('/api/pacchetti/vendite', { method:'POST', body:JSON.stringify({
      paziente_id: paziente.id,
      pacchetto_id: parseInt(formPacchettoR.pacchetto_id),
      data_vendita: formPacchettoR.data_vendita,
      importo: parseFloat(formPacchettoR.importo),
      data_scadenza: formPacchettoR.data_scadenza || null,
    })});
    setSavingPacchettoR(false);
    setShowAddPacchettoR(false);
    setFormPacchettoR({pacchetto_id:'',importo:'',data_vendita:new Date().toISOString().slice(0,10),data_scadenza:''});
    caricaPacchettiR(paziente.id);
  };

  const rimuoviPacchettoR = async (id) => {
    await apiFetch(`/api/pacchetti/vendite/${id}`, { method:'DELETE' });
    caricaPacchettiR(paziente.id);
  };

  const togglePrestazioneCompletataR = async (pp, descrizione) => {
    const completate = pp.prestazioni_completate || [];
    const nuove = completate.includes(descrizione)
      ? completate.filter(d => d !== descrizione)
      : [...completate, descrizione];
    await apiFetch(`/api/pacchetti/vendite/${pp.id}/prestazioni`, {
      method:'PATCH', body: JSON.stringify({ prestazioni_completate: nuove })
    });
    caricaPacchettiR(paziente.id);
  };

  const stampaPacchettoR = (pp) => {
    const esc = htmlEsc;
    const clinic = impostazioni;
    const nomePaz = `${paziente?.cognome||''} ${paziente?.nome||''}`.trim();
    const dataN = paziente?.data_nascita ? new Date(paziente.data_nascita.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT') : '';
    const dataVendita = pp.data_vendita ? new Date(pp.data_vendita.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT') : '';
    const dataScad = pp.data_scadenza ? new Date(pp.data_scadenza.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT') : '—';
    const prestazioni = (pp.prestazioni||[]).filter(Boolean);
    const colore = /^#[0-9a-fA-F]{3,8}$/.test(pp.colore) ? pp.colore : '#2B5741';
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Pacchetto ${esc(pp.pacchetto_nome)}</title>
    <style>
      body{font-family:'Segoe UI',Arial,sans-serif;margin:0;padding:0;color:#1a1a2e;background:#fff}
      .page{max-width:720px;margin:0 auto;padding:40px 48px}
      .header{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:32px;padding-bottom:20px;border-bottom:3px solid ${colore}}
      .clinic-name{font-size:20px;font-weight:700;color:${colore}}
      .clinic-sub{font-size:12px;color:#666;margin-top:3px}
      .badge{display:inline-block;background:${colore};color:#fff;padding:4px 14px;border-radius:20px;font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase}
      .title{font-size:26px;font-weight:800;color:${colore};margin:0 0 4px}
      .subtitle{font-size:13px;color:#888}
      .box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:20px 24px;margin-bottom:20px}
      .box-title{font-size:11px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:.6px;margin-bottom:12px}
      .row{display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid #f0f0f0}
      .row:last-child{border-bottom:none}
      .row-label{font-size:13px;color:#555}
      .row-val{font-size:13px;font-weight:600;color:#1a1a2e}
      .prestazione{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #f0f0f0;font-size:13px}
      .prestazione:last-child{border-bottom:none}
      .check{width:16px;height:16px;border:2px solid ${colore};border-radius:3px;flex-shrink:0}
      .totale{font-size:28px;font-weight:800;color:${colore}}
      .footer{margin-top:40px;padding-top:20px;border-top:1px solid #e2e8f0;font-size:11px;color:#aaa;text-align:center}
      @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
    </style></head><body><div class="page">
      <div class="header">
        <div>
          <div class="clinic-name">${esc(clinic.nome_clinica||'Studio Dentistico')}</div>
          <div class="clinic-sub">${esc(clinic.indirizzo||'')} ${esc(clinic.citta||'')}</div>
          ${clinic.telefono?`<div class="clinic-sub">Tel: ${esc(clinic.telefono)}</div>`:''}
        </div>
        <div style="text-align:right">
          <div class="badge">Pacchetto</div>
          <div style="font-size:11px;color:#888;margin-top:6px">Emesso il ${new Date().toLocaleDateString('it-IT')}</div>
        </div>
      </div>
      <div style="margin-bottom:24px">
        <div class="title">${esc(pp.pacchetto_nome)}</div>
        ${pp.pacchetto_desc?`<div class="subtitle">${esc(pp.pacchetto_desc)}</div>`:''}
      </div>
      <div class="box">
        <div class="box-title">Paziente</div>
        <div class="row"><span class="row-label">Nome e Cognome</span><span class="row-val">${esc(nomePaz)}</span></div>
        ${dataN?`<div class="row"><span class="row-label">Data di nascita</span><span class="row-val">${esc(dataN)}</span></div>`:''}
        ${paziente?.cf?`<div class="row"><span class="row-label">Codice Fiscale</span><span class="row-val">${esc(paziente.cf)}</span></div>`:''}
      </div>
      <div class="box">
        <div class="box-title">Dettagli pacchetto</div>
        <div class="row"><span class="row-label">Data sottoscrizione</span><span class="row-val">${esc(dataVendita)}</span></div>
        <div class="row"><span class="row-label">Validità fino al</span><span class="row-val">${esc(dataScad)}</span></div>
        ${pp.rate?`<div class="row"><span class="row-label">Rateizzazione</span><span class="row-val">${pp.rate} rate ${pp.prezzo_mensile?`— €${Number(pp.prezzo_mensile).toFixed(2)}/mese`:''}</span></div>`:''}
        <div class="row"><span class="row-label">Stato</span><span class="row-val" style="color:${pp.stato==='attivo'?'#16a34a':'#dc2626'}">${pp.stato==='attivo'?'Attivo':pp.stato==='scaduto'?'Scaduto':'Sospeso'}</span></div>
      </div>
      ${prestazioni.length?`<div class="box"><div class="box-title">Prestazioni incluse</div>${prestazioni.map(p=>`<div class="prestazione"><div class="check"></div><span>${esc(p)}</span></div>`).join('')}</div>`:''}
      <div style="text-align:center;padding:24px 0">
        <div style="font-size:13px;color:#888;margin-bottom:4px">Importo</div>
        <div class="totale">€${Number(pp.importo).toFixed(2)}</div>
        ${pp.rate?`<div style="font-size:12px;color:#888;margin-top:4px">${pp.rate} rate da €${Number(pp.prezzo_mensile||pp.importo/pp.rate).toFixed(2)}/mese</div>`:''}
      </div>
      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:16px 20px;margin-top:8px;font-size:12px;color:#166534">
        <strong>Firma paziente</strong><br/>
        <div style="margin-top:24px;border-bottom:1px solid #16a34a;width:260px"></div>
        <div style="margin-top:4px;color:#888">Data e firma per accettazione</div>
      </div>
      <div class="footer">${esc(clinic.nome_clinica||'Studio Dentistico')} — ${esc(clinic.indirizzo||'')} ${esc(clinic.citta||'')}</div>
    </div></body></html>`;
    const w = window.open('','_blank','width=800,height=900');
    w.document.write(html); w.document.close(); setTimeout(()=>w.print(),400);
  };

  useEffect(() => {
    apiFetch('/api/prestazioni/listino').then(r=>r.json()).then(d=>setListino(Array.isArray(d)?d:[]));
    apiFetch('/api/settings').then(r=>r.json()).then(d=>setImpostazioni(d||{}));
    apiFetch('/api/operatori').then(r=>r.json()).then(d=>setMedici(Array.isArray(d)?d.filter(o=>o.ruolo==='medico'):[]));
    apiFetch('/api/pacchetti').then(r=>r.json()).then(d=>setPacchettiListinoR(Array.isArray(d)?d:[]));
    caricaTemplate();
  }, []);

  useEffect(() => {
    if (viewR !== "pazienti") return;
    if (pazSearchR.length < 2) { setPazListR([]); return; }
    clearTimeout(window._pazRTimer);
    window._pazRTimer = setTimeout(async () => {
      const mio = window._pazRReq = (window._pazRReq||0) + 1;
      const r = await apiFetch(`/api/pazienti?search=${encodeURIComponent(pazSearchR)}`);
      const d = await r.json();
      if (mio !== window._pazRReq) return; // arrivata una ricerca più recente: scarto questa
      setPazListR(Array.isArray(d) ? d.slice(0, 20) : []);
    }, 300);
  }, [pazSearchR, viewR]);

  const caricaAnamnesiR = async (pazId) => {
    const r = await apiFetch(`/api/pazienti/${pazId}/anamnesi`);
    const d = r.ok ? await r.json() : {};
    setAnamnesiPaz(d); setAnamnesiFmR(d);
  };

  const salvaAnamnesiR = async (pazId) => {
    setSavingAnR(true);
    await apiFetch(`/api/pazienti/${pazId}/anamnesi`, { method:'PUT', body:JSON.stringify(anamnesiFmR) });
    setSavingAnR(false); setAnamnesEditR(false);
    const r = await apiFetch(`/api/pazienti/${pazId}/anamnesi`);
    if (r.ok) { const d = await r.json(); setAnamnesiPaz(d); }
  };

  const caricaRicetteR = async (pazId) => {
    const r = await apiFetch(`/api/ricette?paziente_id=${pazId}`);
    if (r.ok) setRicettePaz(await r.json());
  };

  const salvaRicettaR = async (pazId) => {
    if (!formRx.testo.trim()) return;
    setSavingRx(true);
    await apiFetch('/api/ricette', { method:'POST', body:JSON.stringify({ paziente_id:pazId, ...formRx }) });
    if (salvaPreferita && rxTitoloCustom.trim()) {
      await apiFetch('/api/prescrizioni-template', { method:'POST', body:JSON.stringify({
        categoria:'personalizzata', titolo:rxTitoloCustom.trim(), testo:formRx.testo
      })});
      caricaTemplate();
    }
    setSavingRx(false);
    setShowNewRx(false);
    setFormRx({ medico_nome:'', testo:'', data:'' });
    setSalvaPreferita(false); setRxTitoloCustom(''); setRxSearch('');
    caricaRicetteR(pazId);
  };

  const eliminaRicettaR = async (id, pazId) => {
    await apiFetch(`/api/ricette/${id}`, { method:'DELETE' });
    caricaRicetteR(pazId);
  };

  const eliminaTemplateR = async (id) => {
    await apiFetch(`/api/prescrizioni-template/${id}`, { method:'DELETE' });
    caricaTemplate();
  };

  const stampaRicettaR = (rx) => {
    const esc = htmlEsc;
    const w = window.open('', '_blank', 'width=750,height=700');
    if (!w) { alert('Consenti i popup per questo sito e riprova.'); return; }
    const pazDisplay = `${paziente?.nome||''} ${paziente?.cognome||''}`.trim();
    const dataNascita = paziente?.data_nascita ? new Date(paziente.data_nascita).toLocaleDateString('it-IT') : '';
    const dataRx = rx.data ? new Date(rx.data).toLocaleDateString('it-IT') : new Date().toLocaleDateString('it-IT');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Ricetta ${esc(pazDisplay)}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:40px;color:#111;max-width:700px;margin:0 auto}
      .ricetta-box{border:2px solid #1a1a2e;border-radius:8px;padding:28px 32px;min-height:220px;font-size:15px;line-height:1.9;white-space:pre-wrap;margin:20px 0}
      .firma-space{margin-top:60px;display:flex;justify-content:flex-end;align-items:flex-end}
      .firma-inner{text-align:center;width:220px}
      .firma-line{border-top:1.5px solid #333;margin-bottom:4px;padding-top:6px;font-size:13px;font-weight:600}
      .firma-sub{font-size:10px;color:#aaa;letter-spacing:.5px;text-transform:uppercase}
      @media print{body{padding:20px}}
    </style></head><body>
    ${buildDocHeaderR('Ricetta Medica')}
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:20px">
      <div style="font-size:20px;font-weight:700;letter-spacing:-.3px">RICETTA MEDICA</div>
      <div style="font-size:13px;color:#555">Data: <strong>${dataRx}</strong></div>
    </div>
    <div style="padding:12px 16px;background:#f5f7fa;border-radius:7px;border:1px solid #e2e8f0;margin-bottom:20px">
      <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:#aaa;margin-bottom:4px">Paziente</div>
      <div style="font-size:16px;font-weight:700">${esc(pazDisplay)}</div>
      ${dataNascita?`<div style="font-size:12px;color:#555;margin-top:2px">Nato/a il ${esc(dataNascita)}${paziente?.cf?' &nbsp;·&nbsp; C.F. '+esc(paziente.cf):''}</div>`:''}
    </div>
    <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:#aaa;margin-bottom:6px">Prescrizione</div>
    <div class="ricetta-box">${esc(rx.testo)}</div>
    <div class="firma-space">
      <div class="firma-inner">
        <div style="height:60px"></div>
        <div class="firma-line">${esc(rx.medico_nome||'Il medico')}</div>
        <div class="firma-sub">Firma e Timbro</div>
      </div>
    </div>
    </body></html>`);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 400);
  };

  const apriCertificatoR = async () => {
    const d = new Date().toISOString().slice(0, 10);
    setCertDataR(d);
    setCertMedicoR(formRx.medico_nome || '');
    setShowCertR(true);
    try {
      const [presRes, opRes] = await Promise.all([
        apiFetch(`/api/presenze?dal=${d}&al=${d}`),
        apiFetch('/api/operatori'),
      ]);
      const pres = await presRes.json();
      const ops = await opRes.json();
      const medici = ops.filter(o => o.ruolo === 'medico' && pres.some(p => p.operatore_id === o.id));
      if (medici.length > 0 && !formRx.medico_nome) setCertMedicoR(`Dott. ${medici[0].cognome} ${medici[0].nome}`);
    } catch {}
  };

  const stampaCertificatoR = () => {
    const esc = htmlEsc;
    const w = window.open('', '_blank', 'width=750,height=700');
    if (!w) { alert('Consenti i popup per questo sito e riprova.'); return; }
    const pazDisplay = `${paziente?.cognome||''} ${paziente?.nome||''}`.trim();
    const dataNascita = paziente?.data_nascita ? new Date(paziente.data_nascita).toLocaleDateString('it-IT') : '';
    const dataDoc = new Date(certDataR + 'T12:00:00').toLocaleDateString('it-IT');
    const medico = certMedicoR || '________________________';
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Certificato Medico ${esc(pazDisplay)}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:40px;color:#111;max-width:700px;margin:0 auto}
      p{margin:0 0 18px;line-height:1.9}
      .titolo{font-size:20px;font-weight:700;letter-spacing:-.3px;margin-bottom:28px}
      .certifica{font-size:17px;font-weight:700;text-align:center;margin:24px 0;letter-spacing:.5px}
      .firma-space{margin-top:80px;display:flex;justify-content:flex-end;align-items:flex-end}
      .firma-inner{text-align:center;width:220px}
      .firma-line{border-top:1.5px solid #333;padding-top:6px;font-size:13px;font-weight:600}
      .firma-sub{font-size:10px;color:#aaa;letter-spacing:.5px;text-transform:uppercase;margin-top:4px}
      @media print{body{padding:20px}}
    </style></head><body>
    ${buildDocHeaderR('Certificato Medico')}
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:24px">
      <div class="titolo">CERTIFICATO MEDICO</div>
      <div style="font-size:13px;color:#555">Data: <strong>${dataDoc}</strong></div>
    </div>
    <p>Il/La sottoscritto/a <strong>${esc(medico)}</strong>, medico odontoiatra,</p>
    <p class="certifica">C E R T I F I C A</p>
    <p>che il/la Sig./Sig.ra <strong>${esc(pazDisplay)}</strong>${dataNascita ? ', nato/a il <strong>' + esc(dataNascita) + '</strong>' : ''}, si è sottoposto/a in data <strong>${esc(dataDoc)}</strong> a visita e/o trattamento odontoiatrico presso questo studio.</p>
    <p>Il presente certificato viene rilasciato a giustificazione dell'assenza dal lavoro nella suddetta giornata, su richiesta dell'interessato/a.</p>
    <div class="firma-space">
      <div class="firma-inner">
        ${safeImgSrc(impostazioni.timbro_base64) ? `<img src="${safeImgSrc(impostazioni.timbro_base64)}" style="max-height:70px;max-width:150px;object-fit:contain;display:block;margin:0 auto 6px" alt="timbro"/>` : '<div style="height:60px"></div>'}
        <div class="firma-line">${esc(medico)}</div>
        <div class="firma-sub">Firma e Timbro</div>
      </div>
    </div>
    </body></html>`);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 400);
    setShowCertR(false);
  };

  const buildDocHeaderR = (titolo) => {
    const logo = impostazioni.logo_base64
      ? `<img src="${impostazioni.logo_base64}" style="height:150px;object-fit:contain;display:block;margin-bottom:8px" alt="logo"/>`
      : '';
    const e = htmlEsc;
    return `
      <div style="display:flex;align-items:flex-start;justify-content:space-between;border-bottom:2px solid #1a1a2e;padding-bottom:14px;margin-bottom:24px">
        <div>${logo}<div style="font-size:14px;font-weight:700;color:#1a1a2e">${e(impostazioni.nome_studio||'Clinica Sardent')}</div><div style="font-size:11px;color:#777;margin-top:2px">${[impostazioni.indirizzo,impostazioni.telefono?'Tel. '+impostazioni.telefono:'',impostazioni.piva?'P.IVA '+impostazioni.piva:''].filter(Boolean).map(e).join(' · ')}</div></div>
        <div style="text-align:right"><div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;color:#aaa">${e(titolo)}</div></div>
      </div>`;
  };

  const caricaOdonto = async (pazId) => {
    const d = await apiFetch(`/api/odontogramma/${pazId}`).then(r=>r.json());
    const dm = {};
    (d.denti||[]).forEach(x => { dm[x.numero_dente] = x.tipo; });
    setOdonto({ denti: dm, lavori: d.lavori||[] });
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      const [riunitiRes, appRes] = await Promise.all([
        apiFetch("/api/riuniti"),
        apiFetch(`/api/appuntamenti?data=${oggi}`),
      ]);
      const riuniti = riunitiRes.ok ? await riunitiRes.json() : [];
      const apps    = appRes.ok    ? await appRes.json()    : [];
      const riunito = riuniti.find(r => r.id === utenteAuth?.riunito_id);
      const nome = riunito?.nome || "";
      setRiunitoNome(nome);
      nomeRiunitoRef.current = nome;
      filtраEImpostaApp(apps, nome);
      setLoading(false);
    };
    init();
  }, []);

  const filtраEImpostaApp = (apps, nome) => {
    const filtrati = Array.isArray(apps)
      ? apps.filter(a => a.riunito === nome && a.stato !== "cancellato")
             .sort((a, b) => (a.start_time || "").localeCompare(b.start_time || ""))
      : [];
    setAppuntamenti(filtrati);
  };

  const caricaAppuntamenti = async (data) => {
    const d = data || dataAgenda;
    const r = await apiFetch(`/api/appuntamenti?data=${d}`);
    if (!r.ok) return;
    const apps = await r.json();
    filtраEImpostaApp(apps, nomeRiunitoRef.current);
  };

  const navigaGiorno = async (delta) => {
    const d = new Date(dataAgenda); d.setDate(d.getDate() + delta);
    const nuova = d.toISOString().slice(0,10);
    setDataAgenda(nuova);
    const r = await apiFetch(`/api/appuntamenti?data=${nuova}`);
    const apps = r.ok ? await r.json() : [];
    filtраEImpostaApp(apps, nomeRiunitoRef.current);
  };

  const cercaPazienti = (q) => {
    setPazSearch(q);
    clearTimeout(window._pazFoundTimer);
    const mio = window._pazFoundReq = (window._pazFoundReq||0) + 1;
    if (q.length < 2) { setPazFound([]); return; }
    window._pazFoundTimer = setTimeout(async () => {
      const r = await apiFetch(`/api/pazienti?search=${encodeURIComponent(q)}`);
      if (mio !== window._pazFoundReq) return; // risposta superata da una ricerca più recente
      if (r.ok) setPazFound(await r.json());
    }, 250);
  };

  // Carica piano del paziente selezionato nel modal appuntamento
  useEffect(() => {
    if (!formApp.paziente_id || !modalApp) { setPianoModal([]); return; }
    setPianoModalLoading(true);
    apiFetch(`/api/piani/${formApp.paziente_id}`)
      .then(r => r.json())
      .then(d => {
        setPianoModal(Array.isArray(d) ? d.filter(l => l.stato === 'da_fare') : []);
        setPianoModalLoading(false);
      });
  }, [formApp.paziente_id]);

  // Carica sedute della prestazione selezionata nel modal (fallback quando non ci sono step piano)
  useEffect(() => {
    if (!formApp.prestazione_id) { setSeduteModal([]); return; }
    apiFetch(`/api/listino-sedute/${formApp.prestazione_id}`)
      .then(r => r.json())
      .then(d => setSeduteModal(Array.isArray(d) ? d : []));
  }, [formApp.prestazione_id]);

  // Carica sedute del piano selezionato nel modal
  // Se il piano è collegato a una voce di listino → usa listino_sedute (lista completa)
  //   cross-referenziata con piani_step per i flag "concluso"
  // Altrimenti → usa solo piani_step (fallback)
  useEffect(() => {
    if (!modalPianoCuraId) { setStepsModal([]); return; }
    if (modalPianoPrestazioneId) {
      Promise.all([
        apiFetch(`/api/piani-step/${modalPianoCuraId}`).then(r => r.json()),
        apiFetch(`/api/listino-sedute/${modalPianoPrestazioneId}`).then(r => r.json()),
      ]).then(([rawSteps, rawSedute]) => {
        const steps  = Array.isArray(rawSteps)  ? rawSteps  : [];
        const sedute = Array.isArray(rawSedute) ? rawSedute : [];
        const concluse = new Set(
          steps.filter(s => s.stato === 'concluso').map(s => s.nome.toLowerCase().trim())
        );
        const enriched = sedute.map(s => {
          const done      = concluse.has(s.nome.toLowerCase().trim());
          const matchStep = steps.find(ps => ps.nome.toLowerCase().trim() === s.nome.toLowerCase().trim() && ps.stato === 'concluso');
          return { ...s, stato: done ? 'concluso' : 'da_eseguire', data_esecuzione: matchStep?.data_esecuzione || null };
        });
        setStepsModal(enriched);
        const match = enriched.find(s => s.nome === modalInitNote && s.stato !== 'concluso');
        const next  = match || enriched.find(s => s.stato !== 'concluso');
        if (next) {
          setSedutaSel(String(next.id));
          setFormApp(f => ({ ...f, note: next.nome }));
        }
      });
    } else {
      apiFetch(`/api/piani-step/${modalPianoCuraId}`)
        .then(r => r.json())
        .then(d => {
          const steps = Array.isArray(d) ? d : [];
          setStepsModal(steps);
          if (!steps.length) return;
          const match = steps.find(s => s.nome === modalInitNote && s.stato !== 'concluso');
          const next  = match || steps.find(s => s.stato !== 'concluso');
          if (next) {
            setSedutaSel(String(next.id));
            setFormApp(f => ({
              ...f,
              note:               next.nome,
              prestazione_id:     next.prestazione_id     || f.prestazione_id     || null,
              prestazione_nome:   next.prestazione_nome   || f.prestazione_nome   || '',
              prestazione_durata: next.durata_minuti      || f.prestazione_durata || 0,
            }));
            if (next.prestazione_nome) setPrestSearch(next.prestazione_nome);
          }
        });
    }
  }, [modalPianoCuraId, modalPianoPrestazioneId, modalInitNote]);

  const apriNuovoApp = (opts = {}) => {
    setModalApp('new');
    setModalPianoCuraId(opts.piano_cura_id || null);
    setModalPianoPrestazioneId(opts.piano_prestazione_id || null);
    setModalInitNote(opts.note || '');
    setSedutaSel('');
    setStepsModal([]);
    setAltrePrestazioni([]);
    setFormApp({
      paziente_id:        opts.paziente_id        || '',
      paziente_nome:      opts.paziente_nome       || '',
      data:               dataAgenda,
      start_time:         '',
      end_time:           '',
      tipo:               opts.tipo               || 'igiene',
      riunito:            riunitoNome             || 'Riunito 1',
      note:               opts.note               || '',
      prestazione_id:     opts.prestazione_id     || null,
      prestazione_nome:   opts.prestazione_nome   || '',
      prestazione_durata: opts.prestazione_durata || 0,
    });
    setPazSearch(opts.paziente_nome || '');
    setPrestSearch(opts.prestazione_nome || '');
    setPazFound([]); setErrApp('');
  };

  const apriEditApp = (a, e) => {
    e.stopPropagation();
    setModalApp(a);
    setFormApp({
      paziente_id:a.paziente_id, paziente_nome:a.paziente_nome,
      data:a.data?.slice(0,10)||dataAgenda,
      start_time:a.start_time?.slice(0,5)||'', end_time:a.end_time?.slice(0,5)||'',
      tipo:a.tipo||'igiene', riunito:a.riunito||riunitoNome||'Riunito 1', note:a.note||'',
      prestazione_id:a.prestazione_id||null,
      prestazione_nome:a.prestazione_nome||'',
      prestazione_durata:a.durata_minuti||0,
    });
    // a.prestazioni (dal backend) include la principale in prima posizione: il resto sono le extra
    setAltrePrestazioni(a.prestazione_id ? (a.prestazioni||[]).slice(1) : (a.prestazioni||[]));
    setPazSearch(a.paziente_nome); setPazFound([]); setErrApp('');
    setPrestSearch(a.prestazione_nome||'');
  };

  const salvaApp = async () => {
    if (!formApp.paziente_id || !formApp.start_time) return;
    setSaving(true);
    setErrApp('');
    const savedData = formApp.data || dataAgenda;
    const prestazioneIds = [formApp.prestazione_id, ...altrePrestazioni.map(p=>p.id)].filter(Boolean);
    const body = JSON.stringify({
      paziente_id:     formApp.paziente_id,
      riunito:         formApp.riunito,
      tipo:            formApp.tipo,
      data:            savedData,
      start_time:      formApp.start_time,
      end_time:        formApp.end_time || formApp.start_time,
      note:            formApp.note || null,
      prestazione_id:  formApp.prestazione_id || null,
      prestazione_ids: prestazioneIds,
      tecnico_presente: formApp.tecnico_presente || false,
    });
    let r;
    if (modalApp === 'new') r = await apiFetch('/api/appuntamenti', {method:'POST', body});
    else r = await apiFetch(`/api/appuntamenti/${modalApp.id}`, {method:'PUT', body});
    setSaving(false);
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      setErrApp(d.error || 'Errore durante il salvataggio');
      return;
    }
    setModalApp(null); setPianoModal([]); setSeduteModal([]); setSedutaSel(''); setStepsModal([]); setModalPianoCuraId(null); setModalPianoPrestazioneId(null); setAltrePrestazioni([]);
    if (savedData !== dataAgenda) setDataAgenda(savedData);
    await caricaAppuntamenti(savedData);
  };

  const cancellaApp = async (id, e) => {
    e.stopPropagation();
    const r = await apiFetch(`/api/appuntamenti/${id}`, {method:'DELETE'});
    const d = await r.json().catch(() => ({}));
    if (d.suggeriti?.length) { setSuggeritiSlotR(d.suggeriti); setSuggeritiTipoR(d.tipo || ''); }
    await caricaAppuntamenti();
    if (selApp?.id === id) { setSelApp(null); setPaziente(null); setPiani([]); setPreventivi([]); }
  };

  const selezionaApp = async (a) => {
    if (selApp?.id === a.id) return;
    setSelApp(a); setEditPaz(false); setShowNuovoPaz(false); setErr("");
    setLoadingPaz(true); setPaziente(null); setPiani([]); setPreventivi([]); setPianoNoteR([]);
    setOdonto({denti:{},lavori:[]}); setDenteSel(null); setFormLav(null);
    const [pazRes, pianiRes, prevRes] = await Promise.all([
      apiFetch(`/api/pazienti/${a.paziente_id}`),
      apiFetch(`/api/piani/${a.paziente_id}`),
      apiFetch(`/api/preventivi?paziente_id=${a.paziente_id}`),
    ]);
    if (pazRes.ok)   { const p = await pazRes.json();   setPaziente(p); setEditForm(p); }
    if (pianiRes.ok) { setPiani(await pianiRes.json()); }
    if (prevRes.ok)  { setPreventivi(await prevRes.json()); }
    caricaOdonto(a.paziente_id);
    caricaAnamnesiR(a.paziente_id);
    caricaRicetteR(a.paziente_id);
    caricaNoteR(a.paziente_id);
    caricaPacchettiR(a.paziente_id);
    setShowAnamnesi(false); setAnamnesEditR(false);
    setShowRxPanel(false); setShowNewRx(false); setFormRx({ medico_nome:'', testo:'', data:'' });
    setShowAddPacchettoR(false);
    setLoadingPaz(false);
  };

  const caricaPazDiretto = async (p) => {
    setSelApp(null); setEditPaz(false); setShowNuovoPaz(false); setErr("");
    setLoadingPaz(true); setPaziente(null); setPiani([]); setPreventivi([]); setPianoNoteR([]);
    setOdonto({denti:{},lavori:[]}); setDenteSel(null); setFormLav(null);
    const [pazRes, pianiRes, prevRes] = await Promise.all([
      apiFetch(`/api/pazienti/${p.id}`),
      apiFetch(`/api/piani/${p.id}`),
      apiFetch(`/api/preventivi?paziente_id=${p.id}`),
    ]);
    if (pazRes.ok)   { const pd = await pazRes.json(); setPaziente(pd); setEditForm(pd); }
    if (pianiRes.ok) { setPiani(await pianiRes.json()); }
    if (prevRes.ok)  { setPreventivi(await prevRes.json()); }
    caricaOdonto(p.id);
    caricaAnamnesiR(p.id);
    caricaRicetteR(p.id);
    caricaNoteR(p.id);
    caricaPacchettiR(p.id);
    setShowAnamnesi(false); setAnamnesEditR(false);
    setShowRxPanel(false); setShowNewRx(false);
    setShowAddPacchettoR(false);
    setLoadingPaz(false);
  };

  const caricaPrevR = async () => {
    setLoadingListR(true);
    const r = await apiFetch('/api/preventivi');
    const d = await r.json();
    setPrevListR(Array.isArray(d) ? d : []);
    setLoadingListR(false);
  };

  const eliminaPrevR = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Eliminare questo preventivo?')) return;
    const r = await apiFetch(`/api/preventivi/${id}`, { method: 'DELETE' });
    if (r.ok) setPrevListR(prev => prev.filter(x => x.id !== id));
  };

  const caricaPianiR = async () => {
    setLoadingListR(true);
    const r = await apiFetch('/api/piani');
    const d = await r.json();
    setPianiListR(Array.isArray(d) ? d : []);
    setLoadingListR(false);
  };

  const cambiaStato = async (id, stato, e) => {
    if (e) e.stopPropagation();
    await apiFetch(`/api/appuntamenti/${id}/stato`, { method:"PUT", body:JSON.stringify({stato}) });
    await caricaAppuntamenti();
    setSelApp(a => a?.id === id ? {...a, stato} : a);
  };

  const salvaPaziente = async () => {
    setSaving(true); setErr("");
    const r = await apiFetch(`/api/pazienti/${paziente.id}`, { method:"PUT", body:JSON.stringify(editForm) });
    if (r.ok) { const p = await r.json(); setPaziente(p); setEditForm(p); setEditPaz(false); }
    else { const e = await r.json(); setErr(e.error || "Errore salvataggio"); }
    setSaving(false);
  };

  const creaPaziente = async () => {
    if (!nuovoPazForm.nome || !nuovoPazForm.cognome) { setErr("Nome e cognome obbligatori"); return; }
    if (!telValido(nuovoPazForm.telefono)) { setErr("Numero di telefono obbligatorio (almeno 9 cifre)"); return; }
    setSaving(true); setErr("");
    const r = await apiFetch("/api/pazienti", { method:"POST", body:JSON.stringify(nuovoPazForm) });
    if (r.ok) {
      const p = await r.json();
      setPaziente(p); setEditForm(p); setPiani([]); setPreventivi([]); setSelApp(null);
      setShowNuovoPaz(false);
      setNuovoPazForm({nome:"",cognome:"",telefono:"",email:"",cf:"",data_nascita:"",note:""});
    } else { const e = await r.json(); setErr(e.error || "Errore"); }
    setSaving(false);
  };

  const ricaricaPiani = async (pazId) => {
    const r = await apiFetch(`/api/piani/${pazId}`);
    if (r.ok) setPiani(await r.json());
  };

  const togglePiano = async (item) => {
    const nuovoStato = item.stato === "eseguito" ? "da_fare" : "eseguito";
    await apiFetch(`/api/piani/${item.id}`, { method:"PUT", body:JSON.stringify({stato: nuovoStato}) });
    await ricaricaPiani(paziente.id);
  };

  const aggiungiPiano = async () => {
    if (!nuovoPiano.descrizione || !paziente) return;
    setSaving(true);
    await apiFetch("/api/piani", { method:"POST", body:JSON.stringify({...nuovoPiano, paziente_id: paziente.id,
      alt_descrizione: nuovoPiano.alt_descrizione||null,
      alt_importo: (nuovoPiano.alt_importo!=null && nuovoPiano.alt_importo!=='') ? parseFloat(nuovoPiano.alt_importo) : null,
    }) });
    await ricaricaPiani(paziente.id);
    setNuovoPiano({descrizione:"",prezzo:"",medico_nome:"",prestazione_id:null,alt_descrizione:null,alt_importo:null});
    setPianoListinoSearch(''); setPianoAltOpen(false); setPianoAltQ('');
    setShowAddPiano(false); setSaving(false);
  };

  const aggiungiPreventivoR = async () => {
    if (!paziente) return;
    const pianiDaFare = piani.filter(p=>p.stato==='da_fare');
    const pianoVoci = pianiDaFare
      .filter(p=>nuovoPrevR.pianoSel[p.id]?.selected)
      .map(p=>{
        const sel=nuovoPrevR.pianoSel[p.id];
        return {descrizione:p.descrizione, importo:parseFloat(sel?.importo??p.prezzo)||0, opzione:null,
          alt_descrizione:sel?.alt_descrizione||null, alt_importo:(sel?.alt_importo!=null && sel.alt_importo!=='')?parseFloat(sel.alt_importo):null};
      });
    const manualiVoci = nuovoPrevR.voci.filter(v=>v.descrizione).map(v=>({
      descrizione:v.descrizione, importo:parseFloat(v.importo)||0, opzione:v.opzione||null
    }));
    const voci = [...pianoVoci, ...manualiVoci];
    if (!voci.length) return;
    setSaving(true);
    await apiFetch("/api/preventivi", {method:"POST", body:JSON.stringify({
      paziente_id:paziente.id, voci, opzioni:nuovoPrevR.opzioni
    })});
    const pRes = await apiFetch(`/api/preventivi?paziente_id=${paziente.id}`);
    if (pRes.ok) setPreventivi(await pRes.json());
    setSaving(false); setShowAddPrevR(false);
    setNuovoPrevR({opzioni:['A'],activeTab:'comune',pianoSel:{},voci:[]});
    setPrevAltForIdR(null); setPrevAltQR('');
  };

  const accettaOpzioneR = async (prevId, opzione) => {
    await apiFetch(`/api/preventivi/${prevId}/accetta`, {method:"PATCH", body:JSON.stringify({opzione})});
    const pRes = await apiFetch(`/api/preventivi?paziente_id=${paziente.id}`);
    if (pRes.ok) setPreventivi(await pRes.json());
  };

  const caricaSteps = async (pianoId) => {
    const r = await apiFetch(`/api/piani-step/${pianoId}`);
    if (r.ok) { const d = await r.json(); setStepsMap(m => ({ ...m, [pianoId]: d })); }
  };
  const toggleSteps = (pianoId) => {
    setExpandedPiani(s => {
      const next = new Set(s);
      if (next.has(pianoId)) { next.delete(pianoId); }
      else { next.add(pianoId); caricaSteps(pianoId); }
      return next;
    });
  };
  const aggiungiStep = async (pianoId) => {
    if (!newStepNome.trim() && !newStepPrestId) return;
    await apiFetch('/api/piani-step', { method:'POST', body:JSON.stringify({
      piano_cura_id: pianoId,
      nome: newStepNome.trim() || undefined,
      prestazione_id: newStepPrestId || undefined,
      ordine: stepsMap[pianoId]?.length ?? 0,
    })});
    setNewStepNome(''); setNewStepPrestId(null); setNewStepPrestNome('');
    setAddingStepFor(null); await caricaSteps(pianoId);
  };
  const cambiaStatoStep = async (stepId, stato, pianoId) => {
    await apiFetch(`/api/piani-step/${stepId}/stato`, { method:'PATCH', body:JSON.stringify({stato}) });
    await caricaSteps(pianoId);
  };
  const eliminaStep = async (stepId, pianoId) => {
    await apiFetch(`/api/piani-step/${stepId}`, { method:'DELETE' });
    await caricaSteps(pianoId);
  };

  const eliminaPianoItem = async (id) => {
    if (!window.confirm('Rimuovere questa voce dal piano di cura?')) return;
    await apiFetch(`/api/piani/${id}`, { method:'DELETE' });
    setPiani(prev => prev.filter(l => l.id !== id));
    setPianoModal(prev => prev.filter(l => l.id !== id));
    if (modalPianoCuraId === id) { setModalPianoCuraId(null); setModalPianoPrestazioneId(null); setModalInitNote(''); }
  };

  const generaPreventivo = async () => {
    if (!paziente) return;
    setSaving(true);
    const r = await apiFetch(`/api/preventivi/da-piano/${paziente.id}`, { method:"POST", body:JSON.stringify({}) });
    if (r.ok) {
      const pRes = await apiFetch(`/api/preventivi?paziente_id=${paziente.id}`);
      if (pRes.ok) setPreventivi(await pRes.json());
    }
    setSaving(false);
  };

  // ── Odontogramma handlers ──
  const handleDenteClickR = (n) => {
    if (formLav) {
      const k = String(n);
      setFormLav(f=>({...f, denti: f.denti.includes(k)?f.denti.filter(d=>d!==k):[...f.denti,k]}));
    } else {
      setDenteSel(prev => prev===n ? null : n);
    }
  };

  const aggiornaTipoDenteR = async (numero, tipo) => {
    if (!paziente) return;
    await apiFetch(`/api/odontogramma/${paziente.id}/dente/${numero}`, {method:'PUT',body:JSON.stringify({tipo})});
    caricaOdonto(paziente.id);
  };

  const aggiungiLavoroOdontoR = async () => {
    if (!formLav?.denti.length || !paziente) return;
    setSavingLav(true);
    const prest = listino.find(p=>String(p.id)===String(formLav.prestazione_id));
    const prezzo = parseFloat(formLav.prezzo)||prest?.prezzo||null;
    // Un record per ogni dente → la prestazione viene addebitata N volte
    await Promise.all(formLav.denti.map(dente =>
      apiFetch(`/api/odontogramma/${paziente.id}/lavori`, {
        method:'POST',
        body: JSON.stringify({
          prestazione_id:    formLav.prestazione_id||null,
          denti:             [dente],
          superfici:         formLav.superfici,
          prezzo_concordato: prezzo,
          note:              formLav.note||null,
          alt_descrizione:   formLav.alt_descrizione||null,
          alt_importo:       (formLav.alt_importo!=null && formLav.alt_importo!=='')?parseFloat(formLav.alt_importo):null,
        })
      })
    ));
    setSavingLav(false); setFormLav(null); setOdontAltOpen(false); setOdontAltQ('');
    caricaOdonto(paziente.id);
    apiFetch(`/api/piani/${paziente.id}`).then(r=>r.json()).then(d=>{ if(Array.isArray(d)) setPiani(d); });
  };

  const aggiornaStatoLavoroR = async (id, stato) => {
    await apiFetch(`/api/odontogramma/lavori/${id}`, {method:'PUT',body:JSON.stringify({stato})});
    if (paziente) caricaOdonto(paziente.id);
  };

  const eliminaLavoroOdontoR = async (id) => {
    await apiFetch(`/api/odontogramma/lavori/${id}`, {method:'DELETE'});
    if (paziente) caricaOdonto(paziente.id);
  };

  const generaPreventivoOdontoR = async () => {
    if (!paziente) return;
    setSaving(true);
    await apiFetch(`/api/preventivi/da-odontogramma/${paziente.id}`, {method:'POST',body:'{}'});
    const pRes = await apiFetch(`/api/preventivi?paziente_id=${paziente.id}`);
    if (pRes.ok) setPreventivi(await pRes.json());
    setSaving(false);
  };

  const stampaPreventivo = (prev) => {
    const esc = htmlEsc;
    const allVoci = prev.voci || [];
    const opzioni = prev.opzioni || ['A'];
    const multiOp = opzioni.length > 1;
    const opColors = {A:'#3b82f6',B:'#10b981',C:'#f59e0b',D:'#8b5cf6'};

    const vRiga = vRigaStampa;

    const vociComuni = allVoci.filter(v => !v.opzione);
    const totComuneMin = vociComuni.reduce((s,v)=>s+rangeVoce(v.importo,v.alt_descrizione,v.alt_importo)[0],0);
    const totComuneMax = vociComuni.reduce((s,v)=>s+rangeVoce(v.importo,v.alt_descrizione,v.alt_importo)[1],0);
    const hasAltComune = vociComuni.some(v=>v.alt_descrizione);
    const eur2 = (n) => '€' + Number(n).toLocaleString('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2});
    const fmtRange = (min,max) => Math.abs(min-max)<0.005 ? eur2(min) : `da ${eur2(min)} a ${eur2(max)}`;

    let presBody = '';
    if (multiOp) {
      if (vociComuni.length) {
        const subtotLabel = hasAltComune ? `Subtotale comune: ${fmtRange(totComuneMin,totComuneMax)}` : `Subtotale comune: €${totComuneMin.toFixed(2)}`;
        presBody += `<div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:#888;margin-bottom:4px">Trattamenti inclusi in tutte le opzioni</div>
          <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
          <tbody>${vociComuni.map(vRiga).join('')}</tbody>
          <tfoot><tr><td style="padding:8px 0 0;font-size:12px;color:#888">${subtotLabel}</td><td></td></tr></tfoot>
          </table>`;
      }
      opzioni.forEach(op => {
        const voceOp = allVoci.filter(v => v.opzione === op);
        const opSpec = voceOp.reduce((s,v)=>s+Number(v.importo),0);
        const totMin = totComuneMin+opSpec, totMax = totComuneMax+opSpec;
        const col = opColors[op] || '#3b82f6';
        const isAcc = prev.opzione_accettata === op;
        presBody += `<div style="border:2px solid ${col};border-radius:8px;padding:14px 16px;margin-bottom:12px;page-break-inside:avoid${isAcc ? ';background:#f0fdf4' : ''}">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
            <div style="width:26px;height:26px;border-radius:50%;background:${col};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;flex-shrink:0">${op}</div>
            <div style="font-weight:700;font-size:14px;flex:1">Opzione ${op}${isAcc ? ' &nbsp;<span style="font-size:11px;color:#16a34a;font-weight:600">✓ Accettata</span>' : ''}</div>
            <div style="font-weight:700;font-size:18px">${fmtRange(totMin,totMax)}</div>
          </div>
          ${voceOp.length ? `<table style="width:100%;border-collapse:collapse"><tbody>${voceOp.map(vRiga).join('')}</tbody></table>` : '<div style="font-size:12px;color:#aaa">Nessuna voce aggiuntiva</div>'}
          <div style="font-size:11px;color:#bbb;border-top:1px dashed #e0e0e0;padding-top:8px;margin-top:10px">☐ &nbsp;Il paziente accetta questa opzione &nbsp;&nbsp; Firma: _______________________ &nbsp;&nbsp; Data: ___________</div>
        </div>`;
      });
    } else {
      const totMin = totComuneMin + allVoci.filter(v=>v.opzione).reduce((s,v)=>s+Number(v.importo),0);
      const totMax = totComuneMax + allVoci.filter(v=>v.opzione).reduce((s,v)=>s+Number(v.importo),0);
      presBody = `<table style="width:100%;border-collapse:collapse"><thead><tr>
        <th style="text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:#999;padding-bottom:8px;border-bottom:2px solid #eee">Descrizione</th>
        <th style="text-align:right;font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:#999;padding-bottom:8px;border-bottom:2px solid #eee">Importo</th>
        </tr></thead>
        <tbody>${allVoci.map(vRiga).join('')}</tbody>
        <tfoot><tr><td style="padding:10px 0 0;font-weight:700;font-size:15px">Totale</td><td style="text-align:right;padding:10px 0 0;font-weight:700;font-size:15px">${fmtRange(totMin,totMax)}</td></tr></tfoot>
      </table>`;
    }

    const svgEl = document.querySelector('[data-print="odontogramma"]');
    let svgHtml = '';
    if (svgEl) {
      const clone = svgEl.cloneNode(true);
      clone.setAttribute('width', '100%'); clone.removeAttribute('height');
      clone.style.cssText = 'display:block;';
      svgHtml = clone.outerHTML;
    }

    // Base dei pagamenti: comune + opzione accettata (o la prima).
    // Con voci incerte gli importi diventano un range min–max; senza, identico a prima (prev.totale).
    const opBase = prev.opzione_accettata || (prev.opzioni||['A'])[0];
    const opBaseSpec = allVoci.filter(v=>v.opzione===opBase).reduce((s,v)=>s+Number(v.importo),0);
    const hasIncerte = allVoci.some(v=>v.alt_descrizione);
    const pMin = hasIncerte ? totComuneMin + opBaseSpec : Number(prev.totale);
    const pMax = hasIncerte ? totComuneMax + opBaseSpec : Number(prev.totale);
    const pg = (k) => fmtRange(pMin*k, pMax*k);

    const w = window.open("", "_blank", "width=750,height=850");
    if (!w) { alert("Il browser ha bloccato il popup. Consenti i popup per questo sito e riprova."); return; }
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8">
    <title>Preventivo #${prev.id}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:40px;color:#111;max-width:700px;margin:0 auto}
      .odonto-box{background:#F8FAFC;border:1px solid #e2e8f0;border-radius:8px;padding:10px;margin-bottom:20px}
      .sez{font-size:10px;text-transform:uppercase;letter-spacing:.6px;color:#aaa;margin-bottom:8px;font-weight:700}
      .opzione{border:1.5px solid #e2e8f0;border-radius:8px;padding:14px 16px;margin-bottom:10px;page-break-inside:avoid}
      .op-header{display:flex;align-items:flex-start;gap:12px;margin-bottom:8px}
      .op-badge{width:26px;height:26px;border-radius:50%;background:#1a1a2e;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;flex-shrink:0;margin-top:1px}
      .op-title{font-weight:700;font-size:14px}
      .op-sub{font-size:11px;color:#777;margin-top:2px}
      .op-tot{margin-left:auto;font-weight:700;font-size:17px;white-space:nowrap}
      .sc-badge{background:#dcfce7;color:#16a34a;font-size:10px;padding:2px 6px;border-radius:4px;margin-left:8px;font-weight:700;vertical-align:middle}
      .rate-table td{padding:3px 0;font-size:12px}
      .rate-imp{text-align:right;font-weight:600}
      .firma-riga{font-size:11px;color:#bbb;border-top:1px dashed #e0e0e0;padding-top:8px;margin-top:10px}
      @media print{body{padding:20px}}
    </style></head><body>
    ${buildDocHeaderR('Preventivo')}
    <div style="margin-bottom:20px">
      <div style="font-size:18px;font-weight:700">Preventivo #${prev.id}</div>
      <div style="color:#777;font-size:13px">${esc(paziente?.cognome||'')} ${esc(paziente?.nome||'')}${paziente?.cf?' · C.F. '+esc(paziente.cf):''} &nbsp;·&nbsp; ${new Date(prev.created_at).toLocaleDateString("it-IT")}</div>
    </div>
    ${svgHtml?`<div class="odonto-box"><div class="sez">Odontogramma</div>${svgHtml}</div>`:''}
    <div class="sez">${multiOp ? 'Opzioni di trattamento' : 'Prestazioni'}</div>
    ${presBody}

    ${!multiOp ? `
    <div class="sez" style="margin-top:28px">Modalità di pagamento — il paziente seleziona l'opzione preferita</div>
    <p style="font-size:11px;color:#999;margin:0 0 12px">Le scontistiche si applicano sull'importo totale del piano di cura.</p>
    <div class="opzione">
      <div class="op-header">
        <div class="op-badge">A</div>
        <div style="flex:1">
          <div class="op-title">Pagamento anticipato <span class="sc-badge">−10%</span></div>
          <div class="op-sub">Pagamento integrale alla firma del preventivo</div>
        </div>
        <div class="op-tot">${pg(0.90)}</div>
      </div>
      <div style="font-size:11px;color:#777">Risparmio: <strong>${pg(0.10)}</strong> rispetto al totale di listino</div>
      <div class="firma-riga">☐ &nbsp;Accetto questa modalità &nbsp;&nbsp; Firma: _______________________ &nbsp;&nbsp; Data: ___________</div>
    </div>
    <div class="opzione">
      <div class="op-header">
        <div class="op-badge">B</div>
        <div style="flex:1">
          <div class="op-title">Pagamento rateizzato <span class="sc-badge">−5%</span></div>
          <div class="op-sub">Pagamento in tre rate secondo il piano di cura</div>
        </div>
        <div class="op-tot">${pg(0.95)}</div>
      </div>
      <table class="rate-table" style="margin-top:6px"><tbody>
        <tr><td>30% — Acconto alla firma del preventivo</td><td class="rate-imp">${pg(0.95*0.30)}</td></tr>
        <tr><td>30% — A metà piano di cura</td><td class="rate-imp">${pg(0.95*0.30)}</td></tr>
        <tr><td>40% — A due sedute dalla fine</td><td class="rate-imp">${pg(0.95*0.40)}</td></tr>
      </tbody></table>
      <div class="firma-riga">☐ &nbsp;Accetto questa modalità &nbsp;&nbsp; Firma: _______________________ &nbsp;&nbsp; Data: ___________</div>
    </div>
    <div class="opzione">
      <div class="op-header">
        <div class="op-badge">C</div>
        <div style="flex:1">
          <div class="op-title">Pagamento a prestazione</div>
          <div class="op-sub">Saldo dovuto al termine di ogni singola seduta — nessuna scontistica applicata</div>
        </div>
        <div class="op-tot">${pg(1)}</div>
      </div>
      <div class="firma-riga">☐ &nbsp;Accetto questa modalità &nbsp;&nbsp; Firma: _______________________ &nbsp;&nbsp; Data: ___________</div>
    </div>` : ''}

    </body></html>`);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 400);
  };

  const statoInfo = {
    in_attesa:  {label:"In attesa",     bg:"#F3F4F6",color:"#4B5563"},
    incerto:    {label:"Att. conferma", bg:"#FEF9C3",color:"#854D0E"},
    confermato: {label:"Confermato",    bg:"#DBEAFE",color:"#1D4ED8"},
    arrivato:   {label:"In sala",       bg:"#CCFBF1",color:"#0F766E"},
    in_corso:   {label:"In cura",       bg:"#FEF3C7",color:"#92400E"},
    completato: {label:"Concluso",      bg:"#E0E7FF",color:"#3730A3"},
    no_show:    {label:"No-show",       bg:"#FEE2E2",color:"#B91C1C"},
  };

  if (loading) return <div className="page"><div className="empty">Caricamento…</div></div>;

  return (
    <>
    {/* PANNELLO SUGGERITI LISTA D'ATTESA */}
    {suggeritiSlotR.length > 0 && (
      <div style={{background:'#FFFBEB',border:'1px solid #FCD34D',borderRadius:10,padding:'12px 16px',marginBottom:12,display:'flex',flexDirection:'column',gap:8}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}>
          <span style={{fontWeight:700,fontSize:14,color:'#92400E'}}>
            ⏳ Slot liberato ({suggeritiTipoR}) — {suggeritiSlotR.length} pazient{suggeritiSlotR.length===1?'e':'i'} in lista d'attesa
          </span>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>setSuggeritiSlotR([])}><I n="close" s={14}/></button>
        </div>
        <div style={{display:'flex',flexDirection:'column',gap:6}}>
          {suggeritiSlotR.map((s,i) => (
            <div key={s.id} style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap',padding:'6px 8px',background:'#FEF9C3',borderRadius:6}}>
              <span style={{fontWeight:600,fontSize:13,minWidth:140}}>{i+1}. {s.paziente_nome}</span>
              {s.prestazione_nome && <span style={{fontSize:12,color:'#78716C',flexShrink:0}}>— {s.prestazione_nome}</span>}
              <span style={{fontSize:11,color:'#A16207',flexShrink:0}}>In lista dal {new Date(s.data_richiesta+'T12:00:00').toLocaleDateString('it-IT',{day:'numeric',month:'short'})}</span>
              <div style={{display:'flex',gap:6,marginLeft:'auto',flexShrink:0}}>
                {s.paziente_tel && (
                  <a href={`https://wa.me/${s.paziente_tel.replace(/\D/g,'').replace(/^(?!39)/,'39')}`} target="_blank" rel="noreferrer"
                    className="btn btn-secondary btn-sm" style={{fontSize:11}}>
                    <I n="whatsapp" s={12}/> Chiama
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    )}
    {/* ── BARRA NAV RIUNITO ── */}
    <div style={{display:"flex",gap:6,marginBottom:10}}>
      {[["agenda","Agenda"],["pazienti","Pazienti"],["preventivi","Preventivi"],["piani","Piani di cura"],["lista-attesa","Lista d'attesa"]].map(([id,label])=>(
        <button key={id}
          className={`btn btn-sm ${viewR===id?"btn-primary":"btn-secondary"}`}
          onClick={()=>{ setViewR(id); if(id==="preventivi") caricaPrevR(); if(id==="piani") caricaPianiR(); }}>
          {label}
        </button>
      ))}
    </div>

    {/* ── VIEW: LISTA D'ATTESA ── */}
    {viewR==="lista-attesa" && <ListaAttesaPage />}

    {/* ── VIEW: PREVENTIVI ── */}
    {viewR==="preventivi" && (
      <div className="card">
        <div className="card-header"><span className="card-title">Tutti i preventivi</span></div>
        {loadingListR ? <div className="empty">Caricamento…</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Paziente</th><th>Data</th><th>Totale</th><th>Stato</th><th></th></tr></thead>
              <tbody>
                {prevListR.map(pr=>(
                  <tr key={pr.id} className="clickable" onClick={()=>{ caricaPazDiretto({id:pr.paziente_id}); setViewR("agenda"); }}>
                    <td className="font-bold">{pr.paziente_nome}</td>
                    <td className="text-sm" data-label="Data">{pr.created_at?new Date(pr.created_at).toLocaleDateString("it-IT"):"—"}</td>
                    <td className="text-sm font-bold" data-label="Totale">{totPreventivoTxt(pr)}</td>
                    <td data-label="Stato"><span className={`badge ${pr.stato==="accettato"?"bg-green":pr.stato==="rifiutato"?"bg-red":""}`}>{pr.stato||"in_attesa"}</span></td>
                    <td onClick={e=>e.stopPropagation()} style={{display:'flex',gap:6,justifyContent:'flex-end'}}>
                      <button className="btn btn-sm btn-secondary" onClick={()=>{ caricaPazDiretto({id:pr.paziente_id}); setViewR("agenda"); }}>Apri paziente</button>
                      <button className="btn btn-sm btn-ghost btn-icon" style={{color:'#DC2626'}} title="Elimina preventivo" onClick={e=>eliminaPrevR(pr.id,e)}><I n="trash" s={13}/></button>
                    </td>
                  </tr>
                ))}
                {prevListR.length===0 && <tr><td colSpan={5}><div className="empty">Nessun preventivo</div></td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    )}

    {/* ── VIEW: PIANI ── */}
    {viewR==="piani" && (
      <div className="card">
        <div className="card-header"><span className="card-title">Tutti i piani di cura</span></div>
        {loadingListR ? <div className="empty">Caricamento…</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Paziente</th><th>Lavori totali</th><th>Da fare</th><th>Eseguiti</th><th>Residuo</th><th></th></tr></thead>
              <tbody>
                {pianiListR.map(p=>(
                  <tr key={p.paziente_id} className="clickable" onClick={()=>{ caricaPazDiretto({id:p.paziente_id}); setViewR("agenda"); }}>
                    <td className="font-bold">{p.paziente_cognome} {p.paziente_nome}</td>
                    <td className="text-sm" data-label="Lavori totali">{p.n_lavori||0}</td>
                    <td className="text-sm" data-label="Da fare">{p.n_da_fare||0}</td>
                    <td className="text-sm" data-label="Eseguiti">{p.n_eseguiti||0}</td>
                    <td className="text-sm font-bold" data-label="Residuo">€{Number(p.residuo||0).toLocaleString("it")}</td>
                    <td><button className="btn btn-sm btn-secondary">Apri paziente</button></td>
                  </tr>
                ))}
                {pianiListR.length===0 && <tr><td colSpan={6}><div className="empty">Nessun piano di cura</div></td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    )}

    {/* ── LAYOUT 2 COLONNE: agenda + pazienti ── */}
    {(viewR==="agenda"||viewR==="pazienti") &&
    <div className="riunito-split" style={{display:"grid",gridTemplateColumns:"290px 1fr",gap:16,height:"calc(100dvh - 114px)",padding:"0 0 16px"}}>

      {/* ── LEFT: agenda o ricerca pazienti ── */}
      <div className="card" style={{display:"flex",flexDirection:"column",overflow:"hidden",borderRadius:10}}>
        <div style={{flexShrink:0,padding:"10px 10px 6px",borderBottom:"1px solid var(--border)"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
            <span style={{fontWeight:700,fontSize:14}}>{riunitoNome||"Riunito"}</span>
            {viewR==="agenda" && <button className="btn btn-sm btn-primary" style={{fontSize:11}} onClick={apriNuovoApp}><I n="plus" s={11}/> Appuntamento</button>}
          </div>
          {viewR==="agenda" && (
            <div style={{display:"flex",alignItems:"center",gap:4}}>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>navigaGiorno(-1)}>‹</button>
              <input type="date" className="form-input" style={{flex:1,fontSize:12,padding:"3px 6px"}} value={dataAgenda}
                onChange={e=>{setDataAgenda(e.target.value);caricaAppuntamenti(e.target.value);}}/>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>navigaGiorno(1)}>›</button>
            </div>
          )}
          {viewR==="pazienti" && (
            <input className="form-input" style={{fontSize:12,padding:"4px 8px"}} placeholder="Cerca paziente…"
              value={pazSearchR} onChange={e=>setPazSearchR(e.target.value)} autoFocus/>
          )}
        </div>

        <div style={{flex:1,overflowY:"auto",padding:"8px 6px"}}>
          {/* Agenda */}
          {viewR==="agenda" && (<>
            {appuntamenti.length === 0 && (
              <div style={{padding:"32px 0",textAlign:"center",color:"var(--text3)",fontSize:13}}>Nessun appuntamento</div>
            )}
            {appuntamenti.map(a => {
              const si = statoInfo[a.stato] || statoInfo.in_attesa;
              const sel = selApp?.id === a.id;
              return (
                <div key={a.id} onClick={() => selezionaApp(a)}
                  style={{padding:"9px 10px",borderRadius:8,marginBottom:5,cursor:"pointer",
                    background: sel ? "var(--accent-l)" : "var(--surface2)",
                    border: sel ? "1.5px solid var(--accent-m)" : "1px solid var(--border)",transition:"all .1s"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:3}}>
                    <span style={{fontWeight:700,fontSize:13}}>{a.paziente_nome}</span>
                    <div style={{display:"flex",alignItems:"center",gap:3}}>
                      <span style={{fontSize:11,color:"var(--text3)",whiteSpace:"nowrap"}}>{a.start_time?.slice(0,5)}–{a.end_time?.slice(0,5)}</span>
                      <button className="btn btn-ghost btn-icon" style={{width:20,height:20,padding:0}} onClick={e=>apriEditApp(a,e)} title="Modifica"><I n="edit" s={10}/></button>
                      <button className="btn btn-ghost btn-icon" style={{width:20,height:20,padding:0,color:"#EF4444"}} onClick={e=>cancellaApp(a.id,e)} title="Cancella"><I n="trash" s={10}/></button>
                    </div>
                  </div>
                  {a.note && <div style={{fontSize:11,color:"var(--text3)",marginBottom:4,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.note}</div>}
                  <div style={{display:"flex",gap:4,alignItems:"center",flexWrap:"wrap"}}>
                    <span style={{display:"inline-block",padding:"1px 7px",borderRadius:20,fontSize:10,fontWeight:600,background:si.bg,color:si.color}}>{si.label}</span>
                    {(a.stato==="confermato"||a.stato==="incerto"||a.stato==="in_attesa") && (
                      <button className="btn btn-sm" style={{background:"#DCFCE7",color:"#15803D",border:"1px solid #BBF7D0",fontSize:10,padding:"1px 7px",fontWeight:600}}
                        onClick={e=>cambiaStato(a.id,"arrivato",e)}>✓ Arrivato</button>
                    )}
                    {a.stato==="arrivato" && (
                      <button className="btn btn-sm" style={{background:"#FEF3C7",color:"#92400E",border:"1px solid #FDE68A",fontSize:10,padding:"1px 7px",fontWeight:600}}
                        onClick={e=>cambiaStato(a.id,"in_corso",e)}>▶ In cura</button>
                    )}
                    {a.stato==="in_corso" && (
                      <button className="btn btn-sm" style={{background:"#E0E7FF",color:"#3730A3",border:"1px solid #C7D2FE",fontSize:10,padding:"1px 7px",fontWeight:600}}
                        onClick={e=>cambiaStato(a.id,"completato",e)}>✓ Concluso</button>
                    )}
                  </div>
                </div>
              );
            })}
          </>)}

          {/* Ricerca pazienti */}
          {viewR==="pazienti" && (<>
            {pazSearchR.length < 2 && (
              <div style={{padding:"28px 0",textAlign:"center",color:"var(--text3)",fontSize:12}}>Digita almeno 2 caratteri</div>
            )}
            {pazListR.map(p => (
              <div key={p.id} onClick={()=>caricaPazDiretto(p)}
                style={{padding:"9px 10px",borderRadius:8,marginBottom:5,cursor:"pointer",
                  background: paziente?.id===p.id ? "var(--accent-l)" : "var(--surface2)",
                  border: paziente?.id===p.id ? "1.5px solid var(--accent-m)" : "1px solid var(--border)"}}>
                <div style={{fontWeight:700,fontSize:13}}>{p.cognome} {p.nome}</div>
                <div style={{fontSize:11,color:"var(--text3)"}}>{p.telefono||""}{p.data_nascita?" · "+new Date(p.data_nascita).toLocaleDateString("it-IT"):""}</div>
              </div>
            ))}
            {pazSearchR.length >= 2 && pazListR.length === 0 && (
              <div style={{padding:"28px 0",textAlign:"center",color:"var(--text3)",fontSize:12}}>Nessun paziente trovato</div>
            )}
          </>)}
        </div>

        <div style={{flexShrink:0,padding:"8px 6px",borderTop:"1px solid var(--border)"}}>
          <button className="btn btn-secondary" style={{width:"100%",fontSize:12}}
            onClick={()=>{setSelApp(null);setPaziente(null);setPiani([]);setPreventivi([]);setShowNuovoPaz(true);setEditPaz(false);setErr("");}}>
            <I n="plus" s={12}/> Nuovo paziente
          </button>
        </div>
      </div>

      {/* ── RIGHT: workspace paziente ── */}
      <div style={{overflowY:"auto",display:"flex",flexDirection:"column",gap:12}}>
        {err && <div className="alert alert-error">{err}</div>}

        {/* ── Nuovo paziente form ── */}
        {showNuovoPaz && (
          <div className="card">
            <div className="card-header">
              <span className="card-title">Nuovo Paziente</span>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{setShowNuovoPaz(false);setErr("");}}><I n="x"/></button>
            </div>
            <div className="card-body">
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                {[["Nome *","nome"],["Cognome *","cognome"],["Telefono *","telefono"],["Email","email"],["Codice Fiscale","cf"]].map(([lbl,k])=>(
                  <div key={k} className="form-group">
                    <label className="form-label">{lbl}</label>
                    <input className="form-input" value={nuovoPazForm[k]} onChange={e=>setNuovoPazForm(f=>({...f,[k]:k==="cf"?e.target.value.toUpperCase():e.target.value}))}/>
                  </div>
                ))}
                <div className="form-group">
                  <label className="form-label">Data di nascita</label>
                  <input type="date" className="form-input" value={nuovoPazForm.data_nascita} onChange={e=>setNuovoPazForm(f=>({...f,data_nascita:e.target.value}))}/>
                </div>
                <div className="form-group" style={{gridColumn:"1/-1"}}>
                  <label className="form-label">Note</label>
                  <textarea className="form-input" rows={2} value={nuovoPazForm.note} onChange={e=>setNuovoPazForm(f=>({...f,note:e.target.value}))}/>
                </div>
              </div>
              <div className="flex gap2 mt4">
                <button className="btn btn-primary" disabled={saving} onClick={creaPaziente}>{saving?"Salvo…":"Salva paziente"}</button>
                <button className="btn btn-secondary" onClick={()=>{setShowNuovoPaz(false);setErr("");}}>Annulla</button>
              </div>
            </div>
          </div>
        )}

        {/* ── Scheda paziente ── */}
        {paziente && !showNuovoPaz && (
          <SchedaPaz pazienteId={paziente.id} onBack={()=>{setPaziente(null);setSelApp(null);}} inlineMode={true} />
        )}

        {/* Placeholder vuoto */}
        {!paziente && !showNuovoPaz && !loadingPaz && (
          <div className="card" style={{flex:1}}>
            <div className="empty" style={{padding:"80px 0",flexDirection:"column",gap:12}}>
              <div style={{fontSize:36}}>🦷</div>
              <div>{viewR==="pazienti"?"Cerca e seleziona un paziente":"Seleziona un appuntamento per aprire la scheda paziente"}</div>
              <div style={{fontSize:12,color:"var(--text3)"}}>oppure crea un nuovo paziente dalla lista</div>
            </div>
          </div>
        )}
        {loadingPaz && <div className="card"><div className="empty">Caricamento scheda…</div></div>}
      </div>
    </div>}

    {/* ── Modal nuovo/modifica appuntamento ── */}
    {/* Modal opzioni stampa preventivo */}
    {modalApp !== null && (
      <div className="overlay">
        <div className="modal" style={{maxWidth:480}}>
          <div className="modal-header">
            <div className="modal-title">{modalApp==='new'?'Nuovo appuntamento':'Modifica appuntamento'}</div>
            <button className="btn btn-ghost btn-icon" onClick={()=>{setModalApp(null);setPianoModal([]);setSeduteModal([]);setSedutaSel('');setStepsModal([]);setModalPianoCuraId(null);setAltrePrestazioni([]);}}><I n="x"/></button>
          </div>
          <div className="modal-body">
            {/* Ricerca paziente */}
            <div className="form-group mb3" style={{position:'relative'}}>
              <label className="form-label">Paziente *</label>
              <input className="form-input" placeholder="Cerca per nome, cognome, CF…"
                value={pazSearch}
                onChange={e=>cercaPazienti(e.target.value)}
                autoFocus={modalApp==='new'}/>
              {pazFound.length>0 && (
                <div style={{position:'absolute',zIndex:300,top:'100%',left:0,right:0,background:'white',border:'1px solid var(--border)',borderRadius:6,boxShadow:'0 4px 16px rgba(0,0,0,.12)',maxHeight:180,overflowY:'auto'}}>
                  {pazFound.map(p=>(
                    <div key={p.id} onMouseDown={()=>{setFormApp(f=>({...f,paziente_id:p.id,paziente_nome:`${p.nome} ${p.cognome}`}));setPazSearch(`${p.nome} ${p.cognome}`);setPazFound([]);}}
                      style={{padding:'8px 12px',cursor:'pointer',fontSize:13,borderBottom:'1px solid var(--border)'}}>
                      <strong>{p.nome} {p.cognome}</strong>{p.telefono?<span style={{color:'var(--text3)',marginLeft:8,fontSize:11}}>{p.telefono}</span>:null}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {/* Lavori da fare del paziente (caricati live al cambio paziente nel modal) */}
            {formApp.paziente_id && (
              <div className="form-group mb3">
                <label className="form-label">Lavori da fare <span style={{fontWeight:400,color:'var(--text3)',fontSize:11}}>(seleziona per impostare nota e seduta)</span></label>
                {pianoModalLoading ? (
                  <div style={{fontSize:12,color:'var(--text3)',padding:'4px 0'}}>Caricamento…</div>
                ) : pianoModal.length === 0 ? (
                  <div style={{fontSize:12,color:'var(--text3)',fontStyle:'italic',padding:'4px 0'}}>Nessun lavoro in sospeso</div>
                ) : (
                  <div style={{display:'flex',flexWrap:'wrap',gap:5,marginTop:4}}>
                    {pianoModal.map(l=>{
                      const isSelected = modalPianoCuraId===l.id;
                      return (
                        <div key={l.id} style={{display:'flex',alignItems:'center',borderRadius:20,border:'1px solid',overflow:'hidden',
                          background: isSelected ? 'var(--petrolio)' : '#F3F4F6',
                          borderColor:isSelected ? 'var(--petrolio)' : 'var(--line)',
                        }}>
                          <button type="button"
                            style={{padding:'3px 8px 3px 10px',fontSize:11,fontWeight:600,cursor:'pointer',border:'none',background:'transparent',
                              color: isSelected ? 'white' : 'var(--ink)',
                            }}
                            onClick={()=>{
                              const deselect = isSelected;
                              let prestId = l.prestazione_id || null;
                              if (!prestId && !deselect && listino.length > 0) {
                                const d = l.descrizione.toLowerCase();
                                const m = listino.find(p => d.includes(p.descrizione.toLowerCase()))
                                       || listino.find(p => p.descrizione.toLowerCase().includes(d));
                                if (m) prestId = m.id;
                              }
                              setModalPianoCuraId(deselect ? null : l.id);
                              setModalPianoPrestazioneId(deselect ? null : prestId);
                              setModalInitNote(deselect ? '' : l.descrizione);
                              setSedutaSel('');
                              setStepsModal([]);
                              setFormApp(f=>({...f, note: deselect ? '' : l.descrizione}));
                            }}>
                            {l.descrizione}
                          </button>
                          <button type="button" title="Rimuovi dal piano"
                            style={{padding:'3px 7px 3px 4px',fontSize:11,cursor:'pointer',border:'none',background:'transparent',
                              color: isSelected ? 'rgba(255,255,255,0.7)' : '#DC2626', lineHeight:1,
                            }}
                            onClick={e=>{e.stopPropagation();eliminaPianoItem(l.id);}}>
                            ×
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
                {/* Sedute del lavoro selezionato — step tracciati per questo paziente */}
                {stepsModal.length > 0 && (
                  <div style={{marginTop:10,padding:'10px 12px',background:'#F8FAFC',borderRadius:8,border:'1px solid var(--border)'}}>
                    <div style={{fontSize:11,color:'var(--text3)',marginBottom:6,fontWeight:600}}>
                      Seleziona seduta —
                      <span style={{marginLeft:4,color: stepsModal.filter(s=>s.stato==='concluso').length===stepsModal.length?'#16A34A':'var(--accent)'}}>
                        {stepsModal.filter(s=>s.stato==='concluso').length}/{stepsModal.length} già eseguite
                      </span>
                    </div>
                    <div style={{display:'flex',flexWrap:'wrap',gap:5}}>
                      {stepsModal.map((s,idx)=>{
                        const isConcluso = s.stato==='concluso';
                        const isSel      = sedutaSel===String(s.id);
                        return (
                          <button key={s.id} type="button" disabled={isConcluso}
                            style={{padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:600,
                              cursor:isConcluso?'default':'pointer', border:'1px solid',
                              background:  isConcluso?'#F3F4F6':isSel?'var(--accent)':'#EFF6FF',
                              color:       isConcluso?'var(--text3)':isSel?'white':'#1D4ED8',
                              borderColor: isConcluso?'var(--line)':isSel?'var(--accent)':'#BFDBFE',
                              textDecoration:isConcluso?'line-through':'none',
                              opacity:isConcluso?0.6:1,
                            }}
                            onClick={()=>{
                              if (isConcluso) return;
                              setSedutaSel(isSel?'':String(s.id));
                              if (!isSel) {
                                setFormApp(f=>({...f, note:s.nome,
                                  prestazione_id:     s.prestazione_id   ||f.prestazione_id||null,
                                  prestazione_nome:   s.prestazione_nome ||f.prestazione_nome||'',
                                  prestazione_durata: s.durata_minuti    ||f.prestazione_durata||0,
                                }));
                                if (s.prestazione_nome) setPrestSearch(s.prestazione_nome);
                              }
                            }}>
                            <span style={{fontSize:9,marginRight:3,opacity:.5}}>{idx+1}.</span>
                            {isConcluso&&'✓ '}{s.nome}
                            {isConcluso&&s.data_esecuzione&&<span style={{fontSize:9,marginLeft:4,opacity:.6}}>{new Date(s.data_esecuzione.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT',{day:'2-digit',month:'2-digit'})}</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
            <div className="form-row mb3">
              <div className="form-group">
                <label className="form-label">Data</label>
                <input type="date" className="form-input" value={formApp.data} onChange={e=>setFormApp(f=>({...f,data:e.target.value}))}/>
              </div>
              <div className="form-group">
                <label className="form-label">Riunito</label>
                <select className="form-select" value={formApp.riunito} onChange={e=>setFormApp(f=>({...f,riunito:e.target.value}))}>
                  {['Riunito 1','Riunito 2','Estetica'].map(r=>(
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-row mb3">
              <div className="form-group">
                <label className="form-label">Tipo visita</label>
                <select className="form-select" value={formApp.tipo} onChange={e=>setFormApp(f=>({...f,tipo:e.target.value}))}>
                  {['igiene','produzione','estetica','acquisizione','urgenza'].map(t=>(
                    <option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>
                  ))}
                </select>
              </div>
            </div>
            {/* Procedura prevista — combobox dal listino */}
            <div className="form-group mb3" style={{position:'relative'}}>
              <label className="form-label">Procedura prevista <span style={{fontWeight:400,color:'var(--text3)'}}>(opzionale — durata consigliata, non vincolante)</span></label>
              <input className="form-input" placeholder="Cerca nel listino…"
                value={prestSearch}
                onChange={e=>{setPrestSearch(e.target.value); if(!e.target.value) setFormApp(f=>({...f,prestazione_id:null,prestazione_nome:'',prestazione_durata:0}));}}
                onFocus={()=>setPrestFocus(true)}
                onBlur={()=>setTimeout(()=>setPrestFocus(false),150)}/>
              {prestFocus && listino.length>0 && (
                <div style={{position:'absolute',zIndex:300,top:'100%',left:0,right:0,background:'white',border:'1px solid var(--border)',borderRadius:6,boxShadow:'0 4px 16px rgba(0,0,0,.12)',maxHeight:200,overflowY:'auto'}}>
                  {listino.filter(l=>!prestSearch||l.descrizione.toLowerCase().includes(prestSearch.toLowerCase())||(l.categoria||'').toLowerCase().includes(prestSearch.toLowerCase())).slice(0,30).map(l=>(
                    <div key={l.id} onMouseDown={()=>{
                      // La durata del listino è solo un suggerimento: non sovrascrive un orario fine già impostato dall'operatore
                      const end = formApp.end_time || calcolaEndTime(formApp.start_time, l.durata_minuti);
                      setFormApp(f=>({...f,prestazione_id:l.id,prestazione_nome:l.descrizione,prestazione_durata:l.durata_minuti,end_time:end||f.end_time}));
                      setPrestSearch(l.descrizione); setPrestFocus(false);
                    }} style={{padding:'8px 12px',cursor:'pointer',fontSize:12,borderBottom:'1px solid var(--border)'}}>
                      <span style={{fontWeight:600}}>{l.descrizione}</span>
                      {l.categoria&&<span style={{color:'var(--text3)',marginLeft:6,fontSize:11}}>{l.categoria}</span>}
                      <span style={{float:'right',color:'var(--accent)',fontSize:11,fontWeight:600}}>{l.durata_minuti||30} min</span>
                    </div>
                  ))}
                  {listino.filter(l=>!prestSearch||l.descrizione.toLowerCase().includes(prestSearch.toLowerCase())||(l.categoria||'').toLowerCase().includes(prestSearch.toLowerCase())).length===0 && (
                    <div style={{padding:'10px 12px',fontSize:12,color:'var(--text3)'}}>Nessuna corrispondenza</div>
                  )}
                </div>
              )}
              {formApp.prestazione_id && (
                <div style={{marginTop:4,fontSize:11,color:'var(--accent)'}}>
                  Durata: <strong>{formApp.prestazione_durata} min</strong>
                  {formApp.end_time && <span style={{marginLeft:8,color:'var(--text3)'}}>→ fine prevista <strong>{formApp.end_time}</strong></span>}
                  <button style={{marginLeft:10,background:'none',border:'none',cursor:'pointer',color:'var(--text3)',fontSize:11}}
                    onClick={()=>{setFormApp(f=>({...f,prestazione_id:null,prestazione_nome:'',prestazione_durata:0}));setPrestSearch('');setSeduteModal([]);setSedutaSel('');}}>× rimuovi</button>
                </div>
              )}
              {/* Sedute dalla prestazione listino — mostra se: nessun lavoro selezionato, oppure lavoro selezionato ma senza sedute tracciate */}
              {seduteModal.length > 0 && (!modalPianoCuraId || stepsModal.length === 0) && (
                <div style={{marginTop:8}}>
                  <div style={{fontSize:11,color:'var(--text3)',marginBottom:4}}>Seduta:</div>
                  <div style={{display:'flex',flexWrap:'wrap',gap:5}}>
                    {seduteModal.map(s=>(
                      <button key={s.id} type="button"
                        style={{padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:600,cursor:'pointer',border:'1px solid',
                          background:  sedutaSel===String(s.id) ? 'var(--accent)'  : '#EFF6FF',
                          color:       sedutaSel===String(s.id) ? 'white'           : '#1D4ED8',
                          borderColor: sedutaSel===String(s.id) ? 'var(--accent)'  : '#BFDBFE',
                        }}
                        onClick={()=>{
                          const isSelected = sedutaSel===String(s.id);
                          setSedutaSel(isSelected ? '' : String(s.id));
                          if (!isSelected) setFormApp(f=>({...f, note: s.nome}));
                        }}>
                        {s.nome}{s.durata_minuti?<span style={{opacity:.65,fontWeight:400}}> {s.durata_minuti}min</span>:null}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <ExtraPrestazioniPicker listino={listino} value={altrePrestazioni} onChange={setAltrePrestazioni} excludeId={formApp.prestazione_id}/>
            <div className="form-row mb3">
              <div className="form-group">
                <label className="form-label">Inizio *</label>
                <input type="time" className="form-input" value={formApp.start_time}
                  onChange={e=>{
                    const st = e.target.value;
                    // Se l'orario fine non è ancora stato impostato, lo suggerisce dalla durata della prestazione; altrimenti lo lascia intatto
                    setFormApp(f=>({...f, start_time:st, end_time: f.end_time || (f.prestazione_durata ? calcolaEndTime(st, f.prestazione_durata) : f.end_time)}));
                  }}/>
              </div>
              <div className="form-group">
                <label className="form-label">Fine</label>
                <input type="time" className="form-input" value={formApp.end_time} onChange={e=>setFormApp(f=>({...f,end_time:e.target.value}))}/>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Note</label>
              <input className="form-input" value={formApp.note} onChange={e=>setFormApp(f=>({...f,note:e.target.value}))} placeholder="Facoltativo"/>
            </div>
            <div className="form-group">
              <label style={{display:'flex',alignItems:'center',gap:8,cursor:'pointer',userSelect:'none'}}>
                <input type="checkbox" checked={!!formApp.tecnico_presente}
                  onChange={e=>setFormApp(f=>({...f,tecnico_presente:e.target.checked}))}
                  style={{width:16,height:16,accentColor:'var(--petrolio)',cursor:'pointer'}}/>
                <span style={{fontWeight:600,fontSize:13}}>🔬 Presenza tecnico di laboratorio richiesta</span>
              </label>
            </div>
          </div>
          {errApp && <div className="alert alert-error" style={{margin:'0 16px 8px',fontSize:13}}>{errApp}</div>}
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={()=>{setModalApp(null);setPianoModal([]);setSeduteModal([]);setSedutaSel('');setStepsModal([]);setModalPianoCuraId(null);setAltrePrestazioni([]);}}>Annulla</button>
            <button className="btn btn-primary" onClick={salvaApp} disabled={saving||!formApp.paziente_id||!formApp.start_time}>
              {saving?'Salvo…':'Salva'}
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("gestionale_token"));
  const [utenteAuth, setUtenteAuth] = useState(() => {
    try { return JSON.parse(localStorage.getItem("gestionale_utente")); } catch { return null; }
  });

  const [page, _setPage] = useState(() => {
    try {
      const u = JSON.parse(localStorage.getItem("gestionale_utente"));
      return u?.ruolo === "riunito" ? "riunito" : "dashboard";
    } catch { return "dashboard"; }
  });
  // Keep-alive: pagine visitate di recente restano montate ma nascoste
  const _alivePages    = useRef(new Set());
  const _pageTimes     = useRef({});
  const _currentPgRef  = useRef(page);
  const [, _forceAlive] = useReducer(x=>x+1, 0);
  const setPage = useCallback((newPage) => {
    const cur = _currentPgRef.current;
    if (cur !== newPage) {
      _pageTimes.current[cur] = Date.now();
      _alivePages.current.add(cur);
      _currentPgRef.current = newPage;
    }
    _setPage(newPage);
  }, []);
  // Smonta le pagine non visitate da più di 2 minuti
  useEffect(() => {
    const t = setInterval(() => {
      const now = Date.now();
      let changed = false;
      _alivePages.current.forEach(p => {
        if (now - (_pageTimes.current[p] || 0) > 2 * 60 * 1000) {
          _alivePages.current.delete(p);
          delete _pageTimes.current[p];
          changed = true;
        }
      });
      if (changed) _forceAlive();
    }, 30000);
    return () => clearInterval(t);
  }, []);
  const _alive = (p) => page === p || _alivePages.current.has(p);
  // display:contents rende il div trasparente al layout flex (non spezza flex:1 di .page)
  const _vis   = (p) => ({ display: page === p ? 'contents' : 'none' });
  const [pazienti, setPazienti] = useState([]);
  const [piani, setPiani] = useState(PIANI);
  const [preventivi, setPreventivi] = useState([]);
  const [pacchetti, setPacchetti] = useState(PACCHETTI);
  const [vendite, setVendite] = useState(VENDITE);
  const [appuntamenti, setAppuntamenti] = useState(APPUNTAMENTI);
  const [notifiche, setNotifiche] = useState(NOTIFICHE_INIT);
  const [selectedPazId, setSelectedPazId] = useState(null);
  const [showNotif, setShowNotif] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const notifRef = useRef(null);

  const handleLogin = (tok, utente) => {
    localStorage.setItem("gestionale_token", tok);
    localStorage.setItem("gestionale_utente", JSON.stringify(utente));
    setToken(tok);
    setUtenteAuth(utente);
    setPage(utente.ruolo === "riunito" ? "riunito" : "dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("gestionale_token");
    localStorage.removeItem("gestionale_utente");
    setToken(null);
    setUtenteAuth(null);
  };

  // Valida il token all'avvio: se scaduto o invalido → logout forzato
  useEffect(() => {
    if (!token) return;
    fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      .then(r => { if (!r.ok) handleLogout(); })
      .catch(() => {});
  }, []);

  // Carica pazienti e preventivi reali dal DB
  useEffect(() => {
    if (!token) return;
    apiFetch('/api/pazienti').then(async r => { if (r.ok) setPazienti(await r.json()); });
    apiFetch('/api/preventivi').then(async r => { if (r.ok) setPreventivi(await r.json()); });
  }, [token]);

  // ── WebSocket: notifiche real-time ────────────────────────
  useEffect(() => {
    if (!token) return;
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${location.host}/ws?token=${token}`);

    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.tipo === 'paziente_arrivato') {
          // Beep doppio con Web Audio API
          try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const playTone = (freq, start, dur) => {
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.connect(gain); gain.connect(ctx.destination);
              osc.type = 'sine';
              osc.frequency.value = freq;
              gain.gain.setValueAtTime(0, ctx.currentTime + start);
              gain.gain.linearRampToValueAtTime(0.35, ctx.currentTime + start + 0.01);
              gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
              osc.start(ctx.currentTime + start);
              osc.stop(ctx.currentTime + start + dur);
            };
            playTone(880, 0,    0.25);
            playTone(660, 0.3,  0.35);
          } catch (_) {}
          // Aggiunge la notifica in cima alla campanella
          setNotifiche(prev => [{
            id: Date.now(),
            tipo: 'paziente_arrivato',
            msg: msg.messaggio,
            letto: false,
            ora: new Date().toLocaleTimeString('it-IT', {hour:'2-digit', minute:'2-digit'}),
          }, ...prev]);
        }
      } catch (_) {}
    };

    ws.onerror = () => {};
    return () => ws.close();
  }, [token]);

  useEffect(() => {
    const fn = (e) => { if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotif(false); };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  const unread = notifiche.filter(n => !n.letto).length;

  if (!token) return <LoginScreen onLogin={handleLogin} />;

  const openPaz = (p) => { setSelectedPazId(p.id); setPage("scheda"); };
  const recallList = pazienti.filter(p => recallUrgency(p) !== null).sort((a,b) => monthsAgo(b.ultima_visita) - monthsAgo(a.ultima_visita));
  const prevScaduti = preventivi.filter(p => p.stato === "in_attesa" && daysAgo(p.created_at) > 7);

  const isRiunito = utenteAuth?.ruolo === "riunito";

  const navSections = isRiunito
    ? [
        { label: "Postazione", items: [
          { id:"riunito",   label:"Area Riunito",        icon:"dashboard"   },
          { id:"agenda",    label:"Agenda",               icon:"calendar"    },
          { id:"pazienti",  label:"Pazienti",             icon:"paziente"    },
          { id:"tesserino", label:"Timbratura",           icon:"operatori"   },
          { id:"registra",  label:"Registra prestazione", icon:"clipboard"  },
        ]},
      ]
    : [
        { label: "Area Admin", items: [
          { id:"dashboard",    label:"Dashboard",        icon:"dashboard"  },
          { id:"agenda",       label:"Agenda",            icon:"calendar"  },
          { id:"lista-attesa", label:"Lista d'attesa",    icon:"recall"    },
          { id:"pazienti",     label:"Pazienti",          icon:"paziente"  },
          { id:"listino",      label:"Listino prestazioni", icon:"listino" },
          { id:"pacchetti",    label:"Pacchetti",          icon:"shield"   },
          { id:"report",       label:"Report economico",   icon:"barchart" },
        ]},
        { label: "Operatori", items: [
          { id:"tesserino",      label:"Timbratura",      icon:"operatori"  },
          { id:"compensi",       label:"Compensi",        icon:"euro"       },
          { id:"giornaliere",    label:"Foglio Giornaliere", icon:"file"    },
          ...(utenteAuth?.ruolo === "admin" ? [{ id:"operatori-admin", label:"Gestione operatori", icon:"edit" }] : []),
        ]},
        ...(utenteAuth?.ruolo === "admin" ? [{ label: "Laboratorio", items: [
          { id:"prescrizioni-lab",  label:"Prescrizioni Lab",       icon:"clipboard" },
          { id:"laboratori-admin",  label:"Anagrafica laboratori",  icon:"settings"  },
          { id:"maurizio",          label:"Appuntamenti Maurizio",   icon:"calendar"  },
        ]}] : []),
        { label: "Automazioni", items: [
          { id:"recall",    label:"Recall pazienti", icon:"recall",  badge: recallList.filter(p=>recallUrgency(p)?.level==="alta").length },
          { id:"preventivi",label:"Preventivi", icon:"file", badge: prevScaduti.length },
          { id:"piani",     label:"Piani di cura",   icon:"clipboard"  },
          { id:"consensi",  label:"Consensi informati", icon:"file"    },
          { id:"premi",     label:"Premio produzione", icon:"award"   },
          { id:"fatturazione", label:"Fatturazione Genya", icon:"genya" },
        ]},
        ...(utenteAuth?.ruolo === "admin" ? [{ label: "Studio", items: [
          { id:"impostazioni", label:"Impostazioni", icon:"edit" },
        ]}] : []),
      ];

  return (
    <>
      <style>{CSS}</style>
      <div className="layout">
        {/* BACKDROP mobile */}
        <div className={`sidebar-backdrop${sidebarOpen ? ' open' : ''}`} onClick={() => setSidebarOpen(false)} />
        {/* SIDEBAR */}
        <div className={`sidebar${sidebarOpen ? ' sidebar-open' : ''}`}>
          <div className="sidebar-logo">
            <img className="sidebar-logo-img" src="/sardent-logo.png" alt="Sardent"
              onError={e => { e.target.style.display='none'; }} />
            <div>
              <span className="sidebar-logo-name">Sardent</span>
              <span className="sidebar-logo-sub">F.lli Pintadu</span>
            </div>
          </div>
          <nav className="sidebar-nav">
            {navSections.map(sec => (
              <div key={sec.label}>
                <div className="nav-section">{sec.label}</div>
                {sec.items.map(item => (
                  <div key={item.id}
                    className={`nav-item${page === item.id || (page === "scheda" && item.id === "pazienti") ? " active" : ""}`}
                    onClick={() => { setPage(item.id); setSidebarOpen(false); }}>
                    <I n={item.icon} s={16} />
                    {item.label}
                    {item.badge > 0 && <span className="nav-badge">{item.badge}</span>}
                  </div>
                ))}
              </div>
            ))}
          </nav>
          <div className="sidebar-footer">
            <div className="sidebar-user-chip">
              <div className="sidebar-avatar">
                {utenteAuth ? ((utenteAuth.nome?.[0]||'') + (utenteAuth.cognome?.[0]||'')).toUpperCase() : '?'}
              </div>
              <div style={{minWidth:0}}>
                <div className="sidebar-user">{utenteAuth ? `${utenteAuth.nome} ${utenteAuth.cognome}` : "—"}</div>
                <div className="sidebar-role">{utenteAuth?.ruolo || ""}</div>
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" style={{width:"100%",justifyContent:"center",fontSize:12,color:"var(--slate)"}} onClick={handleLogout}>Esci</button>
          </div>
        </div>

        {/* MAIN */}
        <div className="main">
          {/* TOPBAR */}
          <div className="topbar">
            <div className="topbar-left">
              <button className="hamburger" onClick={() => setSidebarOpen(o => !o)} aria-label="Menu">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
                </svg>
              </button>
              {page === "scheda" && (
                <button className="btn btn-ghost btn-icon" onClick={() => setPage("pazienti")}><I n="back" s={18}/></button>
              )}
              <h1 className="topbar-title">
                {page === "dashboard" && "Dashboard"}
                {page === "pazienti" && "Pazienti"}
                {page === "scheda" && (() => {
                  const pSel = pazienti.find(p => p.id === selectedPazId);
                  return pSel ? `${pSel.cognome} ${pSel.nome}` : "Scheda Paziente";
                })()}
                {page === "piani" && "Piani di Cura"}
                {page === "agenda" && "Agenda"}
                {page === "recall" && "Recall Pazienti"}
                {page === "preventivi" && "Preventivi"}
                {page === "pacchetti" && "Pacchetti"}
                {page === "premi" && "Premio Produzione"}
                {page === "fatturazione"    && "Fatturazione · Genya"}
                {page === "riunito"        && "Area Riunito"}
                {page === "tesserino"      && (isRiunito ? `Timbratura — ${utenteAuth?.nome} ${utenteAuth?.cognome}` : "Timbratura Operatori")}
                {page === "compensi"       && "Compensi"}
                {page === "giornaliere"    && "Foglio Giornaliere"}
                {page === "operatori-admin"&& "Gestione Operatori"}
                {page === "registra"       && "Registra Prestazione"}
                {page === "report"         && "Report Economico"}
                {page === "listino"        && "Listino Prestazioni"}
                {page === "impostazioni"   && "Impostazioni Studio"}
                {page === "prescrizioni-lab" && "Prescrizioni Laboratorio"}
                {page === "laboratori-admin" && "Anagrafica Laboratori"}
                {page === "maurizio"        && "Appuntamenti Maurizio"}
                {page === "lista-attesa"    && "Lista d'attesa"}
              </h1>
              {page === "recall" && <span className="lvl-badge lvl-1">L1 AUTO</span>}
              {page === "agenda" && <span className="lvl-badge lvl-2">L2 AGENDA</span>}
              {page === "fatturazione" && <span className="lvl-badge lvl-4">L4 SYNC</span>}
            </div>
            {page === "dashboard" && (
              <div className="topbar-search" onClick={()=>setPage("pazienti")}>
                <I n="search" s={15}/>
                <input readOnly placeholder="Cerca paziente, prestazione…" style={{cursor:"pointer"}}/>
              </div>
            )}
            <div className="topbar-actions">
              {page === "dashboard" && (
                <button className="btn btn-primary btn-sm" onClick={()=>setPage("agenda")}>
                  <I n="plus" s={14}/><span className="btn-label"> Nuovo appuntamento</span>
                </button>
              )}
              {/* REFRESH */}
              <button
                title="Ricarica la pagina"
                onClick={() => window.location.reload()}
                style={{background:"none",border:"1px solid var(--line)",borderRadius:8,padding:"5px 8px",cursor:"pointer",color:"var(--slate)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
                </svg>
              </button>
              {/* NOTIFICHE */}
              <div style={{ position:"relative" }} ref={notifRef}>
                <div className="notif-btn flex fac" onClick={() => setShowNotif(!showNotif)}>
                  <I n="bell" s={18} />
                  {unread > 0 && <span className="notif-dot" />}
                </div>
                {showNotif && (
                  <div className="notif-dropdown">
                    <div className="notif-header flex jsb fac">
                      <span>Notifiche</span>
                      <span className="badge bg-red">{unread} nuove</span>
                    </div>
                    {notifiche.map(n => (
                      <div key={n.id} className={`notif-item${!n.letto ? " unread" : ""}`}
                        onClick={() => setNotifiche(notifiche.map(x => x.id === n.id ? {...x, letto:true} : x))}>
                        <div className="flex gap2">
                          {!n.letto && <div className="notif-unread-dot" />}
                          <div style={{ flex:1 }}>
                            <div className="notif-msg">
                              {n.tipo === 'paziente_arrivato' && <span style={{marginRight:5}}>🔔</span>}
                              {n.tipo === 'noshow' && <span style={{marginRight:5}}>⚠️</span>}
                              {n.msg}
                            </div>
                            <div className="notif-time">{n.ora}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* PAGES */}
          {_alive("dashboard") && <div style={_vis("dashboard")}><Dashboard pazienti={pazienti} preventivi={preventivi} vendite={vendite} recallList={recallList} prevScaduti={prevScaduti} notifiche={notifiche} onNav={setPage} onOpenPaz={openPaz} /></div>}
          {_alive("pazienti")  && <div style={_vis("pazienti")}><PazientiPage onOpen={openPaz} /></div>}
          {_alive("scheda") && selectedPazId && <div style={_vis("scheda")}><SchedaPaz pazienteId={selectedPazId} onBack={() => setPage("pazienti")} /></div>}
          {_alive("piani")  && <div style={_vis("piani")}><PianiPage pazienti={pazienti} piani={piani} onOpen={openPaz} /></div>}
          {_alive("agenda")       && <div style={_vis("agenda")}><AgendaPage onOpenPaz={openPaz} /></div>}
          {_alive("lista-attesa") && <div style={_vis("lista-attesa")}><ListaAttesaPage /></div>}
          {_alive("recall")       && <div style={_vis("recall")}><RecallPage recallList={recallList} onOpen={openPaz} /></div>}
          {_alive("preventivi") && <div style={_vis("preventivi")}><PreventiviPage preventivi={preventivi} prevScaduti={prevScaduti}
            onUpdate={async pr => {
              await apiFetch(`/api/preventivi/${pr.id}`, {method:'PUT',body:JSON.stringify({stato:pr.stato})});
              setPreventivi(prev => prev.map(x=>x.id===pr.id?{...x,stato:pr.stato}:x));
            }}
            onDelete={async id => {
              if (!window.confirm('Eliminare questo preventivo?')) return;
              const r = await apiFetch(`/api/preventivi/${id}`, {method:'DELETE'});
              if (r.ok) setPreventivi(prev => prev.filter(x=>x.id!==id));
            }}
          /></div>}
          {_alive("pacchetti")      && <div style={_vis("pacchetti")}><PacchettiPage /></div>}
          {_alive("consensi")       && <div style={_vis("consensi")}><ConsentiPage pazienti={pazienti} onOpenPaz={openPaz} /></div>}
          {_alive("premi")          && <div style={_vis("premi")}><PremiPage vendite={vendite} utenti={UTENTI} pacchetti={pacchetti} pazienti={pazienti} /></div>}
          {_alive("fatturazione")   && <div style={_vis("fatturazione")}><FattPage preventivi={preventivi} pazienti={pazienti} onUpdate={pr=>setPreventivi(preventivi.map(x=>x.id===pr.id?pr:x))} /></div>}
          {_alive("report")         && <div style={_vis("report")}><ReportPage /></div>}
          {_alive("tesserino")      && <div style={_vis("tesserino")}><TesserinoPage utenteAuth={utenteAuth} /></div>}
          {_alive("compensi")       && <div style={_vis("compensi")}><CompensazionePage /></div>}
          {_alive("giornaliere")    && <div style={_vis("giornaliere")}><GiornalierePage /></div>}
          {_alive("operatori-admin")&& <div style={_vis("operatori-admin")}><OperatoriAdminPage /></div>}
          {_alive("registra")       && <div style={_vis("registra")}><RegistraPage /></div>}
          {_alive("listino")        && <div style={_vis("listino")}><ListinoPage /></div>}
          {_alive("impostazioni")   && <div style={_vis("impostazioni")}><ImpostazioniPage /></div>}
          {_alive("prescrizioni-lab") && <div style={_vis("prescrizioni-lab")}><PrescrizioniLabPage /></div>}
          {_alive("laboratori-admin") && <div style={_vis("laboratori-admin")}><LaboratoriAdminPage /></div>}
          {_alive("maurizio")         && <div style={_vis("maurizio")}><MaurizioPage /></div>}
          {page === "riunito"        && <RiunitoPage utenteAuth={utenteAuth} />}

          {/* ── BOTTOM NAV — solo mobile ── */}
          <nav className="bottom-nav" aria-label="Navigazione principale">
            <div className="bottom-nav-inner">
              {isRiunito ? (<>
                <button className={`bottom-nav-item${page==='riunito'?' active':''}`}
                  onClick={()=>{setPage('riunito');setSidebarOpen(false)}}>
                  <I n="dashboard" s={22}/><span>Riunito</span>
                </button>
                <button className={`bottom-nav-item${page==='tesserino'?' active':''}`}
                  onClick={()=>{setPage('tesserino');setSidebarOpen(false)}}>
                  <I n="operatori" s={22}/><span>Timbratura</span>
                </button>
                <button className={`bottom-nav-item${page==='agenda'?' active':''}`}
                  onClick={()=>{setPage('agenda');setSidebarOpen(false)}}>
                  <I n="calendar" s={22}/><span>Agenda</span>
                </button>
              </>) : (<>
                <button className={`bottom-nav-item${page==='agenda'?' active':''}`}
                  onClick={()=>{setPage('agenda');setSidebarOpen(false)}}>
                  <I n="calendar" s={22}/><span>Agenda</span>
                </button>
                <button className={`bottom-nav-item${(page==='pazienti'||page==='scheda')?' active':''}`}
                  onClick={()=>{setPage('pazienti');setSidebarOpen(false)}}>
                  <I n="paziente" s={22}/><span>Pazienti</span>
                </button>
                <button className={`bottom-nav-item${page==='dashboard'?' active':''}`}
                  onClick={()=>{setPage('dashboard');setSidebarOpen(false)}}>
                  <I n="dashboard" s={22}/><span>Dashboard</span>
                </button>
              </>)}
              <button className="bottom-nav-item" onClick={()=>setSidebarOpen(o=>!o)} aria-label="Menu">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
                </svg>
                <span>Altro</span>
              </button>
            </div>
          </nav>
        </div>
      </div>
    </>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
function Dashboard({ pazienti, preventivi, vendite, recallList, prevScaduti, notifiche, onNav, onOpenPaz }) {
  const oggi = new Date().toISOString().slice(0, 10);
  const [agendaOggi, setAgendaOggi] = useState([]);

  useEffect(() => {
    apiFetch(`/api/appuntamenti?data=${oggi}`)
      .then(r => r.ok ? r.json() : [])
      .then(d => setAgendaOggi(Array.isArray(d) ? d : []));
  }, [oggi]);

  const fatturato  = preventivi.filter(p=>p.stato==="accettato").reduce((s,p)=>s+Number(p.totale),0);
  const inAttesa   = preventivi.filter(p=>p.stato==="in_attesa").reduce((s,p)=>s+Number(p.totale),0);
  const totVendite = vendite.reduce((s,v)=>s+v.importo,0);
  const urgenti    = recallList.filter(p=>recallUrgency(p)?.level==="alta").length;

  const statoRail = {
    confermato: "var(--st-concluso)", in_attesa: "var(--st-da-eseguire)",
    incerto: "var(--st-in-corso)", cancellato: "var(--st-sospeso)",
    no_show: "var(--st-sospeso)", completato: "var(--gray-200)",
    arrivato: "var(--azzurro)", controllo: "var(--azzurro-soft)",
  };

  const mesiLabel = ["Gen","Feb","Mar","Apr","Mag","Giu","Lug","Ago","Set","Ott","Nov","Dic"];
  const meseCorrente = new Date().getMonth();
  const ultimi6 = Array.from({length:6},(_,i)=>{
    const idx = (meseCorrente - 5 + i + 12) % 12;
    return mesiLabel[idx];
  });
  const barHeights = [52,65,48,73,66,88];

  const dataLabel = new Date().toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long",year:"numeric"});

  return (
    <div className="page">
      {/* ALERT BANNER */}
      {prevScaduti.length > 0 && (
        <div className="alert-banner" style={{ cursor:"pointer" }} onClick={()=>onNav("preventivi")}>
          ⚠️ <strong>{prevScaduti.length} preventivi</strong> in attesa da oltre 7 giorni — follow-up necessario
        </div>
      )}
      {urgenti > 0 && (
        <div className="alert-banner red" style={{ cursor:"pointer" }} onClick={()=>onNav("recall")}>
          ● <strong>{urgenti} pazienti</strong> non tornano da oltre 12 mesi — recall urgente
        </div>
      )}

      {/* STATS */}
      <div className="stats-grid">
        <div className="stat">
          <div className="stat-label">Fatturato accettato</div>
          <div className="stat-val">€{fatturato.toLocaleString("it")}</div>
          <div className="stat-sub">{preventivi.filter(p=>p.stato==="accettato").length} preventivi</div>
          <div className="stat-trend up">▲ +12% vs mese scorso</div>
        </div>
        <div className="stat">
          <div className="stat-label">Appuntamenti oggi</div>
          <div className="stat-val">{agendaOggi.length} <small>prenotati</small></div>
          <div className="stat-sub">{agendaOggi.filter(a=>a.stato==="confermato").length} confermati</div>
        </div>
        <div className="stat">
          <div className="stat-label">Pazienti attivi</div>
          <div className="stat-val">{pazienti.length}</div>
          <div className="stat-sub">con abbonamento: {pazienti.filter(p=>p.pacchetti_attivi?.length>0).length}</div>
          <div className="stat-trend up">▲ +{Math.max(0,pazienti.filter(p=>daysAgo(p.created_at)<30).length)} questo mese</div>
        </div>
        <div className="stat">
          <div className="stat-label">Recall urgenti</div>
          <div className="stat-val">{urgenti}</div>
          <div className="stat-sub">preventivi aperti: {preventivi.filter(p=>p.stato==="in_attesa").length}</div>
          {inAttesa > 0 && <div className="stat-trend down">€{inAttesa.toLocaleString("it")} in attesa</div>}
        </div>
      </div>

      {/* CHART + AGENDA */}
      <div className="grid-main">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Incassi · ultimi 6 mesi</span>
            <div style={{flex:1}}/>
            <span className="badge b-concluso">+18% semestre</span>
          </div>
          <div className="card-body">
            <div className="chart">
              {ultimi6.map((m,i)=>(
                <div key={m} className="bar-col">
                  <div className={`bar-rect${i===5?" hi":""}`} style={{height:`${barHeights[i]}%`}}/>
                  <div className="bar-m">{m}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Agenda di oggi</span>
            <div style={{flex:1}}/>
            <button className="btn btn-ghost btn-sm" onClick={()=>onNav("agenda")}>Tutta →</button>
          </div>
          <div className="card-body" style={{paddingTop:8,paddingBottom:8}}>
            {agendaOggi.length===0 ? (
              <div className="empty" style={{padding:"20px 0"}}>Nessun appuntamento oggi</div>
            ) : agendaOggi.slice(0,6).map(a=>(
              <div key={a.id} className="dash-agenda-item">
                <div className="dash-agenda-rail" style={{background:statoRail[a.stato]||"var(--gray-200)"}}/>
                <div className="dash-agenda-time">{String(a.start_time).slice(0,5)}</div>
                <div style={{flex:1,minWidth:0}}>
                  <div className="dash-agenda-who">{a.paziente_nome}</div>
                  <div className="dash-agenda-what">{a.tipo}{a.riunito?` · ${a.riunito}`:""}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="g2" style={{marginTop:18}}>
        {/* RECALL WIDGET */}
        <div className="card">
          <div className="card-header">
            <div className="flex fac gap2"><span className="card-title">Recall urgenti</span><span className="lvl-badge lvl-1">L1</span></div>
            <button className="btn btn-sm btn-secondary" onClick={()=>onNav("recall")}>Vedi tutti</button>
          </div>
          <div className="card-body" style={{padding:"14px 16px"}}>
            {recallList.slice(0,4).map(p => {
              const u = recallUrgency(p);
              return (
                <div key={p.id} className="recall-item" onClick={()=>onOpenPaz(p)}>
                  <div className="recall-urgency" style={{background:u.color}} />
                  <div style={{flex:1}}>
                    <div className="text-sm font-bold">{p.cognome} {p.nome}</div>
                    <div className="text-xs-muted">Ultima visita: {u.label}</div>
                  </div>
                  <div className={`score ${scoreBadge(p.score)}`}>{p.score}</div>
                  <span className={`badge ${u.level==="alta"?"bg-red":u.level==="media"?"bg-orange":"bg-green"}`}>{u.level}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ABBONAMENTI + PREVENTIVI */}
        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          <div className="card">
            <div className="card-header">
              <div className="flex fac gap2"><span className="card-title">Abbonamenti</span><span className="lvl-badge lvl-1">L1</span></div>
            </div>
            <div className="card-body" style={{padding:0}}>
              <table>
                <tbody>
                  {pazienti.filter(p=>p.pacchetti_attivi?.length>0).slice(0,4).map(p=>(
                    <tr key={p.id} className="clickable" onClick={()=>onOpenPaz(p)}>
                      <td><strong>{p.cognome} {p.nome}</strong></td>
                      <td><span className="badge bg-green">Attivo</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="card">
            <div className="card-header">
              <div className="flex fac gap2"><span className="card-title">Preventivi urgenti</span><span className="lvl-badge lvl-1">L1</span></div>
              <button className="btn btn-sm btn-secondary" onClick={()=>onNav("preventivi")}>Tutti</button>
            </div>
            <div className="card-body" style={{padding:0}}>
              <table>
                <tbody>
                  {prevScaduti.map(pr=>(
                      <tr key={pr.id}>
                        <td><strong>{pr.paziente_nome}</strong></td>
                        <td><span className="badge bg-red">{daysAgo(pr.created_at)}gg</span></td>
                        <td><strong>{totPreventivoTxt(pr)}</strong></td>
                      </tr>
                    ))}
                  {prevScaduti.length===0 && <tr><td colSpan={3} className="empty">Nessun preventivo scaduto</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* REPORT SETTIMANALE */}
      <div className="card" style={{marginTop:18}}>
        <div className="card-header">
          <div className="flex fac gap2"><span className="card-title">Report settimanale automatico</span><span className="lvl-badge lvl-2">L2</span></div>
          <span className="text-xs-muted">Settimana 11–17 maggio 2026</span>
        </div>
        <div className="card-body">
          <div className="g3">
            {[["Acceptance rate","68%","bg-green","Preventivi accettati/totali"],["Show rate","82%","bg-blue","Presenti/appuntamenti"],["Rebooking","74%","bg-teal","Con prossima visita fissata"],].map(([l,v,c,s])=>(
              <div key={l} style={{textAlign:"center",padding:"12px 0"}}>
                <div style={{fontFamily:"var(--font-display)",fontSize:32,marginBottom:4}}>{v}</div>
                <div style={{fontSize:12,fontWeight:600,marginBottom:3}}><span className={`badge ${c}`}>{l}</span></div>
                <div className="text-xs-muted">{s}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── PAZIENTI PAGE ────────────────────────────────────────────────────────────
function PazientiPage({ onOpen }) {
  const [pazienti, setPazienti] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({nome:"",cognome:"",data_nascita:"",telefono:"",email:"",cf:"",note:""});
  const [saving, setSaving] = useState(false);
  const [errAdd, setErrAdd] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importProg, setImportProg] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [importHeaders, setImportHeaders] = useState([]);
  const importRef = useRef(null);
  const genyaRef = useRef(null);
  const [genyaLoading, setGenyaLoading] = useState(false);
  const [genyaRes, setGenyaRes] = useState(null);

  const carica = async (search = "") => {
    setLoading(true);
    const qs = search ? `?search=${encodeURIComponent(search)}` : "";
    const mio = window._pazListReq = (window._pazListReq||0) + 1;
    const r = await apiFetch(`/api/pazienti${qs}`);
    const data = await r.json();
    if (mio !== window._pazListReq) return;
    setPazienti(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => { carica(); }, []);

  const handleSearch = (val) => {
    setQ(val);
    clearTimeout(window._pazTimer);
    window._pazTimer = setTimeout(() => carica(val), 350);
  };

  const salva = async () => {
    if (!form.nome || !form.cognome) { setErrAdd("Nome e cognome obbligatori"); return; }
    if (!telValido(form.telefono)) { setErrAdd("Numero di telefono obbligatorio (almeno 9 cifre)"); return; }
    setSaving(true); setErrAdd("");
    const r = await apiFetch("/api/pazienti", { method:"POST", body:JSON.stringify(form) });
    const data = await r.json();
    if (!r.ok) { setErrAdd(data.error || "Errore"); setSaving(false); return; }
    setSaving(false); setShowModal(false);
    setForm({nome:"",cognome:"",data_nascita:"",telefono:"",email:"",cf:"",note:""});
    carica(q);
  };

  const eliminaPaziente = async (p, e) => {
    e.stopPropagation();
    if (!window.confirm(`Eliminare ${p.cognome} ${p.nome}?\n\nVerranno eliminati anche tutti gli appuntamenti, prescrizioni, piani di cura e preventivi associati.\nAzione irreversibile.`)) return;
    const r = await apiFetch(`/api/pazienti/${p.id}`, { method: 'DELETE' });
    if (r.ok) carica(q);
  };

  const recallMesi = (p) => {
    if (!p.ultima_visita) return null;
    const m = Math.floor((Date.now() - new Date(p.ultima_visita)) / (1000*60*60*24*30));
    if (m >= 12) return { level:"alta",  cls:"bg-red",    label:`${m} mesi` };
    if (m >= 9)  return { level:"media", cls:"bg-orange", label:`${m} mesi` };
    if (m >= 6)  return { level:"bassa", cls:"bg-green",  label:`${m} mesi` };
    return null;
  };

  const handleImportFile = async (e) => {
    const file = e.target.files[0]; if (!file) return; e.target.value='';
    try {
      const rows = await parseXlsxFile(file);
      const mapped = rows.map(mapPazienteRow).filter(r=>r.nome&&r.cognome);
      setImportRows(mapped); setImportResult(null); setShowImport(true);
    } catch { alert("Errore nel leggere il file Excel"); }
  };

  const handleGenyaFile = async (e) => {
    const file = e.target.files[0]; if (!file) return; e.target.value='';
    setGenyaLoading(true); setGenyaRes(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const token = localStorage.getItem('token');
      const r = await fetch('/api/pazienti/import', { method:'POST', headers:{'Authorization':'Bearer '+token}, body:fd });
      const d = await r.json();
      if (!r.ok) { alert(d.error||'Errore import'); setGenyaLoading(false); return; }
      setGenyaRes(d); carica(q);
    } catch { alert('Errore di rete'); }
    setGenyaLoading(false);
  };

  const eseguiImportPaz = async () => {
    let ok=0, dup=0, err=0; const senzaTel=[];
    setImportProg(0);
    for (let i=0; i<importRows.length; i++) {
      const row = importRows[i];
      if (!telValido(row.telefono)) { senzaTel.push(`${row.cognome||''} ${row.nome||''}`.trim()); setImportProg(i+1); continue; }
      const r = await apiFetch("/api/pazienti",{method:"POST",body:JSON.stringify(row)});
      if (r.ok) ok++; else if (r.status===409) dup++; else err++;
      setImportProg(i+1);
    }
    setImportResult({ok,dup,err,senzaTel}); setImportProg(null); carica(q);
  };

  return (
    <>
      <div className="page">
        <div className="card">
          <div className="card-header">
            <div style={{position:"relative",width:260}}>
              <span style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:"var(--text3)"}}><I n="search" s={14} /></span>
              <input className="form-input" style={{paddingLeft:32}} placeholder="Cerca paziente…" value={q} onChange={e=>handleSearch(e.target.value)} />
            </div>
            <div className="flex fac gap2">
              <span className="text-xs-muted">{pazienti.length} pazienti</span>
              <input type="file" ref={importRef} accept=".xlsx,.xls,.ods" onChange={handleImportFile} style={{display:"none"}}/>
              <input type="file" ref={genyaRef} accept=".csv" onChange={handleGenyaFile} style={{display:"none"}}/>
              <button className="btn btn-secondary" onClick={()=>importRef.current?.click()}><I n="file" s={13}/> Importa XLSX</button>
              <button className="btn btn-secondary" onClick={()=>{ setGenyaRes(null); genyaRef.current?.click(); }} disabled={genyaLoading}>
                {genyaLoading ? 'Importazione…' : <><I n="file" s={13}/> Importa da Genya</>}
              </button>
              <button className="btn btn-primary" onClick={()=>setShowModal(true)}><I n="plus" s={13} /> Nuovo</button>
            </div>
          </div>
          {genyaRes && (
            <div style={{padding:"8px 16px",background:"#DCFCE7",borderBottom:"1px solid #BBF7D0",fontSize:13,color:"#15803D",display:"flex",alignItems:"center",gap:12}}>
              <span>✓ Import Genya completato — {genyaRes.importati} nuovi · {genyaRes.aggiornati} aggiornati · {genyaRes.saltati} saltati</span>
              {genyaRes.errori?.length > 0 && <span style={{color:"#b91c1c"}}>⚠ {genyaRes.errori.length} errori</span>}
              {genyaRes.senza_telefono > 0 && <span style={{color:"#b91c1c"}} title={(genyaRes.senza_telefono_nomi||[]).join(', ')}>📵 {genyaRes.senza_telefono} nuovi scartati perché senza telefono</span>}
              <button className="btn btn-ghost btn-sm btn-icon" style={{marginLeft:"auto"}} onClick={()=>setGenyaRes(null)}><I n="x" s={12}/></button>
            </div>
          )}
          <div className="table-wrap">
            {loading ? (
              <div className="empty">Caricamento…</div>
            ) : pazienti.length === 0 ? (
              <div className="empty">Nessun paziente trovato.</div>
            ) : (
              <table>
                <thead><tr><th>Paziente</th><th>Telefono</th><th>Ultima visita</th><th>Score</th><th>Recall</th><th></th></tr></thead>
                <tbody>
                  {pazienti.map(p => {
                    const u = recallMesi(p);
                    return (
                      <tr key={p.id} className="clickable" onClick={()=>onOpen(p)}>
                        <td data-label="Paziente"><div className="font-bold">{p.cognome} {p.nome}</div><div className="text-xs-muted">{p.data_nascita ? new Date(p.data_nascita).toLocaleDateString("it-IT") : "—"}</div></td>
                        <td className="text-sm" data-label="Telefono">{p.telefono||"—"}</td>
                        <td className="text-sm" data-label="Ultima visita">{p.ultima_visita ? new Date(p.ultima_visita).toLocaleDateString("it-IT") : "—"}</td>
                        <td data-label="Score"><div className={`score ${scoreBadge(p.score||0)}`}>{p.score||0}</div></td>
                        <td data-label="Recall">{u ? <span className={`badge ${u.cls}`}>{u.level} · {u.label}</span> : <span className="text-xs-muted">—</span>}</td>
                        <td onClick={e=>e.stopPropagation()} style={{display:'flex',gap:6,justifyContent:'flex-end',alignItems:'center'}}>
                          <button className="btn btn-sm btn-secondary" onClick={()=>onOpen(p)}>Apri</button>
                          <button className="btn btn-sm btn-ghost btn-icon" style={{color:'#DC2626'}} onClick={e=>eliminaPaziente(p,e)} title="Elimina paziente"><I n="trash" s={13}/></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {showImport && (
        <div className="overlay"><div className="modal">
          <div className="modal-header">
            <div className="modal-title">Importa pazienti XLSX</div>
            <button className="btn btn-ghost btn-icon" onClick={()=>{setShowImport(false);setImportResult(null);}}><I n="x"/></button>
          </div>
          <div className="modal-body">
            {importResult ? (
              <div>
                <div style={{background:"#DCFCE7",border:"1px solid #BBF7D0",borderRadius:8,padding:"10px 14px",color:"#15803D",fontSize:13,marginBottom:12}}>
                  ✓ Importazione completata
                </div>
                <div style={{fontSize:13,lineHeight:2.2}}>
                  <div>✅ Importati: <strong>{importResult.ok}</strong></div>
                  {importResult.dup>0 && <div>⚠️ Saltati: <strong>{importResult.dup}</strong></div>}
                  {importResult.err>0 && <div>❌ Errori: <strong>{importResult.err}</strong></div>}
                  {importResult.senzaTel?.length>0 && <div style={{color:'#b91c1c'}}>📵 Scartati perché senza telefono: <strong>{importResult.senzaTel.length}</strong>
                    <div style={{fontSize:11,maxHeight:90,overflowY:'auto',marginTop:3}}>{importResult.senzaTel.join(' · ')}</div></div>}
                </div>
              </div>
            ) : (
              <>
                <div style={{fontSize:13,marginBottom:16}}>
                  Trovati <strong>{importRows.length}</strong> pazienti validi (con nome e cognome).
                  {importRows.length>0 && (
                    <div style={{marginTop:10,fontSize:12,background:"var(--surface2)",borderRadius:6,padding:"8px 12px",lineHeight:1.8}}>
                      <strong>Prima riga:</strong> {importRows[0].cognome} {importRows[0].nome}
                      {importRows[0].telefono && ` · ${importRows[0].telefono}`}
                      {importRows[0].data_nascita && ` · ${importRows[0].data_nascita}`}
                    </div>
                  )}
                  <div style={{marginTop:10,fontSize:11.5,color:"var(--text3)"}}>
                    Colonne attese: <em>nome, cognome, data_nascita, telefono, email, cf, note</em>
                  </div>
                </div>
                {importProg!==null && (
                  <div style={{marginBottom:12}}>
                    <div style={{fontSize:12,color:"var(--text2)",marginBottom:5}}>Importazione… {importProg}/{importRows.length}</div>
                    <div style={{background:"var(--surface2)",borderRadius:4,height:6,overflow:"hidden"}}>
                      <div style={{height:"100%",background:"var(--accent)",width:`${(importProg/importRows.length)*100}%`,transition:"width .1s"}}/>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={()=>{setShowImport(false);setImportResult(null);}}>
              {importResult?"Chiudi":"Annulla"}
            </button>
            {!importResult && (
              <button className="btn btn-primary" onClick={eseguiImportPaz} disabled={importProg!==null||importRows.length===0}>
                <I n="check" s={13}/> Importa {importRows.length} pazienti
              </button>
            )}
          </div>
        </div></div>
      )}

      {showModal && (
        <div className="overlay">
          <div className="modal">
            <div className="modal-header"><div className="modal-title">Nuovo Paziente</div><button className="btn btn-ghost btn-icon" onClick={()=>{setShowModal(false);setErrAdd("");}}><I n="x" /></button></div>
            <div className="modal-body">
              <div className="form-row mb3">
                <div className="form-group"><label className="form-label">Nome *</label><input className="form-input" value={form.nome} onChange={e=>setForm({...form,nome:e.target.value})} autoFocus /></div>
                <div className="form-group"><label className="form-label">Cognome *</label><input className="form-input" value={form.cognome} onChange={e=>setForm({...form,cognome:e.target.value})} /></div>
              </div>
              <div className="form-row mb3">
                <div className="form-group"><label className="form-label">Telefono *</label><input className="form-input" type="tel" value={form.telefono} onChange={e=>setForm({...form,telefono:e.target.value})} placeholder="es. 348 123 4567" /></div>
                <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} /></div>
              </div>
              <div className="form-row mb3">
                <div className="form-group"><label className="form-label">Data nascita</label><input type="date" className="form-input" value={form.data_nascita} onChange={e=>setForm({...form,data_nascita:e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Codice Fiscale</label><input className="form-input" value={form.cf} onChange={e=>setForm({...form,cf:e.target.value})} /></div>
              </div>
              <div className="form-group"><label className="form-label">Note cliniche</label><textarea className="form-textarea" value={form.note} onChange={e=>setForm({...form,note:e.target.value})} placeholder="Allergie, patologie rilevanti…" /></div>
              {errAdd && <div className="alert-banner red" style={{marginTop:10}}>{errAdd}</div>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={()=>{setShowModal(false);setErrAdd("");}}>Annulla</button>
              <button className="btn btn-primary" onClick={salva} disabled={saving||!form.nome||!form.cognome}><I n="check" s={13} /> {saving?"Salvataggio…":"Salva"}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ─── SCHEDA PAZIENTE ──────────────────────────────────────────────────────────
// ─── ODONTOGRAMMA VIEW ────────────────────────────────────────────────────────
function OdontogrammaView({ dentiData = {}, lavoriData = [], onDenteClick, readOnly = false, selezionati = [] }) {
  const [modalita, setModalita] = useState('adulto');
  const [hovered,  setHovered]  = useState(null);

  const ADULTO_SUP = [18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28];
  const ADULTO_INF = [48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38];
  const DECID_SUP  = [55,54,53,52,51,61,62,63,64,65];
  const DECID_INF  = [85,84,83,82,81,71,72,73,74,75];

  const archSup  = modalita === 'bambino' ? DECID_SUP : ADULTO_SUP;
  const archInf  = modalita === 'bambino' ? DECID_INF : ADULTO_INF;
  const perSide  = archSup.length / 2;   // 8 adulto, 5 bambino
  const SLOT     = modalita === 'bambino' ? 54 : 40;
  const GAP      = 12;
  const MX       = 18;
  const SVG_W    = MX * 2 + perSide * 2 * SLOT + GAP;
  const SVG_H    = 224;
  const GUM_SUP  = 104;
  const GUM_INF  = 120;

  const slotX = (idx) =>
    idx < perSide
      ? MX + idx * SLOT
      : MX + perSide * SLOT + GAP + (idx - perSide) * SLOT;

  // Dimensioni bounding-box per tipo di dente
  const getShape = (n) => {
    const pos = n % 10;
    const d   = n > 50;
    if (d) return pos <= 2 ? {w:14,h:22} : pos === 3 ? {w:16,h:26} : {w:22,h:22};
    if (pos === 0 || pos >= 6) return {w:33,h:43};
    if (pos >= 4)              return {w:26,h:41};
    if (pos === 3)             return {w:21,h:51};
    return pos === 1 ? {w:24,h:44} : {w:15,h:41};
  };

  // Path corona — solo segmenti dritti (M + L), mai bezier.
  // Convenzione: f=0 → cervicale, f=1 → incisale/occlusale.
  // isUp=true: cervicale in basso (ty+h), incisale in alto (ty).
  // isUp=false: cervicale in alto (ty), incisale in basso (ty+h).
  const crownPath = (n, tx, ty, w, h, isUp) => {
    const pos = n % 10;
    const d   = n > 50;

    const X  = (f) => (tx + f * w).toFixed(1);
    const Y  = (f) => (isUp ? ty + h - f * h : ty + f * h).toFixed(1);
    const pt = (xf, yf) => `${X(xf)},${Y(yf)}`;
    const poly = (pts) => `M${pts.map(([xf,yf]) => pt(xf,yf)).join('L')}Z`;

    if (d) {
      if (pos <= 2) // deciduo incisivo: trapezio
        return poly([[.2,1],[.8,1],[.9,.45],[.78,0],[.22,0],[.1,.45]]);
      if (pos === 3) // deciduo canino: punte
        return poly([[.5,1],[.88,.45],[.8,0],[.2,0],[.12,.45]]);
      // deciduo molare: due cuspidi
      return poly([[.17,1],[.5,.72],[.83,1],[.94,.45],[.87,0],[.13,0],[.06,.45]]);
    }

    if (pos === 1 || pos === 2) // incisivo permanente: trapezio
      return poly([[.13,1],[.87,1],[.92,.45],[.77,0],[.23,0],[.08,.45]]);

    if (pos === 3) // canino: punta
      return poly([[.5,1],[.9,.45],[.82,0],[.18,0],[.1,.45]]);

    if (pos >= 4 && pos <= 5) // premolare: due cuspidi con solco
      return poly([[.18,1],[.5,.73],[.82,1],[.95,.45],[.88,0],[.12,0],[.05,.45]]);

    if (pos === 6) // primo molare: tre cuspidi
      return poly([[.1,1],[.32,.74],[.5,.58],[.68,.74],[.9,1],[.96,.45],[.9,0],[.1,0],[.04,.45]]);

    // secondo/terzo molare: due cuspidi larghe
    return poly([[.15,1],[.5,.72],[.85,1],[.95,.45],[.89,0],[.11,0],[.05,.45]]);
  };

  // Solchi interni: linee semplici (L only)
  const grooveDetail = (n, tx, ty, w, h, isUp, stroke) => {
    const pos = n % 10;
    if (n > 50 || pos <= 3) return null;
    const X = (f) => (tx + f * w).toFixed(1);
    const Y = (f) => (isUp ? ty + h - f * h : ty + f * h).toFixed(1);
    if (pos >= 4 && pos <= 5)
      return <line x1={X(.5)} y1={Y(.73)} x2={X(.5)} y2={Y(.45)}
        stroke={stroke} strokeWidth={1} opacity={0.35} strokeLinecap="round"/>;
    // molare: solco a Y
    return <g opacity={0.3}>
      <line x1={X(.5)} y1={Y(.58)} x2={X(.51)} y2={Y(.3)} stroke={stroke} strokeWidth={1.1} strokeLinecap="round"/>
      <line x1={X(.28)} y1={Y(.74)} x2={X(.51)} y2={Y(.58)} stroke={stroke} strokeWidth={0.9} strokeLinecap="round"/>
      <line x1={X(.72)} y1={Y(.74)} x2={X(.51)} y2={Y(.58)} stroke={stroke} strokeWidth={0.9} strokeLinecap="round"/>
    </g>;
  };

  const STATO_CLR = {
    da_eseguire: {fill:'#FEF3C7', stroke:'#F59E0B'},
    in_corso:    {fill:'#DBEAFE', stroke:'#3B82F6'},
    concluso:    {fill:'#D1FAE5', stroke:'#34D399'},
    sospeso:     {fill:'#F3F4F6', stroke:'#9CA3AF'},
  };
  const TIPO_CLR = {
    estratto:       {fill:'#FFF1F2', stroke:'#FB7185', sp:'X'},
    impianto:       {fill:'#EEF2FF', stroke:'#818CF8', sp:'impl'},
    corona:         {fill:'#FFFBEB', stroke:'#FBBF24', sp:'crown'},
    ponte_pilastro: {fill:'#F0FDF4', stroke:'#4ADE80', sp:'pil'},
    ponte_pontico:  {fill:'#F0FDF4', stroke:'#86EFAC', sp:'pon'},
    deciduo:        {fill:'#FDF4FF', stroke:'#E879F9', sp:null},
  };
  const SANO = {fill:'#FFFFFF', stroke:'#CBD5E1', sp:null};

  const getColor = (n) => {
    const tipo = dentiData[String(n)];
    if (tipo && tipo !== 'presente') return {...(TIPO_CLR[tipo] || SANO)};
    const ll = lavoriData.filter(l => (l.denti || []).includes(String(n)));
    if (!ll.length) return {...SANO};
    for (const s of ['in_corso','da_eseguire','sospeso','concluso'])
      if (ll.some(l => l.stato === s)) return {...STATO_CLR[s], sp:null};
    return {...SANO};
  };

  const renderTooth = (n, idx, isUpper) => {
    const sx            = slotX(idx);
    const {w, h}        = getShape(n);
    const {fill, stroke, sp} = getColor(n);
    const cx            = sx + SLOT / 2;
    const tx            = cx - w / 2;
    const ty            = isUpper ? GUM_SUP - h : GUM_INF;
    const isHov         = hovered === n && !readOnly;
    const isSel         = selezionati.includes(String(n));
    const sw            = (isHov || isSel) ? 2.5 : 1.5;
    const d             = crownPath(n, tx, ty, w, h, isUpper);

    return (
      <g key={n} style={{cursor: readOnly ? 'default' : 'pointer'}}
        onClick={() => !readOnly && onDenteClick && onDenteClick(n)}
        onMouseEnter={() => !readOnly && setHovered(n)}
        onMouseLeave={() => setHovered(null)}>

        {/* Selezione attiva (blu pieno) */}
        {isSel && <path d={d} fill="#DBEAFE" stroke="#3B82F6" strokeWidth={3} strokeLinejoin="round"/>}

        {/* Hover ring */}
        {isHov && !isSel && (
          <path d={d} fill="none" stroke="#38BDF8"
            strokeWidth={4} opacity={0.35}/>
        )}

        {/* Corona anatomica — pontico tratteggiato */}
        <path d={d} fill={isSel ? '#DBEAFE' : fill} stroke={isSel ? '#3B82F6' : stroke} strokeWidth={sw}
          strokeLinejoin="round"
          strokeDasharray={sp === 'pon' ? '3.5,2' : undefined}/>

        {/* Solchi anatomici interni */}
        {sp !== 'X' && grooveDetail(n, tx, ty, w, h, isUpper, stroke)}

        {/* Estratto: ✕ */}
        {sp === 'X' && <>
          <line x1={tx+5} y1={ty+5} x2={tx+w-5} y2={ty+h-5}
            stroke="#FB7185" strokeWidth={2.5} strokeLinecap="round"/>
          <line x1={tx+w-5} y1={ty+5} x2={tx+5} y2={ty+h-5}
            stroke="#FB7185" strokeWidth={2.5} strokeLinecap="round"/>
        </>}

        {/* Impianto: disco + croce */}
        {sp === 'impl' && <>
          <circle cx={cx} cy={ty+h/2} r={8} fill="#818CF8" opacity={0.18}/>
          <line x1={cx} y1={ty+h/2-6} x2={cx} y2={ty+h/2+6}
            stroke="#818CF8" strokeWidth={1.8} strokeLinecap="round"/>
          <line x1={cx-6} y1={ty+h/2} x2={cx+6} y2={ty+h/2}
            stroke="#818CF8" strokeWidth={1.8} strokeLinecap="round"/>
        </>}

        {/* Corona protesica ♛ */}
        {sp === 'crown' && (
          <text x={cx} y={ty+h/2+5} textAnchor="middle" fontSize={13}
            fill="#FBBF24" fontFamily="serif">♛</text>
        )}

        {/* Ponte: trave al margine gengivale (y fissa = sempre allineata) */}
        {(sp === 'pil' || sp === 'pon') && (() => {
          const isPon = sp === 'pon';
          const barH  = 6;
          // y costante per tutta l'arcata → barra perfettamente orizzontale
          const barY  = isUpper ? GUM_SUP : GUM_INF - barH;
          // Post verticale del pilastro (si prolunga oltre la trave, lato gengiva)
          const postY1 = isUpper ? barY + barH : barY;
          const postY2 = isUpper ? barY + barH + 6 : barY - 6;
          return <>
            <rect x={sx} y={barY} width={SLOT} height={barH}
              fill="#22C55E" opacity={isPon ? 0.28 : 0.58} rx={0}/>
            {!isPon && (
              <line x1={cx} y1={postY1} x2={cx} y2={postY2}
                stroke="#16A34A" strokeWidth={2.5} strokeLinecap="round" opacity={0.72}/>
            )}
          </>;
        })()}

        {/* Numero FDI */}
        <text x={cx} y={isUpper ? 12 : SVG_H - 6}
          textAnchor="middle" fontSize={isHov ? 9.5 : 8.5}
          fontFamily="'Inter',system-ui,sans-serif"
          fill={isHov ? '#0F172A' : '#94A3B8'}
          fontWeight={isHov ? '700' : '500'}>
          {n}
        </text>
      </g>
    );
  };

  const LEGEND = [
    ['da_eseguire','#FEF3C7','#F59E0B','Da eseguire'],
    ['in_corso',   '#DBEAFE','#3B82F6','In corso'],
    ['concluso',   '#D1FAE5','#34D399','Concluso'],
    ['sospeso',    '#F3F4F6','#9CA3AF','Sospeso'],
    ['estratto',   '#FFF1F2','#FB7185','Estratto'],
    ['impianto',   '#EEF2FF','#818CF8','Impianto'],
    ['corona',     '#FFFBEB','#FBBF24','Corona'],
  ];

  return (
    <div>
      {/* Barra controlli + legenda */}
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:12,flexWrap:'wrap'}}>
        {!readOnly && ['adulto','bambino'].map(m => (
          <button key={m} onClick={() => setModalita(m)}
            style={{padding:'3px 13px',borderRadius:20,fontSize:11.5,fontWeight:600,cursor:'pointer',
              border:'1.5px solid',
              borderColor: modalita===m ? 'var(--accent)' : 'var(--border)',
              background:  modalita===m ? 'var(--accent-l)' : 'transparent',
              color:       modalita===m ? 'var(--accent)' : 'var(--text3)'}}>
            {m === 'adulto' ? 'Adulto' : 'Decidui'}
          </button>
        ))}
        <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'flex-end',gap:9,flexWrap:'wrap'}}>
          {LEGEND.map(([k,fill,stroke,label]) => (
            <div key={k} style={{display:'flex',alignItems:'center',gap:3,fontSize:10,color:'var(--text3)'}}>
              <div style={{width:9,height:9,borderRadius:2,flexShrink:0,
                background:fill,border:`1.5px solid ${stroke}`}}/>
              {label}
            </div>
          ))}
        </div>
      </div>

      {/* SVG arcate */}
      <div style={{width:'100%',background:'#F8FAFC',borderRadius:10,
        padding:'4px 0',border:'1px solid var(--border)'}}>
        <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} width="100%" height="auto"
          data-print="odontogramma"
          style={{display:'block',margin:'0 auto',maxWidth:'100%'}}>

          {/* Sfondo */}
          <rect x={0} y={0} width={SVG_W} height={SVG_H} fill="#F8FAFC"/>

          {/* Banda gengivale */}
          <rect x={MX} y={GUM_SUP} width={SVG_W-MX*2} height={GUM_INF-GUM_SUP}
            fill="#FDE8EF" rx={2} opacity={0.55}/>

          {/* Linee gengivali */}
          <line x1={MX} y1={GUM_SUP} x2={SVG_W-MX} y2={GUM_SUP}
            stroke="#F9A8D4" strokeWidth={1.2} opacity={0.8}/>
          <line x1={MX} y1={GUM_INF} x2={SVG_W-MX} y2={GUM_INF}
            stroke="#F9A8D4" strokeWidth={1.2} opacity={0.8}/>

          {/* Linea mediana */}
          <line x1={MX+perSide*SLOT+GAP/2} y1={14}
                x2={MX+perSide*SLOT+GAP/2} y2={SVG_H-14}
            stroke="#E2E8F0" strokeWidth={1} strokeDasharray="4,3"/>

          {/* Etichette DX / SX */}
          <text x={MX+perSide*SLOT/2} y={GUM_SUP+(GUM_INF-GUM_SUP)/2+4}
            textAnchor="middle" fontSize={7} fill="#FBCFE8" fontWeight="700"
            fontFamily="system-ui,sans-serif" letterSpacing="1.5">DX</text>
          <text x={MX+perSide*SLOT+GAP+perSide*SLOT/2} y={GUM_SUP+(GUM_INF-GUM_SUP)/2+4}
            textAnchor="middle" fontSize={7} fill="#FBCFE8" fontWeight="700"
            fontFamily="system-ui,sans-serif" letterSpacing="1.5">SX</text>

          {/* Arcata superiore */}
          {archSup.map((n, i) => renderTooth(n, i, true))}
          {/* Arcata inferiore */}
          {archInf.map((n, i) => renderTooth(n, i, false))}
        </svg>
      </div>
    </div>
  );
}

// ─── SCHEDA PAZIENTE ──────────────────────────────────────────────────────────
function SchedaPaz({ pazienteId, onBack, inlineMode=false }) {
  const [paz, setPaz] = useState(null);
  const [piani, setPiani] = useState([]);
  const [preventivi, setPreventivi] = useState([]);
  const [odonto, setOdonto] = useState({ denti: {}, lavori: [] });
  const [listino, setListino] = useState([]);
  const [tab, setTab] = useState("piano");
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [showAddLav, setShowAddLav] = useState(false);
  const [showAddPrev, setShowAddPrev] = useState(false);
  const [lav, setLav] = useState({descrizione:"",prezzo:"",medico_nome:"",prestazione_id:null,quantita:1});
  const [lavListinoSearch, setLavListinoSearch] = useState('');
  const [lavListinoFocus, setLavListinoFocus]   = useState(false);
  const [nuovoPrev, setNuovoPrev] = useState({opzioni:['A'], activeTab:'comune', pianoSel:{}, voci:[]});
  const [prevListinoQ, setPrevListinoQ] = useState('');
  const [prevListinoFocus, setPrevListinoFocus] = useState(false);
  const [prevAltQ, setPrevAltQ] = useState('');
  const [prevAltFocus, setPrevAltFocus] = useState(false);
  const [prevAltForId, setPrevAltForId] = useState(null);
  const [denteSel, setDenteSel] = useState(null);
  const [formLav, setFormLav] = useState(null);
  const [savingLav, setSavingLav] = useState(false);
  const [spOdontAltOpen, setSpOdontAltOpen] = useState(false);
  const [spOdontAltQ, setSpOdontAltQ] = useState('');
  const [spOdontAltFocus, setSpOdontAltFocus] = useState(false);
  const [listinoQ, setListinoQ] = useState(null);
  const [editingPiano, setEditingPiano] = useState(null); // id del piano in modifica
  const [editPianoForm, setEditPianoForm] = useState({descrizione:'',prezzo:''});
  const [editingLavoro, setEditingLavoro] = useState(null); // id lavoro odonto in modifica
  const [editLavoroForm, setEditLavoroForm] = useState({prezzo:'',note:''});
  const [stepsMap, setStepsMap]             = useState({});
  const [expandedPiani, setExpandedPiani]   = useState(new Set());
  const [addingStepFor, setAddingStepFor]   = useState(null);
  const [newStepNome, setNewStepNome]       = useState('');
  const [newStepPrestId, setNewStepPrestId]     = useState(null);
  const [newStepPrestNome, setNewStepPrestNome] = useState('');
  const [stepListinoFocus, setStepListinoFocus] = useState(false);
  const [anamnesi, setAnamnesi] = useState({});
  const [anamnesiFm, setAnamnesiFm] = useState({});
  const [anamnesEdit, setAnamnesEdit] = useState(false);
  const [savingAn, setSavingAn] = useState(false);
  const [impostazioni, setImpostazioni] = useState({});
  const [ricette, setRicette] = useState([]);
  const [showNewRx, setShowNewRx] = useState(false);
  const [formRx, setFormRx] = useState({ medico_nome:'', testo:'', data:'' });
  const [savingRx, setSavingRx] = useState(false);
  const [prescTemplateSP, setPrescTemplateSP] = useState([]);
  const [rxSearchSP, setRxSearchSP] = useState('');
  const [salvaPreferitaSP, setSalvaPreferitaSP] = useState(false);
  const [rxTitoloCustomSP, setRxTitoloCustomSP] = useState('');
  const [showCertSP, setShowCertSP] = useState(false);
  const [certMedicoSP, setCertMedicoSP] = useState('');
  const [certDateSP, setCertDateSP] = useState([new Date().toISOString().slice(0,10)]);
  const [certDataInputSP, setCertDataInputSP] = useState(new Date().toISOString().slice(0,10));
  // Orario per giorno del certificato: { 'AAAA-MM-GG': { on, dalle, alle } }
  const [certOrariSP, setCertOrariSP] = useState({});
  const [appuntamentiPaz, setAppuntamentiPaz] = useState([]);
  const [riunitiListSP, setRiunitiListSP] = useState([]);
  const [showNewAppSP, setShowNewAppSP] = useState(false);
  const [appQ, setAppQ] = useState('');
  const [mostraTutti, setMostraTutti] = useState(false);
  const [formAppSP, setFormAppSP] = useState({riunito:'',data:'',start_time:'09:00',end_time:'10:00',tipo:'produzione',note:'',prestazione_id:null,prestazione_nome:'',prestazione_durata:0});
  const [altrePrestazioniSP, setAltrePrestazioniSP] = useState([]); // prestazioni aggiuntive oltre a quella principale
  const [savingAppSP, setSavingAppSP] = useState(false);
  const [errAppSP, setErrAppSP] = useState('');
  const [listinoSP, setListinoSP] = useState([]);
  const [prestSearchSP, setPrestSearchSP] = useState('');
  const [prestFocusSP, setPrestFocusSP] = useState(false);
  const [mediciSP, setMediciSP] = useState([]);
  const [pianoNote, setPianoNote] = useState([]);
  const [nuovaNota, setNuovaNota] = useState('');
  const [notaData, setNotaData] = useState(new Date().toISOString().slice(0,10));
  const [autorNota, setAutorNota] = useState('');
  const [savingNota, setSavingNota] = useState(false);
  const [prescLabSP, setPrescLabSP] = useState([]);
  const [showNuovaPrescSP, setShowNuovaPrescSP] = useState(false);
  const [selectedPrescIdSP, setSelectedPrescIdSP] = useState(null);
  const [pacchettiPaz, setPacchettiPaz] = useState([]);
  const [pacchettiListino, setPacchettiListino] = useState([]);
  const [showAddPacchetto, setShowAddPacchetto] = useState(false);
  const [formPacchetto, setFormPacchetto] = useState({pacchetto_id:'',importo:'',data_vendita:new Date().toISOString().slice(0,10),data_scadenza:''});
  const [savingPacchetto, setSavingPacchetto] = useState(false);
  const [comunicazioni, setComunicazioni] = useState([]);
  const [showNewComm, setShowNewComm] = useState(false);
  const [formComm, setFormComm] = useState({ mittente:'', destinatario:'', specialita:'', oggetto:'', testo:'', data:'' });
  const [savingComm, setSavingComm] = useState(false);
  const [errComm, setErrComm] = useState('');

  const caricaComunicazioni = () =>
    apiFetch(`/api/comunicazioni?paziente_id=${pazienteId}`).then(r=>r.json()).then(d=>setComunicazioni(Array.isArray(d)?d:[]));

  const caricaPrescLabSP = () =>
    apiFetch(`/api/prescrizioni-odonto?paziente_id=${pazienteId}`)
      .then(r=>r.json()).then(d=>setPrescLabSP(Array.isArray(d)?d:[]));

  const caricaTemplateSP = () =>
    apiFetch('/api/prescrizioni-template').then(r=>r.json()).then(d=>setPrescTemplateSP(Array.isArray(d)?d:[]));

  const caricaAppPaz = () =>
    apiFetch(`/api/appuntamenti?paziente_id=${pazienteId}`)
      .then(r=>r.json()).then(d=>setAppuntamentiPaz(Array.isArray(d)?d:[]));

  const caricaNoteSP = () =>
    apiFetch(`/api/piani/${pazienteId}/note`).then(r=>r.json()).then(d=>setPianoNote(Array.isArray(d)?d:[]));

  const salvaNotaSP = async () => {
    if (!nuovaNota.trim()) return;
    setSavingNota(true);
    const r = await apiFetch(`/api/piani/${pazienteId}/note`, {
      method:'POST', body:JSON.stringify({testo:nuovaNota,data:notaData,autore:autorNota||undefined})
    });
    if (r.ok) {
      const n = await r.json();
      setPianoNote(prev => [n, ...prev]);
      setNuovaNota('');
      setNotaData(new Date().toISOString().slice(0,10));
    }
    setSavingNota(false);
  };

  const eliminaNotaSP = async (id) => {
    await apiFetch(`/api/piani/note/${id}`, {method:'DELETE'});
    setPianoNote(prev => prev.filter(n => n.id !== id));
  };

  useEffect(() => {
    apiFetch('/api/prestazioni/listino').then(r=>r.json()).then(d=>{ if(Array.isArray(d)){ setListino(d); setListinoSP(d); } });
    apiFetch('/api/settings').then(r=>r.json()).then(d=>setImpostazioni(d||{}));
    apiFetch('/api/riuniti').then(r=>r.json()).then(d=>{ if(Array.isArray(d)) setRiunitiListSP(d); });
    apiFetch('/api/operatori').then(r=>r.json()).then(d=>setMediciSP(Array.isArray(d)?d.filter(o=>o.ruolo==='medico'):[]));
    caricaTemplateSP();
  }, []);

  // Dati specifici del paziente: vanno ricaricati ad ogni cambio di scheda,
  // perché il componente resta montato quando si passa da un paziente all'altro.
  useEffect(() => {
    caricaAppPaz();
    caricaNoteSP();
    caricaPrescLabSP();
    caricaComunicazioni();
  }, [pazienteId]);

  const caricaOdonto = async () => {
    const d = await apiFetch(`/api/odontogramma/${pazienteId}`).then(r=>r.json());
    const dm = {};
    (d.denti||[]).forEach(x => { dm[x.numero_dente] = x.tipo; });
    setOdonto({ denti: dm, lavori: d.lavori||[] });
  };

  const caricaPacchettiPaz = () =>
    apiFetch(`/api/pacchetti/paziente/${pazienteId}`).then(r=>r.json()).then(d=>setPacchettiPaz(Array.isArray(d)?d:[]));

  const carica = async () => {
    const [rPaz, rPiani, rPrev, rAn, rRx, rPkList] = await Promise.all([
      apiFetch(`/api/pazienti/${pazienteId}`).then(r=>r.json()),
      apiFetch(`/api/piani/${pazienteId}`).then(r=>r.json()),
      apiFetch(`/api/preventivi?paziente_id=${pazienteId}`).then(r=>r.json()),
      apiFetch(`/api/pazienti/${pazienteId}/anamnesi`).then(r=>r.json()),
      apiFetch(`/api/ricette?paziente_id=${pazienteId}`).then(r=>r.json()),
      apiFetch('/api/pacchetti').then(r=>r.json()),
    ]);
    setPaz(rPaz);
    setForm({
      nome: rPaz.nome||"", cognome: rPaz.cognome||"",
      data_nascita: rPaz.data_nascita?.slice(0,10)||"",
      telefono: rPaz.telefono||"", email: rPaz.email||"",
      cf: rPaz.cf||"", note: rPaz.note||"",
    });
    setPiani(Array.isArray(rPiani) ? rPiani : []);
    setPreventivi(Array.isArray(rPrev) ? rPrev : []);
    setAnamnesi(rAn||{});
    setAnamnesiFm(rAn||{});
    setRicette(Array.isArray(rRx) ? rRx : []);
    setPacchettiListino(Array.isArray(rPkList)?rPkList:[]);
    caricaPacchettiPaz();
    caricaComunicazioni();
  };

  const salvaAnamnesi = async () => {
    setSavingAn(true);
    await apiFetch(`/api/pazienti/${pazienteId}/anamnesi`, { method:'PUT', body:JSON.stringify(anamnesiFm) });
    setSavingAn(false); setAnamnesEdit(false); carica();
  };

  const salvaRicetta = async () => {
    if (!formRx.testo.trim()) return;
    setSavingRx(true);
    await apiFetch('/api/ricette', { method:'POST', body:JSON.stringify({ paziente_id:pazienteId, ...formRx }) });
    if (salvaPreferitaSP && rxTitoloCustomSP.trim()) {
      await apiFetch('/api/prescrizioni-template', { method:'POST', body:JSON.stringify({
        categoria:'personalizzata', titolo:rxTitoloCustomSP.trim(), testo:formRx.testo
      })});
      caricaTemplateSP();
    }
    setSavingRx(false);
    setShowNewRx(false);
    setFormRx({ medico_nome:'', testo:'', data:'' });
    setSalvaPreferitaSP(false); setRxTitoloCustomSP(''); setRxSearchSP('');
    carica();
  };

  const eliminaRicetta = async (id) => {
    await apiFetch(`/api/ricette/${id}`, { method:'DELETE' });
    carica();
  };

  const salvaComunicazione = async () => {
    if (!formComm.testo.trim()) { setErrComm('Inserisci il testo della comunicazione.'); return; }
    setErrComm('');
    setSavingComm(true);
    try {
      const res = await apiFetch('/api/comunicazioni', { method:'POST', body:JSON.stringify({
        paziente_id: pazienteId, ...formComm,
        data: formComm.data || new Date().toISOString().slice(0,10),
      })});
      if (!res.ok) { const e = await res.json().catch(()=>({error:res.status})); setErrComm('Errore server: ' + (e.error||res.status)); setSavingComm(false); return; }
    } catch(e) { setErrComm('Errore di rete: ' + e.message); setSavingComm(false); return; }
    setSavingComm(false);
    setShowNewComm(false);
    setFormComm({ mittente:'', destinatario:'', specialita:'', oggetto:'', testo:'', data:'' });
    setErrComm('');
    caricaComunicazioni();
  };

  const eliminaComunicazione = async (id) => {
    await apiFetch(`/api/comunicazioni/${id}`, { method:'DELETE' });
    caricaComunicazioni();
  };

  const stampaComunicazione = (comm) => {
    const esc = htmlEsc;
    const w = window.open('', '_blank', 'width=750,height=850');
    if (!w) { setErrComm('Popup bloccato dal browser: abilita i popup per questo sito e riprova.'); return; }
    const pazStr = paz ? `${paz.cognome} ${paz.nome}` : '';
    const dataStr = comm.data ? new Date(comm.data).toLocaleDateString('it-IT') : new Date().toLocaleDateString('it-IT');
    const specialitaStr = comm.specialita ? ' &mdash; ' + esc(comm.specialita) : '';
    const oggettoHtml = comm.oggetto ? `<div class="oggetto">Oggetto: ${esc(comm.oggetto)}</div>` : '';
    const testoSafe = esc(comm.testo||'');
    const cfStr = paz?.cf ? ` &nbsp;&middot;&nbsp; C.F. ${esc(paz.cf)}` : '';
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Comunicazione esterna</title>
    <style>
      body{font-family:'Times New Roman',serif;margin:0;padding:40px;font-size:13pt;color:#111;max-width:700px}
      .header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #000;padding-bottom:14px;margin-bottom:24px}
      .clinic-name{font-size:16pt;font-weight:700}
      .clinic-sub{font-size:10pt;color:#555;margin-top:3px}
      .date-block{text-align:right;font-size:11pt;color:#333}
      .dest-block{margin-bottom:20px;font-size:12pt;border:1px solid #ccc;padding:12px 16px;border-radius:4px;background:#f9f9f9}
      .dest-label{font-size:9pt;text-transform:uppercase;color:#777;letter-spacing:.5px;margin-bottom:4px}
      .oggetto{font-weight:700;font-size:13pt;margin-bottom:8px}
      .paziente-ref{font-style:italic;color:#444;margin-bottom:18px;font-size:11pt;background:#f0f0f0;padding:8px 12px;border-radius:4px}
      .testo{white-space:pre-wrap;line-height:1.9;font-size:12pt;min-height:180px;margin-bottom:60px}
      .firma{display:flex;justify-content:flex-end;margin-top:40px}
      .firma-box{text-align:center;min-width:200px}
      .firma-line{border-top:1px solid #000;padding-top:8px;font-size:11pt}
      @media print{body{padding:20px}}
    </style></head><body>
    <div class="header">
      <div>
        <div class="clinic-name">${esc(impostazioni.nome_clinica||'Clinica Dentale Sardent')}</div>
        <div class="clinic-sub">${esc(impostazioni.indirizzo||'')}${impostazioni.citta?' &mdash; '+esc(impostazioni.citta):''}</div>
        ${impostazioni.telefono?`<div class="clinic-sub">Tel. ${esc(impostazioni.telefono)}</div>`:''}
      </div>
      <div class="date-block">${esc(dataStr)}</div>
    </div>
    <div class="dest-block">
      <div class="dest-label">Destinatario</div>
      <div style="font-weight:700">${esc(comm.destinatario||'')}${specialitaStr}</div>
    </div>
    ${oggettoHtml}
    <div class="paziente-ref">Paziente: <strong>${esc(pazStr)}</strong>${cfStr}</div>
    <div class="testo">${testoSafe}</div>
    <div class="firma">
      <div class="firma-box">
        <div style="height:50px"></div>
        <div class="firma-line">${(comm.mittente||'Il Medico').replace(/</g,'&lt;')}</div>
      </div>
    </div>
    </body></html>`);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 400);
  };

  const assegnaPacchetto = async () => {
    if (!formPacchetto.pacchetto_id || !formPacchetto.importo) return;
    setSavingPacchetto(true);
    await apiFetch('/api/pacchetti/vendite', { method:'POST', body:JSON.stringify({
      paziente_id: pazienteId,
      pacchetto_id: parseInt(formPacchetto.pacchetto_id),
      venditore_id: null,
      data_vendita: formPacchetto.data_vendita,
      importo: parseFloat(formPacchetto.importo),
      data_scadenza: formPacchetto.data_scadenza || null,
    })});
    setSavingPacchetto(false);
    setShowAddPacchetto(false);
    setFormPacchetto({pacchetto_id:'',importo:'',data_vendita:new Date().toISOString().slice(0,10),data_scadenza:''});
    caricaPacchettiPaz();
  };

  const rimuoviPacchetto = async (id) => {
    await apiFetch(`/api/pacchetti/vendite/${id}`, { method:'DELETE' });
    caricaPacchettiPaz();
  };

  const togglePrestazioneCompletata = async (pp, descrizione) => {
    const completate = pp.prestazioni_completate || [];
    const nuove = completate.includes(descrizione)
      ? completate.filter(d => d !== descrizione)
      : [...completate, descrizione];
    await apiFetch(`/api/pacchetti/vendite/${pp.id}/prestazioni`, {
      method:'PATCH', body: JSON.stringify({ prestazioni_completate: nuove })
    });
    caricaPacchettiPaz();
  };

  const stampaPacchetto = (pp) => {
    const clinic = impostazioni;
    const nomePaz = `${paz?.cognome||''} ${paz?.nome||''}`.trim();
    const dataN = paz?.data_nascita ? new Date(paz.data_nascita.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT') : '';
    const dataVendita = pp.data_vendita ? new Date(pp.data_vendita.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT') : '';
    const dataScad = pp.data_scadenza ? new Date(pp.data_scadenza.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT') : '—';
    const prestazioni = (pp.prestazioni||[]).filter(Boolean);
    const colore = pp.colore || '#2B5741';
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Pacchetto ${pp.pacchetto_nome}</title>
    <style>
      body{font-family:'Segoe UI',Arial,sans-serif;margin:0;padding:0;color:#1a1a2e;background:#fff}
      .page{max-width:720px;margin:0 auto;padding:40px 48px}
      .header{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:32px;padding-bottom:20px;border-bottom:3px solid ${colore}}
      .clinic-name{font-size:20px;font-weight:700;color:${colore}}
      .clinic-sub{font-size:12px;color:#666;margin-top:3px}
      .badge{display:inline-block;background:${colore};color:#fff;padding:4px 14px;border-radius:20px;font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase}
      .title{font-size:26px;font-weight:800;color:${colore};margin:0 0 4px}
      .subtitle{font-size:13px;color:#888}
      .box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:20px 24px;margin-bottom:20px}
      .box-title{font-size:11px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:.6px;margin-bottom:12px}
      .row{display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid #f0f0f0}
      .row:last-child{border-bottom:none}
      .row-label{font-size:13px;color:#555}
      .row-val{font-size:13px;font-weight:600;color:#1a1a2e}
      .prestazione{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #f0f0f0;font-size:13px}
      .prestazione:last-child{border-bottom:none}
      .check{width:16px;height:16px;border:2px solid ${colore};border-radius:3px;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center}
      .totale{font-size:28px;font-weight:800;color:${colore}}
      .footer{margin-top:40px;padding-top:20px;border-top:1px solid #e2e8f0;font-size:11px;color:#aaa;text-align:center}
      @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
    </style></head><body><div class="page">
      <div class="header">
        <div>
          <div class="clinic-name">${clinic.nome_clinica||'Studio Dentistico'}</div>
          <div class="clinic-sub">${clinic.indirizzo||''} ${clinic.citta||''}</div>
          ${clinic.telefono?`<div class="clinic-sub">Tel: ${clinic.telefono}</div>`:''}
        </div>
        <div style="text-align:right">
          <div class="badge">Pacchetto</div>
          <div style="font-size:11px;color:#888;margin-top:6px">Emesso il ${new Date().toLocaleDateString('it-IT')}</div>
        </div>
      </div>
      <div style="margin-bottom:24px">
        <div class="title">${pp.pacchetto_nome}</div>
        ${pp.pacchetto_desc?`<div class="subtitle">${pp.pacchetto_desc}</div>`:''}
      </div>
      <div class="box">
        <div class="box-title">Paziente</div>
        <div class="row"><span class="row-label">Nome e Cognome</span><span class="row-val">${nomePaz}</span></div>
        ${dataN?`<div class="row"><span class="row-label">Data di nascita</span><span class="row-val">${dataN}</span></div>`:''}
        ${paz?.cf?`<div class="row"><span class="row-label">Codice Fiscale</span><span class="row-val">${paz.cf}</span></div>`:''}
      </div>
      <div class="box">
        <div class="box-title">Dettagli pacchetto</div>
        <div class="row"><span class="row-label">Data sottoscrizione</span><span class="row-val">${dataVendita}</span></div>
        <div class="row"><span class="row-label">Validità fino al</span><span class="row-val">${dataScad}</span></div>
        ${pp.rate?`<div class="row"><span class="row-label">Rateizzazione</span><span class="row-val">${pp.rate} rate ${pp.prezzo_mensile?`— €${Number(pp.prezzo_mensile).toFixed(2)}/mese`:''}</span></div>`:''}
        <div class="row"><span class="row-label">Stato</span><span class="row-val" style="color:${pp.stato==='attivo'?'#16a34a':'#dc2626'}">${pp.stato==='attivo'?'Attivo':pp.stato==='scaduto'?'Scaduto':'Sospeso'}</span></div>
      </div>
      ${prestazioni.length?`<div class="box">
        <div class="box-title">Prestazioni incluse</div>
        ${prestazioni.map(p=>`<div class="prestazione"><div class="check"></div><span>${p}</span></div>`).join('')}
      </div>`:''}
      <div style="text-align:center;padding:24px 0">
        <div style="font-size:13px;color:#888;margin-bottom:4px">Importo</div>
        <div class="totale">€${Number(pp.importo).toFixed(2)}</div>
        ${pp.rate?`<div style="font-size:12px;color:#888;margin-top:4px">${pp.rate} rate da €${Number(pp.prezzo_mensile||pp.importo/pp.rate).toFixed(2)}/mese</div>`:''}
      </div>
      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:16px 20px;margin-top:8px;font-size:12px;color:#166534">
        <strong>Firma paziente</strong><br/>
        <div style="margin-top:24px;border-bottom:1px solid #16a34a;width:260px"></div>
        <div style="margin-top:4px;color:#888">Data e firma per accettazione</div>
      </div>
      <div class="footer">${clinic.nome_clinica||'Studio Dentistico'} — ${clinic.indirizzo||''} ${clinic.citta||''} — ${clinic.email||''}</div>
    </div></body></html>`;
    const w = window.open('','_blank','width=800,height=900');
    w.document.write(html); w.document.close(); setTimeout(()=>w.print(),400);
  };

  const eliminaTemplateSP = async (id) => {
    await apiFetch(`/api/prescrizioni-template/${id}`, { method:'DELETE' });
    caricaTemplateSP();
  };

  const stampaRicetta = (rx) => {
    const esc = htmlEsc;
    const w = window.open('', '_blank', 'width=750,height=700');
    if (!w) { alert('Consenti i popup per questo sito e riprova.'); return; }
    const pazDisplay = `${paz?.nome||''} ${paz?.cognome||''}`.trim();
    const dataNascita = paz?.data_nascita ? new Date(paz.data_nascita).toLocaleDateString('it-IT') : '';
    const dataRx = rx.data ? new Date(rx.data).toLocaleDateString('it-IT') : new Date().toLocaleDateString('it-IT');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Ricetta ${esc(pazDisplay)}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:40px;color:#111;max-width:700px;margin:0 auto}
      .ricetta-box{border:2px solid #1a1a2e;border-radius:8px;padding:28px 32px;min-height:220px;font-size:15px;line-height:1.9;white-space:pre-wrap;margin:20px 0}
      .firma-space{margin-top:60px;display:flex;justify-content:flex-end;align-items:flex-end}
      .firma-inner{text-align:center;width:220px}
      .firma-line{border-top:1.5px solid #333;margin-bottom:4px;padding-top:6px;font-size:13px;font-weight:600}
      .firma-sub{font-size:10px;color:#aaa;letter-spacing:.5px;text-transform:uppercase}
      @media print{body{padding:20px}}
    </style></head><body>
    ${buildDocHeader('Ricetta Medica')}
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:20px">
      <div style="font-size:20px;font-weight:700;letter-spacing:-.3px">RICETTA MEDICA</div>
      <div style="font-size:13px;color:#555">Data: <strong>${dataRx}</strong></div>
    </div>
    <div style="padding:12px 16px;background:#f5f7fa;border-radius:7px;border:1px solid #e2e8f0;margin-bottom:20px">
      <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:#aaa;margin-bottom:4px">Paziente</div>
      <div style="font-size:16px;font-weight:700">${esc(pazDisplay)}</div>
      ${dataNascita?`<div style="font-size:12px;color:#555;margin-top:2px">Nato/a il ${esc(dataNascita)}${paz?.cf?' &nbsp;·&nbsp; C.F. '+esc(paz.cf):''}</div>`:''}
    </div>
    <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:#aaa;margin-bottom:6px">Prescrizione</div>
    <div class="ricetta-box">${esc(rx.testo)}</div>
    <div class="firma-space">
      <div class="firma-inner">
        <div style="height:60px"></div>
        <div class="firma-line">${esc(rx.medico_nome||'Il medico')}</div>
        <div class="firma-sub">Firma e Timbro</div>
      </div>
    </div>
    </body></html>`);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 400);
  };

  const apriCertificatoSP = async () => {
    const d = new Date().toISOString().slice(0, 10);
    setCertDateSP([d]);
    setCertOrariSP({ [d]: orarioDaVisiteSP(d) });
    setCertDataInputSP(d);
    setCertMedicoSP(formRx.medico_nome || '');
    setShowCertSP(true);
    try {
      const [presRes, opRes] = await Promise.all([
        apiFetch(`/api/presenze?dal=${d}&al=${d}`),
        apiFetch('/api/operatori'),
      ]);
      const pres = await presRes.json();
      const ops = await opRes.json();
      const medici = ops.filter(o => o.ruolo === 'medico' && pres.some(p => p.operatore_id === o.id));
      if (medici.length > 0 && !formRx.medico_nome) setCertMedicoSP(`Dott. ${medici[0].cognome} ${medici[0].nome}`);
    } catch {}
  };

  // Orario precompilato dalle visite in agenda di quel giorno (prima entrata → ultima uscita)
  const orarioDaVisiteSP = (d) => {
    const app = appuntamentiPaz.filter(a => a.stato !== 'cancellato' && a.data?.slice(0,10) === d && a.start_time);
    if (!app.length) return { on:false, dalle:'', alle:'' };
    const hhmm = (t) => String(t||'').slice(0,5);
    const dalle = app.map(a => hhmm(a.start_time)).sort()[0];
    const alle  = app.map(a => hhmm(a.end_time)).filter(Boolean).sort().slice(-1)[0] || '';
    return { on:true, dalle, alle };
  };
  const aggiungiCertDataSP = (d) => {
    if (!d || certDateSP.includes(d)) return;
    setCertDateSP(prev => [...prev, d].sort());
    setCertOrariSP(prev => ({ ...prev, [d]: orarioDaVisiteSP(d) }));
  };
  const rimuoviCertDataSP = (d) => {
    setCertDateSP(prev => prev.filter(x => x !== d));
    setCertOrariSP(prev => { const n = { ...prev }; delete n[d]; return n; });
  };
  const setOrarioCertSP = (d, campo, valore) =>
    setCertOrariSP(prev => ({ ...prev, [d]: { ...(prev[d] || { on:false, dalle:'', alle:'' }), [campo]: valore } }));
  // Giorni con orario attivo ma "alle" prima di "dalle"
  const certOrariErrati = certDateSP.filter(d => { const o = certOrariSP[d]; return o?.on && o.dalle && o.alle && o.alle <= o.dalle; });

  const stampaCertificatoSP = () => {
    const esc = htmlEsc;
    const w = window.open('', '_blank', 'width=750,height=700');
    if (!w) { alert('Consenti i popup per questo sito e riprova.'); return; }
    const pazDisplay = `${paz?.cognome||''} ${paz?.nome||''}`.trim();
    const dataNascita = paz?.data_nascita ? new Date(paz.data_nascita).toLocaleDateString('it-IT') : '';
    const medico = certMedicoSP || '________________________';

    const giorni = [...certDateSP].sort();
    const fmt = (d) => new Date(d + 'T12:00:00').toLocaleDateString('it-IT');
    // Orario del giorno (se attivo): "dalle ore X alle ore Y" / "dalle ore X" / "fino alle ore Y"
    const orarioTxt = (d) => {
      const o = certOrariSP[d];
      if (!o?.on || (!o.dalle && !o.alle)) return '';
      if (o.dalle && o.alle) return ` dalle ore ${esc(o.dalle)} alle ore ${esc(o.alle)}`;
      return o.dalle ? ` dalle ore ${esc(o.dalle)}` : ` fino alle ore ${esc(o.alle)}`;
    };
    const conOrari = giorni.some(d => orarioTxt(d));
    const unGiorno = 24*60*60*1000;
    const contiguo = !conOrari && giorni.length > 1 && giorni.every((d, i) => i === 0 ||
      (new Date(d+'T12:00:00') - new Date(giorni[i-1]+'T12:00:00')) === unGiorno);

    let headerLabel, frasePeriodo, chiusura;
    if (giorni.length <= 1) {
      const d = fmt(giorni[0]);
      headerLabel = `Data: <strong>${d}</strong>`;
      frasePeriodo = `in data <strong>${d}${orarioTxt(giorni[0])}</strong>`;
      chiusura = 'nella suddetta giornata';
    } else if (contiguo) {
      const dal = fmt(giorni[0]), al = fmt(giorni[giorni.length-1]);
      headerLabel = `Periodo: <strong>dal ${dal} al ${al}</strong>`;
      frasePeriodo = `nel periodo dal <strong>${dal}</strong> al <strong>${al}</strong>`;
      chiusura = 'nel suddetto periodo';
    } else {
      const lista = giorni.map(fmt).join(', ');
      const listaOrari = giorni.map(d => `<strong>${fmt(d)}${orarioTxt(d)}</strong>`).join(', ');
      headerLabel = `Date: <strong>${lista}</strong>`;
      frasePeriodo = `nelle seguenti date: ${listaOrari}`;
      chiusura = 'nelle suddette giornate';
    }

    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Certificato Medico ${esc(pazDisplay)}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:40px;color:#111;max-width:700px;margin:0 auto}
      p{margin:0 0 18px;line-height:1.9}
      .titolo{font-size:20px;font-weight:700;letter-spacing:-.3px;margin-bottom:28px}
      .certifica{font-size:17px;font-weight:700;text-align:center;margin:24px 0;letter-spacing:.5px}
      .firma-space{margin-top:80px;display:flex;justify-content:flex-end;align-items:flex-end}
      .firma-inner{text-align:center;width:220px}
      .firma-line{border-top:1.5px solid #333;padding-top:6px;font-size:13px;font-weight:600}
      .firma-sub{font-size:10px;color:#aaa;letter-spacing:.5px;text-transform:uppercase;margin-top:4px}
      @media print{body{padding:20px}}
    </style></head><body>
    ${buildDocHeader('Certificato Medico')}
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:24px">
      <div class="titolo">CERTIFICATO MEDICO</div>
      <div style="font-size:13px;color:#555">${headerLabel}</div>
    </div>
    <p>Il/La sottoscritto/a <strong>${esc(medico)}</strong>, medico odontoiatra,</p>
    <p class="certifica">C E R T I F I C A</p>
    <p>che il/la Sig./Sig.ra <strong>${esc(pazDisplay)}</strong>${dataNascita ? ', nato/a il <strong>' + esc(dataNascita) + '</strong>' : ''}, si è sottoposto/a ${frasePeriodo} a visita e/o trattamento odontoiatrico presso questo studio.</p>
    <p>Il presente certificato viene rilasciato a giustificazione dell'assenza dal lavoro ${chiusura}, su richiesta dell'interessato/a.</p>
    <div class="firma-space">
      <div class="firma-inner">
        ${safeImgSrc(impostazioni.timbro_base64) ? `<img src="${safeImgSrc(impostazioni.timbro_base64)}" style="max-height:70px;max-width:150px;object-fit:contain;display:block;margin:0 auto 6px" alt="timbro"/>` : '<div style="height:60px"></div>'}
        <div class="firma-line">${esc(medico)}</div>
        <div class="firma-sub">Firma e Timbro</div>
      </div>
    </div>
    </body></html>`);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 400);
    setShowCertSP(false);
  };

  const buildDocHeader = (titolo) => {
    const logo = impostazioni.logo_base64
      ? `<img src="${impostazioni.logo_base64}" style="height:150px;object-fit:contain;display:block;margin-bottom:8px" alt="logo"/>`
      : '';
    const e = htmlEsc;
    return `
      <div style="display:flex;align-items:flex-start;justify-content:space-between;border-bottom:2px solid #1a1a2e;padding-bottom:14px;margin-bottom:24px">
        <div>${logo}<div style="font-size:14px;font-weight:700;color:#1a1a2e">${e(impostazioni.nome_studio||'Clinica Sardent')}</div><div style="font-size:11px;color:#777;margin-top:2px">${[impostazioni.indirizzo,impostazioni.telefono?'Tel. '+impostazioni.telefono:'',impostazioni.piva?'P.IVA '+impostazioni.piva:''].filter(Boolean).map(e).join(' · ')}</div></div>
        <div style="text-align:right"><div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;color:#aaa">${e(titolo)}</div></div>
      </div>`;
  };

  const stampaPianoDiCura = () => {
    const e = htmlEsc;
    const svgEl = document.querySelector('[data-print="odontogramma"]');
    let svgHtml = '';
    if (svgEl) {
      const clone = svgEl.cloneNode(true);
      clone.setAttribute('width','100%'); clone.removeAttribute('height');
      clone.style.cssText = 'display:block;';
      svgHtml = clone.outerHTML;
    }
    const daFare  = piani.filter(l => l.stato === 'da_fare');
    const eseguiti = piani.filter(l => l.stato === 'eseguito');
    const totDaFare  = daFare.reduce((s,l)  => s + Number(l.prezzo), 0);
    const totEseguiti = eseguiti.reduce((s,l) => s + Number(l.prezzo), 0);

    const righe = (lista) => lista.map(l => `
      <tr>
        <td style="padding:6px 0;border-bottom:1px solid #eee;font-size:13px">${e(l.descrizione)}</td>
        <td style="padding:6px 0;border-bottom:1px solid #eee;font-size:12px;color:#777">${l.medico_nome||'—'}</td>
        <td style="padding:6px 0;border-bottom:1px solid #eee;text-align:right;font-size:13px;white-space:nowrap">€${Number(l.prezzo).toFixed(2)}</td>
      </tr>`).join('');

    const w = window.open('','_blank','width=750,height=900');
    if (!w) { alert('Il browser ha bloccato il popup. Consenti i popup per questo sito.'); return; }
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8">
    <title>Piano di Cura — ${e(paz?.cognome||'')} ${e(paz?.nome||'')}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:40px;color:#111;max-width:700px;margin:0 auto}
      table{width:100%;border-collapse:collapse}
      th{text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:#999;padding-bottom:8px;border-bottom:2px solid #eee}
      .th-r{text-align:right}
      .sezione{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:#888;margin:20px 0 8px}
      .tot{font-weight:700;font-size:14px;padding-top:8px}
      .odonto-box{background:#F8FAFC;border:1px solid #e2e8f0;border-radius:8px;padding:10px;margin-bottom:20px}
      @media print{body{padding:20px} .no-print{display:none}}
    </style></head><body>
    <div class="no-print" style="margin-bottom:16px">
      <button onclick="window.print()" style="padding:8px 18px;background:#2C6B77;color:#fff;border:none;border-radius:6px;font-size:13px;cursor:pointer">🖨 Stampa</button>
    </div>
    ${buildDocHeader('Piano di Cura')}
    <div style="margin-bottom:20px">
      <div style="font-size:16px;font-weight:700">Piano di Cura</div>
      <div style="color:#777;font-size:13px">${e(paz?.cognome||'')} ${e(paz?.nome||'')}${paz?.cf?' · C.F. '+e(paz.cf):''} &nbsp;·&nbsp; ${new Date().toLocaleDateString('it-IT')}</div>
    </div>
    ${svgHtml?`<div class="odonto-box"><div class="sezione">Odontogramma</div>${svgHtml}</div>`:''}
    ${daFare.length > 0 ? `
      <div class="sezione">Lavori da eseguire</div>
      <table><thead><tr><th>Descrizione</th><th>Medico</th><th class="th-r">Importo</th></tr></thead>
      <tbody>${righe(daFare)}</tbody>
      <tfoot><tr><td class="tot">Totale da eseguire</td><td></td><td class="tot" style="text-align:right">€${totDaFare.toFixed(2)}</td></tr></tfoot>
      </table>` : ''}
    ${eseguiti.length > 0 ? `
      <div class="sezione" style="margin-top:${daFare.length>0?'32px':'0'}">Lavori già eseguiti</div>
      <table><thead><tr><th>Descrizione</th><th>Medico</th><th class="th-r">Importo</th></tr></thead>
      <tbody>${righe(eseguiti)}</tbody>
      <tfoot><tr><td class="tot" style="color:#888">Totale eseguiti</td><td></td><td class="tot" style="text-align:right;color:#888">€${totEseguiti.toFixed(2)}</td></tr></tfoot>
      </table>` : ''}
    </body></html>`);
    w.document.close();
  };

  const stampaPreventivo = (prev) => {
    const allVoci = prev.voci || [];
    const opzioni = prev.opzioni || ['A'];
    const multiOp = opzioni.length > 1;
    const opColors = {A:'#3b82f6',B:'#10b981',C:'#f59e0b',D:'#8b5cf6'};

    // Riga voce con eventuale alternativa sotto
    const vRiga = vRigaStampa;

    const vociComuni = allVoci.filter(v=>!v.opzione);
    const totComuneMin = vociComuni.reduce((s,v)=>s+rangeVoce(v.importo,v.alt_descrizione,v.alt_importo)[0],0);
    const totComuneMax = vociComuni.reduce((s,v)=>s+rangeVoce(v.importo,v.alt_descrizione,v.alt_importo)[1],0);
    const hasAltComune = vociComuni.some(v=>v.alt_descrizione);
    const eur2 = (n) => '€' + Number(n).toLocaleString('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2});
    const fmtRange = (min,max) => Math.abs(min-max)<0.005 ? eur2(min) : `da ${eur2(min)} a ${eur2(max)}`;

    let presBody = '';
    if (multiOp) {
      // Voci comuni
      if (vociComuni.length) {
        const subtotLabel = hasAltComune
          ? `Subtotale comune: ${fmtRange(totComuneMin,totComuneMax)}`
          : `Subtotale comune: €${totComuneMin.toFixed(2)}`;
        presBody += `<div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:#888;margin-bottom:4px">Trattamenti inclusi in tutte le opzioni</div>
          <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
          <tbody>${vociComuni.map(vRiga).join('')}</tbody>
          <tfoot><tr><td style="padding:8px 0 0;font-size:12px;color:#888">${subtotLabel}</td><td></td></tr></tfoot>
          </table>`;
      }
      // Sezione per opzione
      opzioni.forEach(op=>{
        const voceOp = allVoci.filter(v=>v.opzione===op);
        const opSpec = voceOp.reduce((s,v)=>s+Number(v.importo),0);
        const totMin = totComuneMin + opSpec;
        const totMax = totComuneMax + opSpec;
        const totLabel = fmtRange(totMin,totMax);
        const col = opColors[op]||'#3b82f6';
        const isAcc = prev.opzione_accettata === op;
        presBody += `<div class="op-box" style="border:2px solid ${col};border-radius:8px;padding:14px 16px;margin-bottom:12px;page-break-inside:avoid${isAcc?';background:#f0fdf4':''}">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
            <div style="width:26px;height:26px;border-radius:50%;background:${col};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;flex-shrink:0">${op}</div>
            <div style="font-weight:700;font-size:14px;flex:1">Opzione ${op}${isAcc?' &nbsp;<span style="font-size:11px;color:#16a34a;font-weight:600">✓ Accettata</span>':''}</div>
            <div style="font-weight:700;font-size:18px">${totLabel}</div>
          </div>
          ${voceOp.length ? `<table style="width:100%;border-collapse:collapse"><tbody>${voceOp.map(vRiga).join('')}</tbody></table>` : '<div style="font-size:12px;color:#aaa">Nessuna voce aggiuntiva</div>'}
          <div style="font-size:11px;color:#bbb;border-top:1px dashed #e0e0e0;padding-top:8px;margin-top:10px">☐ &nbsp;Il paziente accetta questa opzione &nbsp;&nbsp; Firma: _______________________ &nbsp;&nbsp; Data: ___________</div>
        </div>`;
      });
    } else {
      // Singola opzione — lista classica
      const totMin = totComuneMin + allVoci.filter(v=>v.opzione).reduce((s,v)=>s+Number(v.importo),0);
      const totMax = totComuneMax + allVoci.filter(v=>v.opzione).reduce((s,v)=>s+Number(v.importo),0);
      presBody = `<table style="width:100%;border-collapse:collapse"><thead><tr>
        <th style="text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:#999;padding-bottom:8px;border-bottom:2px solid #eee">Descrizione</th>
        <th style="text-align:right;font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:#999;padding-bottom:8px;border-bottom:2px solid #eee">Importo</th>
        </tr></thead>
        <tbody>${allVoci.map(vRiga).join('')}</tbody>
        <tfoot><tr><td style="padding:10px 0 0;font-weight:700;font-size:15px">Totale</td><td style="text-align:right;padding:10px 0 0;font-weight:700;font-size:15px">${fmtRange(totMin,totMax)}</td></tr></tfoot>
      </table>`;
    }

    const svgEl = document.querySelector('[data-print="odontogramma"]');
    let svgHtml = '';
    if (svgEl) {
      const clone = svgEl.cloneNode(true);
      clone.setAttribute('width','100%'); clone.removeAttribute('height');
      clone.style.cssText = 'display:block;';
      svgHtml = clone.outerHTML;
    }

    // Base dei pagamenti: comune + opzione accettata (o la prima).
    // Con voci incerte gli importi diventano un range min–max; senza, identico a prima (prev.totale).
    const opBase = prev.opzione_accettata || (prev.opzioni||['A'])[0];
    const opBaseSpec = allVoci.filter(v=>v.opzione===opBase).reduce((s,v)=>s+Number(v.importo),0);
    const hasIncerte = allVoci.some(v=>v.alt_descrizione);
    const pMin = hasIncerte ? totComuneMin + opBaseSpec : Number(prev.totale);
    const pMax = hasIncerte ? totComuneMax + opBaseSpec : Number(prev.totale);
    const pg = (k) => fmtRange(pMin*k, pMax*k);

    const w = window.open('', '_blank', 'width=750,height=850');
    if (!w) { alert('Consenti i popup per questo sito e riprova.'); return; }
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Preventivo #${prev.id}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:40px;color:#111;max-width:700px;margin:0 auto}
      .odonto-box{background:#F8FAFC;border:1px solid #e2e8f0;border-radius:8px;padding:10px;margin-bottom:20px}
      .sez{font-size:10px;text-transform:uppercase;letter-spacing:.6px;color:#aaa;margin-bottom:8px;font-weight:700}
      .opzione{border:1.5px solid #e2e8f0;border-radius:8px;padding:14px 16px;margin-bottom:10px;page-break-inside:avoid}
      .op-header{display:flex;align-items:flex-start;gap:12px;margin-bottom:8px}
      .op-badge{width:26px;height:26px;border-radius:50%;background:#1a1a2e;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;flex-shrink:0;margin-top:1px}
      .op-title{font-weight:700;font-size:14px}
      .op-sub{font-size:11px;color:#777;margin-top:2px}
      .op-tot{margin-left:auto;font-weight:700;font-size:17px;white-space:nowrap}
      .sc-badge{background:#dcfce7;color:#16a34a;font-size:10px;padding:2px 6px;border-radius:4px;margin-left:8px;font-weight:700;vertical-align:middle}
      .rate-table td{padding:3px 0;font-size:12px}
      .rate-imp{text-align:right;font-weight:600}
      .firma-riga{font-size:11px;color:#bbb;border-top:1px dashed #e0e0e0;padding-top:8px;margin-top:10px}
      @media print{body{padding:20px}}
    </style></head><body>
    ${buildDocHeader('Preventivo')}
    <div style="margin-bottom:20px">
      <div style="font-size:18px;font-weight:700">Preventivo #${prev.id}</div>
      <div style="color:#777;font-size:13px">${paz?.cognome||''} ${paz?.nome||''}${paz?.cf?' · C.F. '+paz.cf:''} &nbsp;·&nbsp; ${new Date(prev.created_at).toLocaleDateString('it-IT')}</div>
    </div>
    ${svgHtml?`<div class="odonto-box"><div class="sez">Odontogramma</div>${svgHtml}</div>`:''}
    <div class="sez">${multiOp ? 'Opzioni di trattamento' : 'Prestazioni'}</div>
    ${presBody}

    ${!multiOp ? `
    <div class="sez" style="margin-top:28px">Modalità di pagamento — il paziente seleziona l'opzione preferita</div>
    <p style="font-size:11px;color:#999;margin:0 0 12px">Le scontistiche si applicano sull'importo totale del piano di cura.</p>
    <div class="opzione">
      <div class="op-header">
        <div class="op-badge">A</div>
        <div style="flex:1">
          <div class="op-title">Pagamento anticipato <span class="sc-badge">−10%</span></div>
          <div class="op-sub">Pagamento integrale alla firma del preventivo</div>
        </div>
        <div class="op-tot">${pg(0.90)}</div>
      </div>
      <div style="font-size:11px;color:#777">Risparmio: <strong>${pg(0.10)}</strong> rispetto al totale di listino</div>
      <div class="firma-riga">☐ &nbsp;Accetto questa modalità &nbsp;&nbsp; Firma: _______________________ &nbsp;&nbsp; Data: ___________</div>
    </div>
    <div class="opzione">
      <div class="op-header">
        <div class="op-badge">B</div>
        <div style="flex:1">
          <div class="op-title">Pagamento rateizzato <span class="sc-badge">−5%</span></div>
          <div class="op-sub">Pagamento in tre rate secondo il piano di cura</div>
        </div>
        <div class="op-tot">${pg(0.95)}</div>
      </div>
      <table class="rate-table" style="margin-top:6px"><tbody>
        <tr><td>30% — Acconto alla firma del preventivo</td><td class="rate-imp">${pg(0.95*0.30)}</td></tr>
        <tr><td>30% — A metà piano di cura</td><td class="rate-imp">${pg(0.95*0.30)}</td></tr>
        <tr><td>40% — A due sedute dalla fine</td><td class="rate-imp">${pg(0.95*0.40)}</td></tr>
      </tbody></table>
      <div class="firma-riga">☐ &nbsp;Accetto questa modalità &nbsp;&nbsp; Firma: _______________________ &nbsp;&nbsp; Data: ___________</div>
    </div>
    <div class="opzione">
      <div class="op-header">
        <div class="op-badge">C</div>
        <div style="flex:1">
          <div class="op-title">Pagamento a prestazione</div>
          <div class="op-sub">Saldo dovuto al termine di ogni singola seduta — nessuna scontistica applicata</div>
        </div>
        <div class="op-tot">${pg(1)}</div>
      </div>
      <div class="firma-riga">☐ &nbsp;Accetto questa modalità &nbsp;&nbsp; Firma: _______________________ &nbsp;&nbsp; Data: ___________</div>
    </div>` : ''}

    </body></html>`);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 400);
  };

  useEffect(() => { carica(); caricaOdonto(); }, [pazienteId]);

  const salvaPaz = async () => {
    setSaving(true);
    const r = await apiFetch(`/api/pazienti/${pazienteId}`, { method:"PUT", body:JSON.stringify(form) });
    setSaving(false);
    if (!r.ok) { const e = await r.json().catch(()=>({})); alert(e.error || 'Errore nel salvataggio'); return; }
    setEditMode(false); carica();
  };

  const eliminaPaz = async () => {
    if (!window.confirm(`Eliminare ${paz.cognome} ${paz.nome}?\n\nVerranno eliminati anche tutti gli appuntamenti, prescrizioni, piani di cura e preventivi associati.\nAzione irreversibile.`)) return;
    await apiFetch(`/api/pazienti/${pazienteId}`, { method: 'DELETE' });
    onBack();
  };

  const togglePiano = async (item) => {
    const nuovoStato = item.stato === "eseguito" ? "da_fare" : "eseguito";
    await apiFetch(`/api/piani/${item.id}`, { method:"PUT", body:JSON.stringify({stato:nuovoStato}) });
    carica();
  };

  const toggleParodontosico = async () => {
    const r = await apiFetch(`/api/pazienti/${pazienteId}/parodontosico`, { method:'PATCH' });
    if (r.ok) { const d = await r.json(); setPaz(p=>({...p, parodontosico: d.parodontosico})); }
  };

  const aggiungiLavoro = async () => {
    if (!lav.descrizione) return;
    setSaving(true);
    const n = Math.max(1, parseInt(lav.quantita) || 1);
    const { quantita, ...datiLav } = lav;
    await Promise.all(Array.from({length:n}, () =>
      apiFetch("/api/piani", { method:"POST", body:JSON.stringify({paziente_id:pazienteId,...datiLav,prezzo:parseFloat(lav.prezzo)||0}) })
    ));
    setSaving(false); setShowAddLav(false);
    setLav({descrizione:"",prezzo:"",medico_nome:"",prestazione_id:null,quantita:1});
    setLavListinoSearch('');
    carica();
  };

  const eliminaLavoro = async (id) => {
    await apiFetch(`/api/piani/${id}`, { method:"DELETE" }); carica();
  };

  const generaPreventivo = async () => {
    setSaving(true);
    const r = await apiFetch(`/api/preventivi/da-piano/${pazienteId}`, { method:"POST", body:"{}" });
    if (r.ok) setTab("preventivi");
    setSaving(false); carica();
  };

  const aggiungiPreventivo = async () => {
    // Voci comuni: piano di cura selezionati (con eventuale alternativa)
    const pianoVoci = piani
      .filter(p => p.stato==='da_fare' && nuovoPrev.pianoSel[p.id]?.selected)
      .map(p => {
        const sel = nuovoPrev.pianoSel[p.id];
        return {
          descrizione: p.descrizione,
          importo: parseFloat(sel?.importo ?? p.prezzo) || 0,
          opzione: null,
          alt_descrizione: sel?.alt_descrizione || null,
          alt_importo: (sel?.alt_importo!=null && sel.alt_importo!=='') ? parseFloat(sel.alt_importo) : null,
        };
      });
    // Voci manuali (protesica per opzione)
    // Se la voce ha denti scelti → una riga per dente, con il dente nel nome (come nel piano di cura)
    const manualiVoci = nuovoPrev.voci.filter(v=>v.descrizione).flatMap(v=>{
      const base = { importo: parseFloat(v.importo)||0, opzione: v.opzione||null };
      const denti = ordinaDentiFDI(v.denti||[]);
      return denti.length ? denti.map(d=>({ ...base, descrizione: `${v.descrizione} — ${d}` }))
                          : [{ ...base, descrizione: v.descrizione }];
    });
    const voci = [...pianoVoci, ...manualiVoci];
    if (!voci.length) return;
    setSaving(true);
    await apiFetch("/api/preventivi", { method:"POST", body:JSON.stringify({
      paziente_id:pazienteId, voci, opzioni:nuovoPrev.opzioni
    }) });
    setSaving(false); setShowAddPrev(false);
    setNuovoPrev({opzioni:['A'], activeTab:'comune', pianoSel:{}, voci:[]});
    setPrevAltForId(null); setPrevAltQ(''); carica();
  };

  const accettaOpzione = async (prevId, opzione) => {
    await apiFetch(`/api/preventivi/${prevId}/accetta`, { method:"PATCH", body:JSON.stringify({opzione}) }); carica();
  };

  const aggiornaStatoPrev = async (prevId, stato) => {
    await apiFetch(`/api/preventivi/${prevId}`, { method:"PUT", body:JSON.stringify({stato}) }); carica();
  };

  const eliminaPreventivo = async (id) => {
    await apiFetch(`/api/preventivi/${id}`, { method:"DELETE" }); carica();
  };

  const salvaPianoEdit = async (id) => {
    await apiFetch(`/api/piani/${id}`, { method:"PUT", body:JSON.stringify({descrizione:editPianoForm.descrizione,prezzo:parseFloat(editPianoForm.prezzo)||0}) });
    setEditingPiano(null); carica();
  };

  const caricaSteps = async (pianoId) => {
    const r = await apiFetch(`/api/piani-step/${pianoId}`);
    if (r.ok) { const d = await r.json(); setStepsMap(m => ({ ...m, [pianoId]: d })); }
  };
  const toggleSteps = (pianoId) => {
    setExpandedPiani(s => {
      const next = new Set(s);
      if (next.has(pianoId)) { next.delete(pianoId); }
      else { next.add(pianoId); caricaSteps(pianoId); }
      return next;
    });
  };
  const aggiungiStep = async (pianoId) => {
    if (!newStepNome.trim() && !newStepPrestId) return;
    await apiFetch('/api/piani-step', { method:'POST', body:JSON.stringify({
      piano_cura_id: pianoId,
      nome: newStepNome.trim() || undefined,
      prestazione_id: newStepPrestId || undefined,
      ordine: stepsMap[pianoId]?.length ?? 0,
    })});
    setNewStepNome(''); setNewStepPrestId(null); setNewStepPrestNome('');
    setAddingStepFor(null); await caricaSteps(pianoId);
  };
  const cambiaStatoStep = async (stepId, stato, pianoId) => {
    await apiFetch(`/api/piani-step/${stepId}/stato`, { method:'PATCH', body:JSON.stringify({stato}) });
    await caricaSteps(pianoId);
  };
  const eliminaStep = async (stepId, pianoId) => {
    await apiFetch(`/api/piani-step/${stepId}`, { method:'DELETE' });
    await caricaSteps(pianoId);
  };

  const apriAppDaStep = (s) => {
    const endTime = calcolaEndTime('09:00', s.durata_minuti || 0);
    setFormAppSP({
      riunito: '', data: '', start_time: '09:00',
      end_time: endTime || '10:00',
      tipo: 'produzione',
      note: s.nome,
      prestazione_id:   s.prestazione_id   || null,
      prestazione_nome: s.prestazione_nome || '',
      prestazione_durata: s.durata_minuti  || 0,
    });
    setPrestSearchSP(s.prestazione_nome || '');
    setAltrePrestazioniSP([]);
    setShowNewAppSP(true);
  };

  const salvaLavoroEdit = async (id) => {
    await apiFetch(`/api/odontogramma/lavori/${id}`, { method:"PUT", body:JSON.stringify({prezzo_concordato:parseFloat(editLavoroForm.prezzo)||null,note:editLavoroForm.note||null}) });
    setEditingLavoro(null); caricaOdonto(); carica();
  };

  // ── Odontogramma ──
  const handleDenteClick = (n) => {
    const k = String(n);
    if (formLav) {
      // In fase di compilazione: prima occorre selezionare la prestazione
      if (!formLav.prestazione_id) return;
      // Sempre toggle — il dentista decide quanti denti coinvolgere
      setFormLav(f => ({...f, denti: f.denti.includes(k) ? f.denti.filter(d=>d!==k) : [...f.denti, k]}));
    } else {
      // Modalità consultiva: seleziona il dente per vedere i lavori
      setDenteSel(prev => prev === n ? null : n);
    }
  };

  const aggiornaTipoDente = async (numero, tipo) => {
    await apiFetch(`/api/odontogramma/${pazienteId}/dente/${numero}`, {method:'PUT', body:JSON.stringify({tipo})});
    caricaOdonto();
  };

  const aggiungiLavoroOdonto = async () => {
    if (!formLav?.denti.length || !formLav.prestazione_id) return;
    setSavingLav(true);
    const prest = listino.find(p=>String(p.id)===String(formLav.prestazione_id));
    const prezzo = parseFloat(formLav.prezzo) || prest?.prezzo || null;
    // Un lavoro per ogni dente selezionato (la prestazione viene conteggiata n volte)
    await Promise.all(formLav.denti.map(dente =>
      apiFetch(`/api/odontogramma/${pazienteId}/lavori`, {
        method:'POST',
        body: JSON.stringify({
          prestazione_id:    formLav.prestazione_id || null,
          denti:             [dente],
          superfici:         formLav.superfici,
          prezzo_concordato: prezzo,
          note:              formLav.note || null,
          alt_descrizione:   formLav.alt_descrizione || null,
          alt_importo:       (formLav.alt_importo!=null && formLav.alt_importo!=='') ? parseFloat(formLav.alt_importo) : null,
        })
      })
    ));
    setSavingLav(false); setFormLav(null); setSpOdontAltOpen(false); setSpOdontAltQ(''); caricaOdonto(); carica();
  };

  const aggiornaStatoLavoro = async (id, stato) => {
    await apiFetch(`/api/odontogramma/lavori/${id}`, {method:'PUT', body:JSON.stringify({stato})});
    caricaOdonto(); carica();
  };

  const eliminaLavoroOdonto = async (id) => {
    await apiFetch(`/api/odontogramma/lavori/${id}`, {method:'DELETE'});
    caricaOdonto(); carica();
  };

  const generaPreventivoOdonto = async () => {
    setSaving(true);
    const r = await apiFetch(`/api/preventivi/da-odontogramma/${pazienteId}`, {method:'POST', body:'{}'});
    if (r.ok) setTab('preventivi');
    setSaving(false); carica();
  };

  if (!paz) return <div className="page"><div className="empty">Caricamento…</div></div>;

  const tot   = piani.reduce((s,l)=>s+Number(l.prezzo),0);
  const fatto = piani.filter(l=>l.stato==="eseguito").reduce((s,l)=>s+Number(l.prezzo),0);
  const [totMinP, totMaxP] = piani.reduce(([a,b],l)=>{ const [x,y]= l.stato==="eseguito" ? [Number(l.prezzo),Number(l.prezzo)] : rangeVoce(l.prezzo,l.alt_descrizione,l.alt_importo); return [a+x,b+y]; },[0,0]);
  const recallMesi = paz.ultima_visita ? Math.floor((Date.now()-new Date(paz.ultima_visita))/(1000*60*60*24*30)) : null;
  const recallCls  = recallMesi>=12?"bg-red":recallMesi>=9?"bg-orange":"bg-green";

  const STATI_LAV = [
    ['da_eseguire','Da eseguire','#D97706','#FEF3C7'],
    ['in_corso',   'In corso',   '#2563EB','#DBEAFE'],
    ['sospeso',    'Sospeso',    '#6B7280','#F3F4F6'],
    ['concluso',   'Concluso',   '#059669','#D1FAE5'],
  ];
  const lavoriDente       = denteSel ? odonto.lavori.filter(l=>(l.denti||[]).includes(String(denteSel))) : [];
  const prestoSelezionata = listino.find(p=>String(p.id)===String(formLav?.prestazione_id));
  const selezionati       = formLav ? formLav.denti : denteSel ? [String(denteSel)] : [];
  const listinoFil        = listinoQ ? listino.filter(p=>[p.descrizione,p.categoria,p.codice].join(' ').toLowerCase().includes(listinoQ.toLowerCase())) : listino;

  return (
    <div className={inlineMode ? '' : 'page'}>
      {/* Header inline (solo nel Riunito) */}
      {inlineMode && (
        <div style={{display:'flex',alignItems:'center',gap:10,padding:'10px 16px',borderBottom:'2px solid var(--border)',marginBottom:12,background:'var(--surface2)',borderRadius:'8px 8px 0 0'}}>
          <button className="btn btn-ghost btn-sm" onClick={onBack} style={{flexShrink:0}}>
            <I n="x" s={13}/>
          </button>
          <span style={{fontWeight:700,fontSize:16,flex:1}}>{paz.cognome} {paz.nome}</span>
          {paz.cf && <span className="badge bg-gray" style={{fontSize:11}}>{paz.cf}</span>}
          {paz.ultima_visita && <span className="badge bg-blue" style={{fontSize:11}}>Ultima visita: {new Date(paz.ultima_visita).toLocaleDateString('it-IT')}</span>}
        </div>
      )}
      {/* Avviso telefono mancante/incompleto — visibile ogni volta che si apre la scheda */}
      {!telValido(paz.telefono) && (
        <div role="alert" style={{display:'flex',alignItems:'center',gap:10,padding:'10px 14px',marginBottom:12,borderRadius:8,
          background:'#FEF2F2',border:'1.5px solid #DC2626',color:'#B91C1C',fontSize:13,fontWeight:600}}>
          <span style={{fontSize:18}}>⚠</span>
          <span style={{flex:1}}>
            {String(paz.telefono||'').replace(/\D/g,'') ? `Numero di telefono incompleto (${paz.telefono})` : 'Numero di telefono mancante'}
            <span style={{fontWeight:400}}> — necessario per reminder e comunicazioni. Aggiungilo con “Modifica”.</span>
          </span>
        </div>
      )}
      {/* INFO STRIP */}
      <div className="flex gap2 fac mb4" style={{flexWrap:"wrap"}}>
        {paz.cf && <span className="badge bg-gray">{paz.cf}</span>}
        <div className={`score ${scoreBadge(paz.score||0)}`} style={{width:"auto",padding:"2px 10px",borderRadius:20,fontSize:12}}>{paz.score||0} score</div>
        {paz.ultima_visita && <span className="badge bg-blue">Ultima visita: {new Date(paz.ultima_visita).toLocaleDateString("it-IT")}</span>}
        {recallMesi >= 6 && <span className={`badge ${recallCls}`}>Recall {recallMesi}m</span>}
        {paz.parodontosico && (
          <span style={{display:'inline-flex',alignItems:'center',gap:5,padding:'3px 10px',borderRadius:20,fontSize:12,fontWeight:700,background:'#7C3AED',color:'white'}}>
            🦠 Paziente parodontale
          </span>
        )}
        <button className="btn btn-ghost btn-sm" style={{fontSize:11,color:paz.parodontosico?'#7C3AED':'var(--text3)',border:'1px solid var(--border)',borderRadius:20,padding:'2px 10px'}}
          onClick={toggleParodontosico} title={paz.parodontosico?'Rimuovi flag parodontale':'Segna come paziente parodontale'}>
          {paz.parodontosico ? '− Rimuovi flag' : '+ Flag parodontale'}
        </button>
      </div>

      <div className="g2 mb4">
        {/* DATI ANAGRAFICI */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Dati anagrafici</span>
            {editMode
              ? <div className="flex gap2">
                  <button className="btn btn-sm btn-secondary" onClick={()=>setEditMode(false)}>Annulla</button>
                  <button className="btn btn-sm btn-primary" onClick={salvaPaz} disabled={saving}><I n="check" s={12}/> Salva</button>
                </div>
              : <div className="flex gap2">
                  <button className="btn btn-sm btn-secondary" onClick={()=>setEditMode(true)}><I n="edit" s={12}/> Modifica</button>
                  <button className="btn btn-sm btn-ghost btn-icon" style={{color:'#DC2626'}} onClick={eliminaPaz} title="Elimina paziente"><I n="trash" s={13}/></button>
                </div>
            }
          </div>
          <div className="card-body">
            {editMode ? (
              <>
                <div className="form-row mb3">
                  <div className="form-group"><label className="form-label">Nome</label><input className="form-input" value={form.nome} onChange={e=>setForm({...form,nome:e.target.value})}/></div>
                  <div className="form-group"><label className="form-label">Cognome</label><input className="form-input" value={form.cognome} onChange={e=>setForm({...form,cognome:e.target.value})}/></div>
                </div>
                <div className="form-row mb3">
                  <div className="form-group"><label className="form-label">Telefono</label><input className="form-input" value={form.telefono} onChange={e=>setForm({...form,telefono:e.target.value})}/></div>
                  <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></div>
                </div>
                <div className="form-row mb3">
                  <div className="form-group"><label className="form-label">Data nascita</label><input type="date" className="form-input" value={form.data_nascita} onChange={e=>setForm({...form,data_nascita:e.target.value})}/></div>
                  <div className="form-group"><label className="form-label">CF</label><input className="form-input" value={form.cf} onChange={e=>setForm({...form,cf:e.target.value})}/></div>
                </div>
                <div className="form-group"><label className="form-label">Note</label><textarea className="form-textarea" value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/></div>
              </>
            ) : (
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"10px 20px"}}>
                {[
                  ["Nome", paz.nome||"—"],
                  ["Cognome", paz.cognome||"—"],
                  ["Data nascita", paz.data_nascita ? new Date(paz.data_nascita).toLocaleDateString("it-IT") : "—"],
                  ["Telefono", paz.telefono||"—"],
                  ["Email", paz.email||"—"],
                  ["Ultima visita", paz.ultima_visita ? new Date(paz.ultima_visita).toLocaleDateString("it-IT") : "—"],
                ].map(([k,v])=>(
                  <div key={k}><div className="text-xs-muted" style={{marginBottom:3}}>{k}</div><div className="text-sm">{v}</div></div>
                ))}
                {paz.note && (
                  <div style={{gridColumn:"1/-1"}}>
                    <div className="text-xs-muted" style={{marginBottom:3}}>Note cliniche</div>
                    <div style={{fontSize:13,background:"#fffbf0",border:"1px solid #f0e4b0",borderRadius:6,padding:"7px 10px"}}>{paz.note}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIEPILOGO */}
        <div className="card">
          <div className="card-header"><span className="card-title">Riepilogo</span></div>
          <div className="card-body">
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              {[
                ["Lavori nel piano", piani.length, "c-blue"],
                ["Eseguiti", piani.filter(l=>l.stato==="eseguito").length, "c-green"],
                ["Da fare", piani.filter(l=>l.stato==="da_fare").length, "c-warn"],
                ["Preventivi", preventivi.length, "c-purple"],
              ].map(([l,v,c])=>(
                <div key={l} className={`stat ${c}`} style={{padding:"12px 14px"}}>
                  <div className="stat-label">{l}</div>
                  <div className="stat-val" style={{fontSize:22}}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{marginTop:14,paddingTop:12,borderTop:"1px solid var(--border)",display:"flex",justifyContent:"space-between",fontSize:13}}>
              <span className="text-muted">Valore piano</span>
              <strong>€{tot.toLocaleString("it")} (€{fatto.toLocaleString("it")} eseguiti)</strong>
            </div>
          </div>
        </div>
      </div>

      {/* ODONTOGRAMMA */}
      <div className="card" style={{marginBottom:16}}>
        <div className="card-header">
          <span className="card-title">Odontogramma</span>
          <div className="flex gap2">
            {odonto.lavori.some(l=>['da_eseguire','in_corso'].includes(l.stato)) && (
              <button className="btn btn-sm btn-secondary" onClick={generaPreventivoOdonto} disabled={saving}>
                <I n="file" s={12}/> Preventivo
              </button>
            )}
            {!formLav && (
              <button className="btn btn-sm btn-primary"
                onClick={()=>{setFormLav({prestazione_id:'',denti:denteSel?[String(denteSel)]:[],superfici:[],prezzo:'',note:'',alt_descrizione:null,alt_importo:null});setSpOdontAltOpen(false);setSpOdontAltQ('');setDenteSel(null);}}>
                <I n="plus" s={12}/> Aggiungi lavoro
              </button>
            )}
          </div>
        </div>

        {formLav && (
          <div style={{
            background: formLav.prestazione_id ? '#EFF6FF' : '#FFF7ED',
            borderBottom: `1px solid ${formLav.prestazione_id ? '#BFDBFE' : '#FED7AA'}`,
            padding:'7px 16px', fontSize:12,
            color: formLav.prestazione_id ? '#1D4ED8' : '#92400E',
            display:'flex', alignItems:'center', gap:7
          }}>
            <I n={formLav.prestazione_id ? 'mouse-pointer' : 'info'} s={13}/>
            {formLav.prestazione_id
              ? 'Clicca tutti i denti coinvolti nell\'odontogramma (clicca di nuovo per deselezionare)'
              : '① Seleziona prima la tipologia di lavoro → poi clicca i denti nell\'odontogramma'
            }
          </div>
        )}

        <div className="card-body">
          <OdontogrammaView
            dentiData={odonto.denti}
            lavoriData={odonto.lavori}
            onDenteClick={handleDenteClick}
            selezionati={selezionati}
          />

          {/* ── Pannello dente selezionato ── */}
          {denteSel && !formLav && (
            <div style={{marginTop:16,borderTop:'1px solid var(--border)',paddingTop:14}}>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
                <span style={{fontWeight:700,fontSize:15}}>Dente {denteSel}</span>
                <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>setDenteSel(null)}><I n="x" s={14}/></button>
              </div>

              <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:14}}>
                <label style={{fontSize:12,color:'var(--text3)',minWidth:36}}>Tipo</label>
                <select className="form-select" style={{flex:1,fontSize:12,maxWidth:260}}
                  value={odonto.denti[String(denteSel)]||'presente'}
                  onChange={e=>aggiornaTipoDente(denteSel,e.target.value)}>
                  <option value="presente">Presente (sano)</option>
                  <option value="estratto">Estratto</option>
                  <option value="impianto">Impianto</option>
                  <option value="corona">Corona protesica</option>
                  <option value="ponte_pilastro">Ponte — Pilastro</option>
                  <option value="ponte_pontico">Ponte — Pontico</option>
                  <option value="deciduo">Deciduo</option>
                </select>
              </div>

              {lavoriDente.length > 0 ? (
                <div style={{marginBottom:12}}>
                  {lavoriDente.map(l=>{
                    const sc = STATI_LAV.find(s=>s[0]===l.stato)||STATI_LAV[0];
                    const isEditL = editingLavoro===l.id;
                    return (
                      <div key={l.id} style={{marginBottom:6,padding:'8px 10px',background:'var(--surface)',borderRadius:7,border:'1px solid var(--border)'}}>
                        <div style={{display:'flex',alignItems:'center',gap:8}}>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{fontWeight:500,fontSize:13,display:'flex',alignItems:'center',gap:5}}>
                              {l.prestazione_nome||'Prestazione libera'}
                              {l.alt_descrizione && <span style={{fontSize:10,background:'#fef3c7',color:'#92400e',borderRadius:10,padding:'1px 6px',fontWeight:600}}>{ALT_BADGE[tipoAlt(l.alt_descrizione,l.alt_importo)]}</span>}
                            </div>
                            {(l.denti||[]).length>1 && <div style={{fontSize:11,color:'var(--text3)'}}>Denti: {l.denti.join(', ')}</div>}
                            {(l.superfici||[]).length>0 && <div style={{fontSize:11,color:'var(--text3)'}}>{l.superfici.join(' · ')}</div>}
                            {l.alt_descrizione && <div style={{fontSize:11,color:'#92400e',fontStyle:'italic'}}>↕ {altTesto(l.alt_descrizione,l.alt_importo,l.prezzo_concordato)} · {fmtRangeIt(...rangeVoce(l.prezzo_concordato,l.alt_descrizione,l.alt_importo))}</div>}
                            {l.note && !isEditL && <div style={{fontSize:11,color:'var(--text3)',fontStyle:'italic'}}>{l.note}</div>}
                          </div>
                          <select className="form-select" style={{fontSize:11,padding:'2px 6px',width:'auto',background:sc[3],borderColor:sc[2],color:sc[2]}}
                            value={l.stato} onChange={e=>aggiornaStatoLavoro(l.id,e.target.value)}>
                            {STATI_LAV.map(([k,,c,bg])=><option key={k} value={k} style={{background:bg,color:c}}>{k.replace('_',' ')}</option>)}
                          </select>
                          {!isEditL && l.prezzo_concordato && (
                            <span style={{fontWeight:600,fontSize:12,color:'var(--accent)',minWidth:50,textAlign:'right'}}>
                              €{Number(l.prezzo_concordato).toLocaleString('it')}
                            </span>
                          )}
                          {!isEditL && l.stato!=='concluso' && (
                            <button className="btn btn-ghost btn-icon btn-sm" title="Modifica" onClick={()=>{setEditingLavoro(l.id);setEditLavoroForm({prezzo:l.prezzo_concordato||'',note:l.note||''});}}><I n="edit" s={12}/></button>
                          )}
                          {l.stato!=='concluso' && (
                            <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>eliminaLavoroOdonto(l.id)}><I n="trash" s={12}/></button>
                          )}
                        </div>
                        {isEditL && (
                          <div style={{display:'flex',gap:6,alignItems:'center',marginTop:8,paddingTop:8,borderTop:'1px solid var(--border)'}}>
                            <input type="number" step="0.01" className="form-input" style={{width:90,fontSize:12,padding:'3px 7px'}} placeholder="Prezzo €" value={editLavoroForm.prezzo} onChange={e=>setEditLavoroForm(f=>({...f,prezzo:e.target.value}))}/>
                            <input className="form-input" style={{flex:1,fontSize:12,padding:'3px 7px'}} placeholder="Note" value={editLavoroForm.note} onChange={e=>setEditLavoroForm(f=>({...f,note:e.target.value}))}/>
                            <button className="btn btn-sm btn-primary" onClick={()=>salvaLavoroEdit(l.id)}><I n="check" s={11}/></button>
                            <button className="btn btn-sm btn-secondary" onClick={()=>setEditingLavoro(null)}><I n="x" s={11}/></button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p style={{fontSize:12,color:'var(--text3)',margin:'0 0 12px'}}>Nessun lavoro su questo dente</p>
              )}

              <button className="btn btn-sm btn-secondary"
                onClick={()=>setFormLav({prestazione_id:'',denti:[String(denteSel)],superfici:[],prezzo:'',note:''})}>
                <I n="plus" s={11}/> Aggiungi lavoro
              </button>
            </div>
          )}

          {/* ── Form nuovo lavoro (flusso: prestazione → denti → dettagli) ── */}
          {formLav && (
            <div style={{marginTop:16,borderTop:'2px solid #BFDBFE',paddingTop:14}}>
              <div style={{fontWeight:600,fontSize:14,color:'#1D4ED8',marginBottom:14}}>Nuovo lavoro</div>

              {/* STEP 1 — Tipologia di lavoro */}
              <div className="form-group mb3">
                <label className="form-label">① Tipologia di lavoro *</label>
                <div style={{position:'relative'}}>
                  <input className="form-input"
                    placeholder={listinoQ!==null?'Cerca prestazione…':'— Seleziona dal listino —'}
                    value={listinoQ!==null ? listinoQ : (prestoSelezionata?.descrizione||'')}
                    onFocus={()=>setListinoQ('')}
                    onChange={e=>setListinoQ(e.target.value)}
                    onBlur={()=>setTimeout(()=>setListinoQ(null),150)}
                    style={{cursor:'pointer'}}
                    autoFocus/>
                  {listinoQ!==null && (
                    <div style={{position:'absolute',zIndex:200,top:'100%',left:0,right:0,background:'white',border:'1px solid var(--border)',borderRadius:6,boxShadow:'0 4px 16px rgba(0,0,0,.14)',maxHeight:240,overflowY:'auto'}}>
                      {listinoFil.length===0
                        ? <div style={{padding:'8px 12px',color:'var(--text3)',fontSize:13}}>Nessuna corrispondenza</div>
                        : listinoFil.map(p=>(
                          <div key={p.id}
                            onMouseDown={()=>{
                              setFormLav(f=>({...f,prestazione_id:String(p.id),prezzo:String(p.prezzo),superfici:[],denti:f.denti}));
                              setListinoQ(null);
                            }}
                            style={{padding:'7px 12px',cursor:'pointer',fontSize:13,borderBottom:'1px solid var(--border)',background:String(p.id)===String(formLav.prestazione_id)?'#EFF6FF':'white'}}>
                            {p.categoria&&<span style={{fontSize:11,color:'var(--text3)',marginRight:4}}>[{p.categoria}]</span>}
                            <span style={{fontWeight: String(p.id)===String(formLav.prestazione_id)?700:400}}>{p.descrizione}</span>
                            <span style={{float:'right',color:'var(--text3)',fontSize:11}}>€{Number(p.prezzo).toLocaleString('it')}</span>
                          </div>
                        ))
                      }
                    </div>
                  )}
                </div>
                {prestoSelezionata?.richiede_superficie && (
                  <div style={{marginTop:5,fontSize:11,color:'var(--text3)'}}>Richiede selezione superfici</div>
                )}
              </div>

              {/* STEP 2 — Denti (attivato solo dopo aver scelto la prestazione) */}
              <div style={{marginBottom:12}}>
                <div style={{fontSize:11,fontWeight:600,color: formLav.prestazione_id?'var(--text2)':'var(--text3)',marginBottom:5}}>
                  ② {formLav.prestazione_id
                    ? 'Denti coinvolti (clicca sull\'odontogramma, anche più di uno)'
                    : 'Dente/i coinvolti — disponibile dopo la selezione della tipologia'
                  }
                </div>
                <div style={{display:'flex',gap:5,flexWrap:'wrap',minHeight:28,
                  opacity: formLav.prestazione_id ? 1 : 0.4,
                  pointerEvents: formLav.prestazione_id ? 'auto' : 'none',
                }}>
                  {formLav.denti.map(n=>(
                    <span key={n}
                      style={{background:'#DBEAFE',color:'#1E40AF',borderRadius:12,padding:'2px 10px',fontSize:12,fontWeight:700,cursor:'pointer',display:'flex',alignItems:'center',gap:4,border:'1px solid #93C5FD'}}
                      onClick={()=>setFormLav(f=>({...f,denti:f.denti.filter(d=>d!==n)}))}>
                      {n} <span style={{opacity:.5,fontSize:10}}>✕</span>
                    </span>
                  ))}
                  {!formLav.denti.length && (
                    <span style={{color:'var(--text3)',fontSize:12,fontStyle:'italic',padding:'3px 0'}}>
                      {formLav.prestazione_id ? 'Nessun dente selezionato — clicca sull\'odontogramma' : '—'}
                    </span>
                  )}
                </div>
                {formLav.prestazione_id && formLav.denti.length > 0 && (() => {
                  const unit = parseFloat(formLav.prezzo) || Number(prestoSelezionata?.prezzo) || 0;
                  const n = formLav.denti.length;
                  return (
                    <div style={{marginTop:6,fontSize:12,color:'var(--text2)'}}>
                      {n} {n===1?'dente selezionato':'denti selezionati'} × €{unit.toLocaleString('it')} = <strong>€{(unit*n).toLocaleString('it')}</strong>
                      {n>1 && <span style={{color:'var(--text3)'}}> — verrà creata una voce per ogni dente</span>}
                    </div>
                  );
                })()}
              </div>

              {/* STEP 3 — Superfici (solo se prestazione richiede superfici e dente selezionato) */}
              {prestoSelezionata?.richiede_superficie && formLav.denti.length > 0 && (
                <div className="form-group mb3">
                  <label className="form-label">③ Superfici interessate</label>
                  <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
                    {['mesiale','distale','vestibolare','palatale','linguale','occlusale','incisale'].map(s=>(
                      <label key={s} style={{display:'flex',alignItems:'center',gap:4,fontSize:12,cursor:'pointer'}}>
                        <input type="checkbox"
                          checked={formLav.superfici.includes(s)}
                          onChange={e=>setFormLav(f=>({...f,superfici:e.target.checked?[...f.superfici,s]:f.superfici.filter(x=>x!==s)}))}/>
                        {s.charAt(0).toUpperCase()+s.slice(1)}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Prezzo e note */}
              {formLav.prestazione_id && (
                <div className="form-row mb3">
                  <div className="form-group">
                    <label className="form-label">Prezzo €</label>
                    <input type="number" step="0.01" className="form-input"
                      value={formLav.prezzo}
                      onChange={e=>setFormLav(f=>({...f,prezzo:e.target.value}))}
                      placeholder={prestoSelezionata?.prezzo||'0.00'}/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Note</label>
                    <input className="form-input" value={formLav.note||''}
                      onChange={e=>setFormLav(f=>({...f,note:e.target.value}))}/>
                  </div>
                </div>
              )}

              {/* Tipo di lavoro — certo / solo se serve / alternativa / con supplemento */}
              {formLav.prestazione_id && (
                <IncertoPicker
                  prezzo={formLav.prezzo || prestoSelezionata?.prezzo}
                  prestazione={prestoSelezionata}
                  listino={listino}
                  altDescrizione={formLav.alt_descrizione}
                  altImporto={formLav.alt_importo}
                  onChange={(d,i)=>setFormLav(f=>({...f,alt_descrizione:d,alt_importo:i}))}/>
              )}
              <div style={{display:'flex',gap:8,alignItems:'center'}}>
                <button className="btn btn-sm btn-secondary" onClick={()=>setFormLav(null)}>Annulla</button>
                <button className="btn btn-sm btn-primary" onClick={aggiungiLavoroOdonto}
                  disabled={savingLav||!formLav.denti.length||!formLav.prestazione_id}>
                  <I n="check" s={11}/> Salva lavoro
                </button>
                {!formLav.prestazione_id && <span style={{fontSize:11,color:'var(--text3)'}}>Seleziona la tipologia per continuare</span>}
                {formLav.prestazione_id && !formLav.denti.length && <span style={{fontSize:11,color:'var(--text3)'}}>Clicca un dente sull'odontogramma</span>}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* TABS */}
      <div className="tabs">
        {[["piano","Piano di cura"],["preventivi","Preventivi"],["pacchetti","Pacchetti"],["anamnesi","Anamnesi"],["ricette","Prescrizioni"],["prescrizioni-lab","Prescrizioni Lab"],["comunicazioni","Comunicazioni esterne"],["parodontale","Parodontale"],["documenti","Documenti"],["consensi","Consensi"],["appuntamenti","Appuntamenti"]].map(([id,l])=>(
          <div key={id} className={`tab${tab===id?" active":""}`} onClick={()=>setTab(id)}>{l}</div>
        ))}
      </div>

      {/* PIANO DI CURA */}
      {tab==="piano" && (<>
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Piano di cura</div>
              <div className="text-xs-muted" style={{marginTop:3}}>€{fatto.toLocaleString("it")} eseguiti / {totMinP!==totMaxP ? `${fmtRangeIt(totMinP,totMaxP)} totali (con lavori incerti)` : `€${tot.toLocaleString("it")} totali`}</div>
            </div>
            <div className="flex gap2">
              <button className="btn btn-sm btn-ghost" onClick={stampaPianoDiCura} disabled={piani.length===0} title="Stampa piano di cura"><I n="printer" s={12}/> Stampa piano</button>
              <button className="btn btn-sm btn-secondary" onClick={generaPreventivo} disabled={saving||!piani.some(l=>l.stato==="da_fare")}><I n="file" s={12}/> Genera preventivo</button>
              <button className="btn btn-sm btn-primary" onClick={()=>setShowAddLav(true)}><I n="plus" s={12}/> Aggiungi</button>
            </div>
          </div>
          <div className="card-body">
            {piani.length===0 && <div className="empty">Nessun lavoro nel piano</div>}
            {piani.map(l=>(
              <div key={l.id} style={{borderBottom:"1px solid var(--line-soft)"}}>
                {/* riga principale */}
                <div className={`piano-item${l.stato==="eseguito"?" done":""}`} style={{borderBottom:"none"}}>
                  <div className={`piano-check${l.stato==="eseguito"?" done":" todo"}`} onClick={()=>togglePiano(l)}>
                    {l.stato==="eseguito" && <I n="check" s={11}/>}
                  </div>
                  {editingPiano===l.id ? (
                    <div style={{flex:1,display:'flex',gap:6,alignItems:'center'}}>
                      <input className="form-input" style={{flex:2,fontSize:12,padding:'3px 7px'}} value={editPianoForm.descrizione} onChange={e=>setEditPianoForm(f=>({...f,descrizione:e.target.value}))} autoFocus/>
                      <input type="number" className="form-input" style={{width:80,fontSize:12,padding:'3px 7px'}} value={editPianoForm.prezzo} onChange={e=>setEditPianoForm(f=>({...f,prezzo:e.target.value}))} placeholder="€"/>
                      <button className="btn btn-sm btn-primary" onClick={()=>salvaPianoEdit(l.id)}><I n="check" s={11}/></button>
                      <button className="btn btn-sm btn-secondary" onClick={()=>setEditingPiano(null)}><I n="x" s={11}/></button>
                    </div>
                  ) : (
                    <div style={{flex:1}}>
                      <div className="text-sm" style={{textDecoration:l.stato==="eseguito"?"line-through":"none"}}>
                        {l.descrizione}
                        {l.alt_descrizione && <span style={{marginLeft:6,fontSize:10,background:'#fef3c7',color:'#92400e',borderRadius:10,padding:'1px 6px',fontWeight:600}}>{ALT_BADGE[tipoAlt(l.alt_descrizione,l.alt_importo)]}</span>}
                      </div>
                      {l.alt_descrizione && <div style={{fontSize:11,color:'#92400e',fontStyle:'italic'}}>↕ {altTesto(l.alt_descrizione,l.alt_importo,l.prezzo)}</div>}
                      <div className="text-xs-muted">{l.medico_nome||"—"}{l.data_esecuzione?` · ${new Date(l.data_esecuzione).toLocaleDateString("it-IT")}`:""}</div>
                    </div>
                  )}
                  {editingPiano!==l.id && <div style={{fontWeight:600,fontSize:13,color:"var(--accent)",minWidth:55,textAlign:"right",whiteSpace:"nowrap"}}>
                    {l.alt_descrizione && l.stato!=="eseguito" ? fmtRangeIt(...rangeVoce(l.prezzo,l.alt_descrizione,l.alt_importo)) : `€${Number(l.prezzo).toLocaleString("it")}`}
                  </div>}
                  {editingPiano!==l.id && <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{setEditingPiano(l.id);setEditPianoForm({descrizione:l.descrizione,prezzo:String(l.prezzo)});}}><I n="edit" s={12}/></button>}
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>eliminaLavoro(l.id)}><I n="trash" s={13}/></button>
                  {editingPiano!==l.id && (
                    <button title="Step" onClick={()=>toggleSteps(l.id)}
                      style={{background:"none",border:"1px solid var(--line)",borderRadius:12,
                        padding:"1px 7px",fontSize:10,fontWeight:600,cursor:"pointer",flexShrink:0,
                        color: expandedPiani.has(l.id) ? "var(--accent)" : "var(--text3)",
                        borderColor: expandedPiani.has(l.id) ? "var(--accent)" : "var(--line)"}}>
                      {expandedPiani.has(l.id) ? "▼" : "▶"} {stepsMap[l.id]?.length > 0 ? stepsMap[l.id].length : "+"} step
                    </button>
                  )}
                </div>
                {/* step espansi */}
                {expandedPiani.has(l.id) && (
                  <div style={{background:"#F8FAFC",borderTop:"1px solid var(--line-soft)",padding:"6px 14px 6px 42px"}}>
                    {(stepsMap[l.id]||[]).map((s,i) => {
                      const ss = STEP_STATO[s.stato] || STEP_STATO.da_eseguire;
                      return (
                        <div key={s.id} style={{display:"flex",alignItems:"center",gap:7,padding:"4px 0",borderBottom:"1px solid var(--line-soft)"}}>
                          <span style={{fontSize:10,color:"var(--text3)",width:14,textAlign:"right",flexShrink:0}}>{i+1}.</span>
                          <span style={{padding:"1px 7px",borderRadius:20,fontSize:10,fontWeight:600,background:ss.bg,color:ss.color,flexShrink:0}}>{ss.label}</span>
                          <span style={{flex:1,fontSize:12}}>{s.nome}</span>
                          {s.data_esecuzione && <span style={{fontSize:10,color:"var(--text3)",flexShrink:0}}>{new Date(s.data_esecuzione).toLocaleDateString("it-IT")}</span>}
                          {s.stato==="da_eseguire" && <button className="btn btn-sm" style={{fontSize:10,padding:"1px 7px",background:"#FEF3C7",color:"#92400E",border:"1px solid #FDE68A",flexShrink:0}} onClick={()=>cambiaStatoStep(s.id,"in_corso",l.id)}>▶ Inizia</button>}
                          {s.stato==="in_corso"    && <button className="btn btn-sm" style={{fontSize:10,padding:"1px 7px",background:"#DCFCE7",color:"#15803D",border:"1px solid #BBF7D0",flexShrink:0}} onClick={()=>cambiaStatoStep(s.id,"concluso",l.id)}>✓ Fatto</button>}
                          {s.stato!=="concluso" && <button className="btn btn-ghost btn-icon" title="Prenota appuntamento per questo step" style={{width:18,height:18,padding:0,flexShrink:0,color:"var(--accent)"}} onClick={()=>apriAppDaStep(s)}><I n="calendar" s={10}/></button>}
                          <button className="btn btn-ghost btn-icon" style={{width:18,height:18,padding:0,flexShrink:0}} onClick={()=>eliminaStep(s.id,l.id)}><I n="trash" s={10}/></button>
                        </div>
                      );
                    })}
                    {addingStepFor===l.id ? (
                      <div style={{marginTop:6}}>
                        {newStepPrestId ? (
                          <div style={{display:"flex",gap:5,alignItems:"center",marginBottom:4}}>
                            <span style={{flex:1,fontSize:11,padding:"3px 7px",background:"var(--accent-l)",border:"1px solid var(--accent-m)",borderRadius:5,color:"var(--ink)"}}>{newStepPrestNome}</span>
                            <button className="btn btn-ghost btn-icon btn-sm" title="Rimuovi" onClick={()=>{setNewStepPrestId(null);setNewStepPrestNome('');setNewStepNome('');}}><I n="x" s={11}/></button>
                          </div>
                        ) : (
                          <div style={{position:"relative",marginBottom:4}}>
                            <input className="form-input" style={{fontSize:11,padding:"3px 7px",width:"100%"}}
                              placeholder="Cerca nel listino o scrivi nome…" autoFocus
                              value={newStepNome}
                              onChange={e=>setNewStepNome(e.target.value)}
                              onFocus={()=>setStepListinoFocus(true)}
                              onBlur={()=>setTimeout(()=>setStepListinoFocus(false),150)}
                              onKeyDown={e=>{ if(e.key==="Enter"&&!newStepPrestId) aggiungiStep(l.id); if(e.key==="Escape"){setAddingStepFor(null);setNewStepNome('');} }}/>
                            {stepListinoFocus && listino.length>0 && (
                              <div style={{position:"absolute",zIndex:400,top:"100%",left:0,right:0,background:"white",border:"1px solid var(--border)",borderRadius:6,boxShadow:"0 4px 16px rgba(0,0,0,.12)",maxHeight:160,overflowY:"auto"}}>
                                {listino.filter(p=>!newStepNome||p.descrizione.toLowerCase().includes(newStepNome.toLowerCase())).slice(0,20).map(p=>(
                                  <div key={p.id} onMouseDown={()=>{setNewStepPrestId(p.id);setNewStepPrestNome(p.descrizione);setNewStepNome(p.descrizione);setStepListinoFocus(false);}}
                                    style={{padding:"5px 10px",cursor:"pointer",fontSize:11,borderBottom:"1px solid var(--border)",display:"flex",justifyContent:"space-between"}}>
                                    <span style={{fontWeight:600}}>{p.descrizione}</span>
                                    <span style={{color:"var(--text3)",marginLeft:8}}>{p.durata_minuti||30} min</span>
                                  </div>
                                ))}
                                {listino.filter(p=>!newStepNome||p.descrizione.toLowerCase().includes(newStepNome.toLowerCase())).length===0 && (
                                  <div style={{padding:"8px 10px",fontSize:11,color:"var(--text3)"}}>Nessun risultato — verrà salvato come testo libero</div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                        <div style={{display:"flex",gap:5}}>
                          <button className="btn btn-primary btn-sm" style={{fontSize:11}} onClick={()=>aggiungiStep(l.id)}>OK</button>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{setAddingStepFor(null);setNewStepNome('');setNewStepPrestId(null);setNewStepPrestNome('');}}><I n="x" s={11}/></button>
                        </div>
                      </div>
                    ) : (
                      <button style={{marginTop:5,fontSize:11,color:"var(--accent)",background:"none",border:"none",cursor:"pointer",padding:0}} onClick={()=>setAddingStepFor(l.id)}>+ aggiungi step</button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{marginTop:16}}>
          <div className="card-header"><span className="card-title">Note di seduta</span></div>
          <div className="card-body">
            <div style={{display:'flex',gap:8,marginBottom:8,alignItems:'center',flexWrap:'wrap'}}>
              <input type="date" className="form-input" style={{width:140,flexShrink:0}} value={notaData} onChange={e=>setNotaData(e.target.value)}/>
              <select className="form-input" style={{flex:1,minWidth:140}} value={autorNota} onChange={e=>setAutorNota(e.target.value)}>
                <option value="">— Medico —</option>
                {mediciSP.map(m=><option key={m.id} value={`Dott. ${m.cognome} ${m.nome}`}>Dott. {m.cognome} {m.nome}</option>)}
              </select>
            </div>
            <div style={{display:'flex',gap:8,marginBottom:12,alignItems:'flex-start'}}>
              <textarea className="form-input" style={{flex:1,resize:'vertical',minHeight:60,fontFamily:'inherit'}}
                placeholder="Scrivi la nota di seduta…" value={nuovaNota}
                onChange={e=>setNuovaNota(e.target.value)}
                onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))salvaNotaSP();}}/>
              <button className="btn btn-primary btn-sm" style={{flexShrink:0,alignSelf:'flex-end'}}
                onClick={salvaNotaSP} disabled={!nuovaNota.trim()||savingNota}>
                <I n="plus" s={12}/> Aggiungi
              </button>
            </div>
            {pianoNote.length===0 ? (
              <div className="empty">Nessuna nota registrata</div>
            ) : pianoNote.map(n => (
              <div key={n.id} style={{display:'flex',gap:10,alignItems:'flex-start',padding:'8px 0',borderBottom:'1px solid var(--line-soft)'}}>
                <div style={{flexShrink:0,fontSize:11,fontWeight:600,color:'var(--accent)',paddingTop:2,minWidth:80}}>
                  {new Date(n.data.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT',{day:'numeric',month:'short',year:'numeric'})}
                </div>
                <div style={{flex:1,fontSize:12,whiteSpace:'pre-wrap',lineHeight:1.5}}>{n.testo}</div>
                {n.autore && <div style={{fontSize:10,color:'var(--text3)',flexShrink:0,paddingTop:2,whiteSpace:'nowrap'}}>{n.autore}</div>}
                <button className="btn btn-ghost btn-icon btn-sm" style={{color:'#DC2626',flexShrink:0}} onClick={()=>eliminaNotaSP(n.id)}>
                  <I n="trash" s={11}/>
                </button>
              </div>
            ))}
          </div>
        </div>
      </>)}

      {/* PREVENTIVI */}
      {tab==="preventivi" && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Preventivi</span>
            <div className="flex gap2">
              <button className="btn btn-sm btn-secondary" onClick={generaPreventivo} disabled={saving||!piani.some(l=>l.stato==="da_fare")}><I n="clipboard" s={12}/> Da piano</button>
              <button className="btn btn-sm btn-primary" onClick={()=>{
                const pianoSel={};
                piani.filter(p=>p.stato==='da_fare').forEach(p=>{pianoSel[p.id]={selected:true,importo:String(p.prezzo??''),alt_descrizione:p.alt_descrizione||null,alt_importo:p.alt_importo!=null?String(p.alt_importo):null};});
                setPrevListinoQ(''); setPrevListinoFocus(false);
                setNuovoPrev({opzioni:['A'],activeTab:'comune',pianoSel,voci:[]});
                setShowAddPrev(true);
              }}><I n="plus" s={12}/> Nuovo</button>
            </div>
          </div>
          <div className="card-body" style={{padding:0}}>
            {preventivi.length===0 && <div className="empty">Nessun preventivo</div>}
            {preventivi.map(pr=>{
              const opzioni = pr.opzioni || ['A'];
              const multiOp = opzioni.length > 1;
              const voci = pr.voci || [];
              const vociComuni = voci.filter(v=>!v.opzione);
              const opColors = {A:'#3b82f6',B:'#10b981',C:'#f59e0b',D:'#8b5cf6'};
              // Totale comune: somma min e max per gestire le alternative
              const totComuneMin = vociComuni.reduce((s,v)=>s+rangeVoce(v.importo,v.alt_descrizione,v.alt_importo)[0],0);
              const totComuneMax = vociComuni.reduce((s,v)=>s+rangeVoce(v.importo,v.alt_descrizione,v.alt_importo)[1],0);
              const hasAlt = vociComuni.some(v=>v.alt_descrizione);
              // Calcola min/max totale per opzione
              const totOpzione = (op) => {
                const opSpec = voci.filter(v=>v.opzione===op).reduce((s,v)=>s+Number(v.importo),0);
                return { min: totComuneMin+opSpec, max: totComuneMax+opSpec };
              };
              const fmtRange = ({min,max}) => fmtRangeIt(min,max);
              return (
                <div key={pr.id} style={{borderBottom:'1px solid var(--border)',padding:'12px 16px'}}>
                  <div style={{display:'flex',alignItems:'flex-start',gap:12}}>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',marginBottom:6}}>
                        <span style={{fontSize:12,color:'var(--text3)'}}>{new Date(pr.created_at).toLocaleDateString("it-IT")}</span>
                        {multiOp && opzioni.map(op=>(
                          <span key={op} style={{fontSize:11,fontWeight:700,padding:'2px 7px',borderRadius:4,
                            background: pr.opzione_accettata===op ? opColors[op]||'#3b82f6' : 'var(--surface2)',
                            color: pr.opzione_accettata===op ? '#fff' : 'var(--text2)',
                            border:`1.5px solid ${opColors[op]||'#3b82f6'}`}}>
                            Opz. {op}
                          </span>
                        ))}
                        {pr.opzione_accettata && (
                          <span style={{fontSize:11,color:'#16a34a',fontWeight:600}}>✓ Accettata Opzione {pr.opzione_accettata}</span>
                        )}
                      </div>
                      {/* Voci comuni — con alternativa se presente */}
                      {vociComuni.map((v,i)=>(
                        <div key={i} style={{marginBottom:2}}>
                          <div style={{fontSize:12,color:'var(--text2)'}}>
                            {i===0 && <span style={{fontSize:10,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.5px',marginRight:4}}>Comune:</span>}
                            {v.descrizione}
                            {v.alt_descrizione && (
                              <span style={{marginLeft:8,fontSize:11,color:'#92400e',fontStyle:'italic'}}>
                                ↕ {altTesto(v.alt_descrizione,v.alt_importo,v.importo)}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                      {/* Voci per opzione */}
                      {multiOp && opzioni.map(op=>{
                        const voceOp = voci.filter(v=>v.opzione===op);
                        if(!voceOp.length) return null;
                        return (
                          <div key={op} style={{fontSize:12,color:'var(--text2)',marginTop:2}}>
                            <span style={{fontSize:10,fontWeight:700,color:opColors[op]||'#3b82f6',textTransform:'uppercase',letterSpacing:'.5px'}}>Opz. {op}: </span>
                            {voceOp.map(v=>v.descrizione).join(' · ')}
                          </div>
                        );
                      })}
                      {/* Singola opzione — mostra voci extra (opzione A) */}
                      {!multiOp && voci.filter(v=>v.opzione).map((v,i)=>(
                        <div key={i} style={{fontSize:12,color:'var(--text2)'}}>
                          {v.descrizione}
                        </div>
                      ))}
                    </div>
                    <div style={{textAlign:'right',flexShrink:0,minWidth:140}}>
                      {multiOp ? (
                        <div style={{display:'flex',flexDirection:'column',gap:3,alignItems:'flex-end',marginBottom:4}}>
                          {opzioni.map(op=>{
                            const rng = totOpzione(op);
                            const isAcc = pr.opzione_accettata===op;
                            return (
                              <div key={op} style={{fontSize:13,display:'flex',alignItems:'center',gap:6}}>
                                <span style={{fontSize:10,fontWeight:700,color:isAcc?'#16a34a':(opColors[op]||'#3b82f6'),
                                  padding:'1px 6px',borderRadius:4,
                                  background:isAcc?'#dcfce7':`${opColors[op]||'#3b82f6'}18`}}>
                                  {isAcc?'✓ ':''}{op}
                                </span>
                                <span style={{fontWeight:700,fontSize:12}}>{fmtRange(rng)}</span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div style={{fontWeight:700,fontSize:14,marginBottom:4}}>
                          {fmtRange(totOpzione(opzioni[0]))}
                        </div>
                      )}
                      <select className="form-select" style={{width:"auto",fontSize:11.5,padding:"3px 7px"}} value={pr.stato} onChange={e=>aggiornaStatoPrev(pr.id,e.target.value)}>
                        <option value="in_attesa">In attesa</option>
                        <option value="accettato">Accettato</option>
                        <option value="rifiutato">Rifiutato</option>
                      </select>
                    </div>
                    <div style={{display:'flex',flexDirection:'column',gap:4,flexShrink:0}}>
                      <button className="btn btn-ghost btn-sm" onClick={()=>stampaPreventivo(pr)} title="Stampa"><I n="file" s={12}/></button>
                      <button className="btn btn-ghost btn-icon btn-sm" title="Elimina" onClick={()=>eliminaPreventivo(pr.id)}><I n="trash" s={12}/></button>
                    </div>
                  </div>
                  {/* Bottoni accetta opzione */}
                  {multiOp && !pr.opzione_accettata && (
                    <div style={{display:'flex',gap:6,marginTop:8,paddingTop:8,borderTop:'1px dashed var(--border)'}}>
                      <span style={{fontSize:11,color:'var(--text3)',alignSelf:'center'}}>Paziente accetta:</span>
                      {opzioni.map(op=>(
                        <button key={op} className="btn btn-sm" style={{fontSize:11,padding:'3px 10px',
                          background:opColors[op]||'#3b82f6',color:'#fff',border:'none'}}
                          onClick={()=>accettaOpzione(pr.id,op)}>
                          Opzione {op}
                        </button>
                      ))}
                    </div>
                  )}
                  {multiOp && pr.opzione_accettata && (
                    <div style={{display:'flex',gap:6,marginTop:6}}>
                      <button className="btn btn-ghost btn-sm" style={{fontSize:11,color:'var(--text3)'}}
                        onClick={()=>accettaOpzione(pr.id,null)}>
                        Annulla accettazione
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PACCHETTI */}
      {tab==="pacchetti" && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Pacchetti</span>
            <button className="btn btn-sm btn-primary" onClick={()=>{
              setFormPacchetto({pacchetto_id:'',importo:'',data_vendita:new Date().toISOString().slice(0,10),data_scadenza:''});
              setShowAddPacchetto(true);
            }}><I n="plus" s={12}/> Assegna pacchetto</button>
          </div>
          {showAddPacchetto && (
            <div style={{padding:'16px',borderBottom:'1px solid var(--border)',background:'var(--surface2)'}}>
              <div style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'flex-end'}}>
                <div className="form-group" style={{flex:2,minWidth:180}}>
                  <label className="form-label">Pacchetto</label>
                  <select className="form-input" value={formPacchetto.pacchetto_id}
                    onChange={e=>{
                      const pk=pacchettiListino.find(p=>String(p.id)===e.target.value);
                      setFormPacchetto(f=>({...f,pacchetto_id:e.target.value,importo:pk?String(pk.prezzo):''}));
                    }}>
                    <option value="">— Seleziona —</option>
                    {pacchettiListino.map(pk=><option key={pk.id} value={pk.id}>{pk.nome} — €{Number(pk.prezzo).toFixed(2)}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{width:110}}>
                  <label className="form-label">Importo €</label>
                  <input type="number" className="form-input" value={formPacchetto.importo}
                    onChange={e=>setFormPacchetto(f=>({...f,importo:e.target.value}))} placeholder="0.00"/>
                </div>
                <div className="form-group" style={{width:140}}>
                  <label className="form-label">Data sottoscrizione</label>
                  <input type="date" className="form-input" value={formPacchetto.data_vendita}
                    onChange={e=>setFormPacchetto(f=>({...f,data_vendita:e.target.value}))}/>
                </div>
                <div className="form-group" style={{width:140}}>
                  <label className="form-label">Scadenza (opz.)</label>
                  <input type="date" className="form-input" value={formPacchetto.data_scadenza}
                    onChange={e=>setFormPacchetto(f=>({...f,data_scadenza:e.target.value}))}/>
                </div>
                <div style={{display:'flex',gap:6,paddingBottom:1}}>
                  <button className="btn btn-secondary btn-sm" onClick={()=>setShowAddPacchetto(false)}>Annulla</button>
                  <button className="btn btn-primary btn-sm" onClick={assegnaPacchetto}
                    disabled={savingPacchetto||!formPacchetto.pacchetto_id||!formPacchetto.importo}>
                    <I n="check" s={12}/> Salva
                  </button>
                </div>
              </div>
            </div>
          )}
          <div className="card-body" style={{padding:0}}>
            {pacchettiPaz.length===0 && <div className="empty">Nessun pacchetto assegnato</div>}
            {pacchettiPaz.map(pp=>{
              const colore = pp.colore||'#2B5741';
              const dataVendita = pp.data_vendita?new Date(pp.data_vendita.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT'):'—';
              const dataScad = pp.data_scadenza?new Date(pp.data_scadenza.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT'):'—';
              const prestazioni = (pp.prestazioni||[]).filter(Boolean);
              const completate = pp.prestazioni_completate || [];
              const nCompletate = prestazioni.filter(p=>completate.includes(p)).length;
              const tutteCompletate = prestazioni.length>0 && nCompletate===prestazioni.length;
              return (
                <div key={pp.id} style={{borderBottom:'1px solid var(--border)',padding:'14px 16px'}}>
                  <div style={{display:'flex',alignItems:'flex-start',gap:12}}>
                    <div style={{width:5,borderRadius:4,alignSelf:'stretch',background:colore,flexShrink:0}}/>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4,flexWrap:'wrap'}}>
                        <span style={{fontWeight:700,fontSize:15}}>{pp.pacchetto_nome}</span>
                        <span style={{fontSize:11,padding:'2px 8px',borderRadius:10,fontWeight:600,
                          background:pp.stato==='attivo'?'#dcfce7':pp.stato==='scaduto'?'#fee2e2':'#fef9c3',
                          color:pp.stato==='attivo'?'#16a34a':pp.stato==='scaduto'?'#dc2626':'#854d0e'}}>
                          {pp.stato==='attivo'?'Attivo':pp.stato==='scaduto'?'Scaduto':'Sospeso'}
                        </span>
                        {prestazioni.length>0 && (
                          <span style={{fontSize:11,padding:'2px 8px',borderRadius:10,fontWeight:600,
                            background:tutteCompletate?'#dcfce7':'var(--surface2)',
                            color:tutteCompletate?'#16a34a':'var(--text2)'}}>
                            {nCompletate}/{prestazioni.length} completate
                          </span>
                        )}
                      </div>
                      {pp.pacchetto_desc && <div style={{fontSize:12,color:'var(--text3)',marginBottom:6}}>{pp.pacchetto_desc}</div>}
                      <div style={{display:'flex',gap:16,flexWrap:'wrap',fontSize:12,color:'var(--text2)',marginBottom:prestazioni.length?10:0}}>
                        <span>Sottoscritto: <strong>{dataVendita}</strong></span>
                        <span>Scadenza: <strong>{dataScad}</strong></span>
                        <span>Importo: <strong style={{color:colore}}>€{Number(pp.importo).toFixed(2)}</strong></span>
                        {pp.rate && <span>Rate: <strong>{pp.rate} × €{Number(pp.prezzo_mensile||pp.importo/pp.rate).toFixed(2)}</strong></span>}
                      </div>
                      {/* Prestazioni con checkbox */}
                      {prestazioni.length>0 && (
                        <div style={{borderTop:'1px solid var(--border)',paddingTop:10}}>
                          {prestazioni.map((p,i)=>{
                            const done = completate.includes(p);
                            return (
                              <label key={i} style={{display:'flex',alignItems:'center',gap:10,padding:'7px 10px',
                                borderRadius:6,cursor:'pointer',marginBottom:4,
                                background:done?'#f0fdf4':'var(--surface2)',
                                border:`1px solid ${done?'#bbf7d0':'var(--border)'}`,
                                transition:'all .15s'}}
                                onClick={()=>togglePrestazioneCompletata(pp,p)}>
                                <div style={{width:20,height:20,borderRadius:4,flexShrink:0,
                                  border:`2px solid ${done?colore:'var(--border)'}`,
                                  background:done?colore:'transparent',
                                  display:'flex',alignItems:'center',justifyContent:'center',transition:'all .15s'}}>
                                  {done && <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                    <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                  </svg>}
                                </div>
                                <span style={{fontSize:13,flex:1,
                                  color:done?'#15803d':'var(--ink)',
                                  textDecoration:done?'line-through':'none',
                                  opacity:done?.8:1}}>
                                  {p}
                                </span>
                                {done && <span style={{fontSize:10,color:'#16a34a',fontWeight:600,flexShrink:0}}>✓ Eseguita</span>}
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    <div style={{display:'flex',flexDirection:'column',gap:4,flexShrink:0}}>
                      <button className="btn btn-ghost btn-sm" onClick={()=>stampaPacchetto(pp)} title="Stampa recap"><I n="file" s={12}/> Stampa</button>
                      <button className="btn btn-ghost btn-icon btn-sm" style={{color:'#dc2626'}} onClick={()=>rimuoviPacchetto(pp.id)} title="Rimuovi"><I n="trash" s={12}/></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ANAMNESI */}
      {tab==="anamnesi" && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Anamnesi medica</span>
            {anamnesEdit
              ? <div className="flex gap2">
                  <button className="btn btn-sm btn-secondary" onClick={()=>{setAnamnesEdit(false);setAnamnesiFm(anamnesi);}}>Annulla</button>
                  <button className="btn btn-sm btn-primary" onClick={salvaAnamnesi} disabled={savingAn}><I n="check" s={12}/> Salva</button>
                </div>
              : <button className="btn btn-sm btn-secondary" onClick={()=>setAnamnesEdit(true)}><I n="edit" s={12}/> Modifica</button>
            }
          </div>
          <div className="card-body">
            {anamnesEdit ? (
              <>
                <div className="form-row mb3">
                  <div className="form-group">
                    <label className="form-label">Farmaci abituali</label>
                    <textarea className="form-textarea" rows={2} value={anamnesiFm.farmaci||''} onChange={e=>setAnamnesiFm(f=>({...f,farmaci:e.target.value}))} placeholder="es. Aspirina 100mg, Metformina…"/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Allergie note</label>
                    <textarea className="form-textarea" rows={2} value={anamnesiFm.allergie||''} onChange={e=>setAnamnesiFm(f=>({...f,allergie:e.target.value}))} placeholder="es. Penicillina, Lattice…"/>
                  </div>
                </div>
                <div className="form-row mb3">
                  <div className="form-group">
                    <label className="form-label">Patologie sistemiche</label>
                    <textarea className="form-textarea" rows={2} value={anamnesiFm.patologie||''} onChange={e=>setAnamnesiFm(f=>({...f,patologie:e.target.value}))} placeholder="es. Ipertensione, Diabete tipo 2…"/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Pressione arteriosa</label>
                    <input className="form-input" value={anamnesiFm.pressione||''} onChange={e=>setAnamnesiFm(f=>({...f,pressione:e.target.value}))} placeholder="es. 130/85"/>
                  </div>
                </div>
                <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10,marginBottom:14}}>
                  {[['fumo','Fumatore/trice'],['alcol','Alcol frequente'],['diabete','Diabete'],['cardiopatie','Cardiopatie / protesi valvolari'],['anticoagulanti','Anticoagulanti'],['gravidanza','In gravidanza'],['bruxismo','Bruxismo']].map(([k,lbl])=>(
                    <label key={k} style={{display:'flex',alignItems:'center',gap:7,fontSize:13,cursor:'pointer',userSelect:'none',padding:'7px 10px',borderRadius:6,border:`1.5px solid ${anamnesiFm[k]?'var(--accent-m)':'var(--border)'}`,background:anamnesiFm[k]?'var(--accent-l)':''}}>
                      <input type="checkbox" checked={!!anamnesiFm[k]} onChange={e=>setAnamnesiFm(f=>({...f,[k]:e.target.checked}))} style={{width:15,height:15,cursor:'pointer'}}/>
                      {lbl}
                    </label>
                  ))}
                </div>
                <div className="form-group">
                  <label className="form-label">Note anamnestiche</label>
                  <textarea className="form-textarea" rows={3} value={anamnesiFm.note||''} onChange={e=>setAnamnesiFm(f=>({...f,note:e.target.value}))} placeholder="Ulteriori informazioni cliniche rilevanti…"/>
                </div>
              </>
            ) : (
              <div>
                {!anamnesi.farmaci && !anamnesi.allergie && !anamnesi.patologie && !Object.keys(anamnesi).some(k=>['fumo','alcol','diabete','cardiopatie','anticoagulanti','gravidanza','bruxismo'].includes(k)&&anamnesi[k]) && !anamnesi.note ? (
                  <div className="empty" style={{padding:'24px 0',textAlign:'center',color:'var(--text3)',fontSize:13}}>Anamnesi non ancora compilata — clicca Modifica</div>
                ) : (
                  <>
                    {[['farmaci','Farmaci abituali'],['allergie','Allergie'],['patologie','Patologie sistemiche'],['pressione','Pressione arteriosa'],['note','Note']].map(([k,lbl])=>
                      anamnesi[k] ? (
                        <div key={k} style={{marginBottom:10}}>
                          <div style={{fontSize:11,fontWeight:600,textTransform:'uppercase',letterSpacing:'.5px',color:'var(--text3)',marginBottom:3}}>{lbl}</div>
                          <div style={{fontSize:13,padding:'7px 10px',background:'var(--surface2)',borderRadius:6}}>{anamnesi[k]}</div>
                        </div>
                      ) : null
                    )}
                    <div style={{display:'flex',flexWrap:'wrap',gap:7,marginTop:8}}>
                      {[['fumo','Fumatore/trice'],['alcol','Alcol frequente'],['diabete','Diabete'],['cardiopatie','Cardiopatie'],['anticoagulanti','Anticoagulanti'],['gravidanza','Gravidanza'],['bruxismo','Bruxismo']].map(([k,lbl])=>
                        anamnesi[k] ? <span key={k} className="badge bg-orange">{lbl}</span> : null
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRESCRIZIONI */}
      {tab==="ricette" && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Prescrizioni mediche</span>
            <button className="btn btn-primary btn-sm" onClick={()=>{setShowNewRx(true);setRxSearchSP('');setFormRx({medico_nome:'',testo:'',data:new Date().toISOString().slice(0,10)});}}>
              <I n="plus" s={12}/> Nuova prescrizione
            </button>
          </div>
          <div className="card-body" style={{padding:0}}>
            {ricette.length===0 && !showNewRx && (
              <div className="empty" style={{padding:'28px 0'}}>Nessuna prescrizione per questo paziente</div>
            )}
            {showNewRx && (
              <div style={{padding:'16px 20px',background:'#F0F9FF',borderBottom:'1px solid #BAE6FD'}}>
                <div style={{fontWeight:700,fontSize:14,marginBottom:12}}>Nuova prescrizione</div>
                {/* Template picker */}
                {prescTemplateSP.length > 0 && (
                  <div className="form-group mb3">
                    <label className="form-label">Scegli da template</label>
                    <div style={{border:'1px solid var(--border)',borderRadius:7,overflow:'hidden',background:'#fff'}}>
                      <input className="form-input" style={{border:'none',borderRadius:0,borderBottom:'1px solid var(--border)',fontSize:12}}
                        placeholder="Filtra per nome o categoria…" value={rxSearchSP} onChange={e=>setRxSearchSP(e.target.value)}/>
                      <div style={{maxHeight:180,overflowY:'auto'}}>
                        {['antibiotici','farmaci','esami','analisi','personalizzata'].flatMap(cat=>{
                          const items = prescTemplateSP.filter(t=>t.categoria===cat&&(!rxSearchSP||t.titolo.toLowerCase().includes(rxSearchSP.toLowerCase())||cat.includes(rxSearchSP.toLowerCase())));
                          if(!items.length) return [];
                          return [
                            <div key={'h'+cat} style={{padding:'3px 10px',fontSize:10,fontWeight:700,textTransform:'uppercase',color:'var(--text3)',background:'var(--surface2)',letterSpacing:'.5px'}}>{cat}</div>,
                            ...items.map(t=>(
                              <div key={t.id} style={{display:'flex',alignItems:'center',gap:6,padding:'8px 12px',cursor:'pointer',fontSize:13,borderBottom:'1px solid var(--border)'}}>
                                <span style={{flex:1}} onMouseDown={()=>{setFormRx(f=>({...f,testo:f.testo?(f.testo.endsWith('\n')?f.testo+t.testo:f.testo+'\n'+t.testo):t.testo}));setRxSearchSP('');}}>{t.titolo}</span>
                                {t.is_custom&&<span style={{fontSize:11,color:'var(--accent)',fontWeight:600,flexShrink:0}}>★ mia</span>}
                                {t.is_custom&&<span style={{cursor:'pointer',color:'var(--text3)',fontSize:14,lineHeight:1,padding:'0 3px'}} onMouseDown={e=>{e.preventDefault();eliminaTemplateSP(t.id);}}>×</span>}
                              </div>
                            ))
                          ];
                        })}
                      </div>
                    </div>
                  </div>
                )}
                <div className="form-row mb3">
                  <div className="form-group">
                    <label className="form-label">Medico prescrittore</label>
                    <select className="form-input" value={formRx.medico_nome} onChange={e=>setFormRx(f=>({...f,medico_nome:e.target.value}))}>
                      <option value="">— Seleziona medico —</option>
                      {mediciSP.map(m=><option key={m.id} value={`Dott. ${m.cognome} ${m.nome}`}>Dott. {m.cognome} {m.nome}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Data</label>
                    <input type="date" className="form-input" value={formRx.data} onChange={e=>setFormRx(f=>({...f,data:e.target.value}))}/>
                  </div>
                </div>
                <div className="form-group mb2">
                  <div className="form-label">Farmaci prescritti *</div>
                  <textarea className="form-textarea" rows={5} value={formRx.testo}
                    onChange={e=>setFormRx(f=>({...f,testo:e.target.value}))}
                    placeholder={"es. Augmentin 875mg — 1 cp × 2/die × 7gg\nes. Brufen 600mg — 1 cp ogni 8h al bisogno\n(premi Invio per aggiungere un farmaco)"}/>
                  <button type="button" className="btn btn-ghost btn-sm" style={{fontSize:11,marginTop:4}}
                    onMouseDown={e=>{e.preventDefault(); setFormRx(f=>({...f,testo:f.testo+(f.testo&&!f.testo.endsWith('\n')?'\n':'')}));}}>
                    <I n="plus" s={10}/> Aggiungi riga farmaco
                  </button>
                </div>
                {/* Salva come preferita */}
                <label style={{display:'flex',alignItems:'center',gap:7,cursor:'pointer',fontSize:13,marginBottom:salvaPreferitaSP?8:12}}>
                  <input type="checkbox" checked={salvaPreferitaSP} onChange={e=>setSalvaPreferitaSP(e.target.checked)} style={{width:14,height:14}}/>
                  Salva come template personale
                </label>
                {salvaPreferitaSP && (
                  <input className="form-input mb3" style={{fontSize:13}} placeholder="Nome template (es. Augmentin post-estrazione)"
                    value={rxTitoloCustomSP} onChange={e=>setRxTitoloCustomSP(e.target.value)}/>
                )}
                <div className="flex gap2">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={()=>{setShowNewRx(false);setFormRx({medico_nome:'',testo:'',data:''});setSalvaPreferitaSP(false);setRxTitoloCustomSP('');setRxSearchSP('');}}>Annulla</button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={salvaRicetta} disabled={savingRx||!formRx.testo.trim()}>
                    <I n="check" s={11}/> {savingRx?'Salvo…':'Salva'}
                  </button>
                </div>
              </div>
            )}
            {ricette.map(rx => (
              <div key={rx.id} style={{display:'flex',alignItems:'flex-start',gap:12,padding:'12px 20px',borderBottom:'1px solid var(--border)'}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:12,color:'var(--text3)',marginBottom:3}}>
                    {new Date(rx.data).toLocaleDateString('it-IT')}
                    {rx.medico_nome && <span style={{marginLeft:8,fontWeight:600,color:'var(--text2)'}}>{rx.medico_nome}</span>}
                  </div>
                  <div style={{fontSize:13,whiteSpace:'pre-wrap',maxHeight:60,overflow:'hidden',textOverflow:'ellipsis',WebkitLineClamp:3,display:'-webkit-box',WebkitBoxOrient:'vertical'}}>{rx.testo}</div>
                </div>
                <div style={{display:'flex',gap:4,flexShrink:0}}>
                  <button className="btn btn-primary btn-sm" onClick={()=>stampaRicetta(rx)} title="Stampa ricetta"><I n="file" s={12}/> Stampa</button>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>eliminaRicetta(rx.id)} title="Elimina"><I n="trash" s={12}/></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab==="comunicazioni" && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Comunicazioni esterne</span>
            <button className="btn btn-primary btn-sm" onClick={()=>{setShowNewComm(true);setErrComm('');setFormComm({mittente:'',destinatario:'',specialita:'',oggetto:'',testo:'',data:new Date().toISOString().slice(0,10)});}}>
              <I n="plus" s={12}/> Nuova comunicazione
            </button>
          </div>
          <div className="card-body" style={{padding:0}}>
            {comunicazioni.length===0 && !showNewComm && (
              <div className="empty" style={{padding:'28px 0'}}>Nessuna comunicazione esterna per questo paziente</div>
            )}
            {showNewComm && (
              <div style={{padding:'16px 20px',background:'#F0FDF4',borderBottom:'1px solid #BBF7D0'}}>
                <div style={{fontWeight:700,fontSize:14,marginBottom:12}}>Nuova comunicazione esterna</div>
                <div className="form-row mb3">
                  <div className="form-group">
                    <label className="form-label">Mittente (medico)</label>
                    <select className="form-input" value={formComm.mittente} onChange={e=>setFormComm(f=>({...f,mittente:e.target.value}))}>
                      <option value="">— Seleziona medico —</option>
                      {mediciSP.map(m=><option key={m.id} value={`Dott. ${m.cognome} ${m.nome}`}>Dott. {m.cognome} {m.nome}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Data</label>
                    <input type="date" className="form-input" value={formComm.data} onChange={e=>setFormComm(f=>({...f,data:e.target.value}))}/>
                  </div>
                </div>
                <div className="form-row mb3">
                  <div className="form-group">
                    <label className="form-label">Destinatario</label>
                    <input className="form-input" placeholder="Es. Dott. Rossi Mario" value={formComm.destinatario} onChange={e=>setFormComm(f=>({...f,destinatario:e.target.value}))}/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Specialità</label>
                    <input className="form-input" placeholder="Es. Oncologo, Medico di base…" value={formComm.specialita} onChange={e=>setFormComm(f=>({...f,specialita:e.target.value}))}/>
                  </div>
                </div>
                <div className="form-group mb3">
                  <label className="form-label">Oggetto</label>
                  <input className="form-input" placeholder="Es. Richiesta visita, Aggiornamento clinico…" value={formComm.oggetto} onChange={e=>setFormComm(f=>({...f,oggetto:e.target.value}))}/>
                </div>
                <div className="form-group mb3">
                  <label className="form-label">Testo della comunicazione *</label>
                  <textarea className="form-textarea" rows={6} value={formComm.testo}
                    onChange={e=>setFormComm(f=>({...f,testo:e.target.value}))}
                    placeholder="Gentile collega,&#10;con la presente Le scrivo riguardo alla paziente in oggetto…"/>
                </div>
                {errComm && <div style={{color:'#dc2626',background:'#fef2f2',border:'1px solid #fca5a5',borderRadius:5,padding:'8px 12px',fontSize:13,marginBottom:10}}>{errComm}</div>}
                <div className="flex gap2">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={()=>{setShowNewComm(false);setFormComm({mittente:'',destinatario:'',specialita:'',oggetto:'',testo:'',data:''});setErrComm('');}}>Annulla</button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={salvaComunicazione} disabled={savingComm}>
                    <I n="check" s={11}/> {savingComm?'Salvo…':'Salva'}
                  </button>
                </div>
              </div>
            )}
            {errComm && !showNewComm && <div style={{color:'#dc2626',background:'#fef2f2',border:'1px solid #fca5a5',borderRadius:5,padding:'8px 12px',fontSize:13,margin:'8px 16px'}}>{errComm}</div>}
            {comunicazioni.map(comm => (
              <div key={comm.id} style={{display:'flex',alignItems:'flex-start',gap:12,padding:'12px 20px',borderBottom:'1px solid var(--border)'}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:12,color:'var(--text3)',marginBottom:3}}>
                    {new Date(comm.data).toLocaleDateString('it-IT')}
                    {comm.mittente && <span style={{marginLeft:8,fontWeight:600,color:'var(--text2)'}}>{comm.mittente}</span>}
                    {comm.specialita && <span style={{marginLeft:8,fontSize:11,background:'var(--surface2)',borderRadius:4,padding:'1px 6px',color:'var(--text2)'}}>{comm.specialita}</span>}
                  </div>
                  <div style={{fontWeight:600,fontSize:13,marginBottom:2}}>
                    A: {comm.destinatario}
                    {comm.oggetto && <span style={{fontWeight:400,color:'var(--text2)',marginLeft:8}}>— {comm.oggetto}</span>}
                  </div>
                  <div style={{fontSize:13,color:'var(--text2)',whiteSpace:'pre-wrap',maxHeight:60,overflow:'hidden',textOverflow:'ellipsis',WebkitLineClamp:3,display:'-webkit-box',WebkitBoxOrient:'vertical'}}>{comm.testo}</div>
                </div>
                <div style={{display:'flex',gap:4,flexShrink:0}}>
                  <button className="btn btn-primary btn-sm" onClick={()=>stampaComunicazione(comm)} title="Stampa"><I n="file" s={12}/> Stampa</button>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>eliminaComunicazione(comm.id)} title="Elimina"><I n="trash" s={12}/></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal opzioni stampa preventivo */}
      {/* MODAL — Aggiungi lavoro */}
      {showAddLav && (
        <div className="overlay"><div className="modal">
          <div className="modal-header"><div className="modal-title">Aggiungi lavoro</div><button className="btn btn-ghost btn-icon" onClick={()=>{setShowAddLav(false);setLavListinoSearch('');setLav({descrizione:"",prezzo:"",medico_nome:"",prestazione_id:null,quantita:1});}}><I n="x"/></button></div>
          <div className="modal-body">
            {/* ricerca dal listino */}
            <div className="form-group" style={{position:'relative'}}>
              <label className="form-label">Cerca nel listino (opzionale)</label>
              <input className="form-input" value={lavListinoSearch}
                onChange={e=>{setLavListinoSearch(e.target.value);if(!e.target.value)setLav(v=>({...v,prestazione_id:null}));}}
                onFocus={()=>setLavListinoFocus(true)}
                onBlur={()=>setTimeout(()=>setLavListinoFocus(false),150)}
                placeholder="Cerca prestazione…" autoFocus/>
              {lavListinoFocus && listino.length>0 && (
                <div style={{position:'absolute',zIndex:300,top:'100%',left:0,right:0,background:'white',
                  border:'1px solid var(--border)',borderRadius:6,boxShadow:'0 4px 16px rgba(0,0,0,.12)',maxHeight:200,overflowY:'auto'}}>
                  {listino.filter(l=>!lavListinoSearch||l.descrizione.toLowerCase().includes(lavListinoSearch.toLowerCase())).slice(0,25).map(l=>(
                    <div key={l.id} onMouseDown={()=>{
                      setLavListinoSearch(l.descrizione);
                      setLav(v=>({...v,descrizione:l.descrizione,prezzo:String(l.prezzo||''),prestazione_id:l.id}));
                      setLavListinoFocus(false);
                    }} style={{padding:'6px 10px',cursor:'pointer',fontSize:13,borderBottom:'1px solid var(--border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                      <span><strong>{l.descrizione}</strong>{l.categoria&&<span style={{color:'var(--text3)',marginLeft:6,fontSize:11}}>{l.categoria}</span>}</span>
                      {l.prezzo>0&&<span style={{color:'var(--accent)',fontSize:12,flexShrink:0,marginLeft:8}}>€{l.prezzo}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="form-group"><label className="form-label">Descrizione *</label><input className="form-input" value={lav.descrizione} onChange={e=>setLav({...lav,descrizione:e.target.value})} placeholder="Es. Otturazione 2.6…"/></div>
            <div className="form-row3">
              <div className="form-group"><label className="form-label">Prezzo €</label><input type="number" className="form-input" value={lav.prezzo} onChange={e=>setLav({...lav,prezzo:e.target.value})}/></div>
              <div className="form-group"><label className="form-label">Quantità</label><input type="number" min="1" step="1" className="form-input" value={lav.quantita} onChange={e=>setLav({...lav,quantita:e.target.value})}/></div>
              <div className="form-group"><label className="form-label">Medico</label>
                <select className="form-input" value={lav.medico_nome} onChange={e=>setLav({...lav,medico_nome:e.target.value})}>
                  <option value="">— Seleziona —</option>
                  {mediciSP.map(m=><option key={m.id} value={`Dott. ${m.cognome} ${m.nome}`}>Dott. {m.cognome} {m.nome}</option>)}
                </select>
              </div>
            </div>
            <IncertoPicker
              prezzo={lav.prezzo}
              prestazione={listino.find(l=>String(l.id)===String(lav.prestazione_id))}
              listino={listino}
              altDescrizione={lav.alt_descrizione}
              altImporto={lav.alt_importo}
              onChange={(d,i)=>setLav(v=>({...v,alt_descrizione:d,alt_importo:i}))}/>
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={()=>{setShowAddLav(false);setLavListinoSearch('');setLav({descrizione:"",prezzo:"",medico_nome:"",prestazione_id:null,quantita:1});}}>Annulla</button>
            <button className="btn btn-primary" onClick={aggiungiLavoro} disabled={saving||!lav.descrizione}><I n="check" s={13}/> Aggiungi</button>
          </div>
        </div></div>
      )}

      {/* CARTELLA PARODONTALE */}
      {tab==="parodontale" && (
        <CartellaParodontaleSection pazienteId={pazienteId} paz={paz} />
      )}

      {/* PRESCRIZIONI LAB */}
      {tab==="prescrizioni-lab" && (
        <div>
          <div className="card">
            <div className="card-header">
              <span className="card-title">Prescrizioni dispositivi medici</span>
              <button className="btn btn-sm btn-primary" onClick={()=>setShowNuovaPrescSP(true)}>
                <I n="plus" s={12}/> Nuova prescrizione
              </button>
            </div>
            <div className="card-body" style={{padding:0}}>
              {prescLabSP.length === 0 ? (
                <div className="empty">Nessuna prescrizione laboratorio</div>
              ) : (
                <div className="table-wrap">
                <table>
                  <thead><tr><th>N°</th><th>Data</th><th>Medico</th><th>Lavoro</th><th>Consegna prevista</th><th>Stato</th></tr></thead>
                  <tbody>
                    {prescLabSP.map(p=>{
                      const s = STATI_ODONTO.find(x=>x.v===p.stato)||{l:p.stato,c:'#333',bg:'#eee'};
                      return (
                        <tr key={p.id} className="clickable" onClick={()=>setSelectedPrescIdSP(p.id)}>
                          <td style={{fontWeight:700,fontSize:12}}>{p.numero_progressivo}</td>
                          <td style={{fontSize:12}} data-label="Data">{p.data ? new Date(p.data.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT') : '—'}</td>
                          <td style={{fontSize:12}} data-label="Medico">Dott. {p.medico_cognome} {p.medico_nome}</td>
                          <td style={{fontSize:12}} data-label="Lavoro">{p.tipo_lavoro}{p.elementi_dentali?<span style={{color:'var(--text3)',marginLeft:4}}>({p.elementi_dentali})</span>:null}</td>
                          <td style={{fontSize:12}} data-label="Consegna prevista">{p.data_consegna_prevista ? new Date(p.data_consegna_prevista.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT') : '—'}</td>
                          <td data-label="Stato"><span style={{padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:600,background:s.bg,color:s.c}}>{s.l}</span></td>
                          <td onClick={e=>e.stopPropagation()}>
                            <button className="btn btn-sm btn-secondary" title="Stampa" style={{padding:'2px 7px'}} onClick={()=>stampaPrescrId(p.id)}>
                              <I n="printer" s={12}/>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              )}
            </div>
          </div>
          {showNuovaPrescSP && (
            <PrescrLabForm
              pazienteId={pazienteId}
              onClose={()=>setShowNuovaPrescSP(false)}
              onSaved={()=>{ setShowNuovaPrescSP(false); caricaPrescLabSP(); }}
            />
          )}
          {selectedPrescIdSP && (
            <PrescrLabForm
              prescrizioneId={selectedPrescIdSP}
              onClose={()=>setSelectedPrescIdSP(null)}
              onSaved={()=>{ setSelectedPrescIdSP(null); caricaPrescLabSP(); }}
            />
          )}
        </div>
      )}

      {/* DOCUMENTI */}
      {tab==="documenti" && (
        <div className="card">
          <div className="card-header"><span className="card-title">Documenti</span></div>
          <div className="card-body" style={{display:'flex',flexDirection:'column',gap:10}}>
            {/* Preventivi */}
            {preventivi.length > 0 && (
              <>
                <div style={{fontSize:11,fontWeight:700,textTransform:'uppercase',color:'var(--text3)',letterSpacing:'.5px',marginBottom:2}}>Preventivi</div>
                {preventivi.map(pr=>(
                  <div key={pr.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px 14px',borderRadius:8,border:'1px solid var(--border)',background:'var(--surface2)'}}>
                    <div>
                      <div style={{fontSize:13,fontWeight:600}}>Preventivo del {new Date(pr.created_at).toLocaleDateString('it-IT')}</div>
                      <div style={{fontSize:11,color:'var(--text3)'}}>{totPreventivoTxt(pr)} · {pr.stato}</div>
                    </div>
                    <button className="btn btn-secondary btn-sm" onClick={()=>stampaPreventivo(pr)}><I n="printer" s={12}/> Stampa</button>
                  </div>
                ))}
              </>
            )}
            {/* Certificato medico */}
            <div style={{fontSize:11,fontWeight:700,textTransform:'uppercase',color:'var(--text3)',letterSpacing:'.5px',marginBottom:2,marginTop:preventivi.length?8:0}}>Certificati</div>
            {!showCertSP ? (
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px 14px',borderRadius:8,border:'1px solid var(--border)',background:'var(--surface2)'}}>
                <div>
                  <div style={{fontSize:13,fontWeight:600}}>Certificato medico</div>
                  <div style={{fontSize:11,color:'var(--text3)'}}>Giustificativo assenza dal lavoro — anche su più giorni</div>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={apriCertificatoSP}><I n="file" s={12}/> Genera</button>
              </div>
            ) : (
              <div style={{padding:'14px 16px',background:'#F0F9FF',borderRadius:8,border:'1px solid #BAE6FD'}}>
                <div style={{fontWeight:700,fontSize:13,marginBottom:10}}>Certificato medico — assenza lavoro</div>
                <div className="form-group mb2">
                  <label className="form-label">Medico</label>
                  <input className="form-input" value={certMedicoSP} onChange={e=>setCertMedicoSP(e.target.value)} placeholder="Dott. Nome Cognome"/>
                </div>
                <div className="form-group mb2">
                  <label className="form-label">Giorni certificati <span style={{fontWeight:400,color:'var(--text3)',fontSize:11}}>(uno o più)</span></label>
                  {certDateSP.length > 0 && (
                    <div style={{display:'flex',flexDirection:'column',gap:6,marginBottom:8}}>
                      {[...certDateSP].sort().map(d => {
                        const o = certOrariSP[d] || { on:false, dalle:'', alle:'' };
                        const errato = certOrariErrati.includes(d);
                        return (
                          <div key={d} style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:8,fontSize:12,padding:'6px 10px',background:'white',border:`1px solid ${errato?'#FCA5A5':'#BAE6FD'}`,borderRadius:6}}>
                            <strong style={{minWidth:78}}>{new Date(d+'T12:00:00').toLocaleDateString('it-IT')}</strong>
                            <label style={{display:'inline-flex',alignItems:'center',gap:4,cursor:'pointer',color:o.on?'var(--text)':'var(--text3)'}}>
                              <input type="checkbox" checked={!!o.on} onChange={e=>setOrarioCertSP(d,'on',e.target.checked)}/> Orario
                            </label>
                            {o.on && (<>
                              <span style={{color:'var(--text3)'}}>dalle</span>
                              <input type="time" className="form-input" style={{width:100,fontSize:12,padding:'3px 6px'}} value={o.dalle} onChange={e=>setOrarioCertSP(d,'dalle',e.target.value)}/>
                              <span style={{color:'var(--text3)'}}>alle</span>
                              <input type="time" className="form-input" style={{width:100,fontSize:12,padding:'3px 6px'}} value={o.alle} onChange={e=>setOrarioCertSP(d,'alle',e.target.value)}/>
                            </>)}
                            {errato && <span style={{color:'#B91C1C',fontSize:11}}>"alle" deve essere dopo "dalle"</span>}
                            <button type="button" title="Rimuovi giorno" onClick={()=>rimuoviCertDataSP(d)} style={{marginLeft:'auto',background:'none',border:'none',cursor:'pointer',color:'var(--text3)',fontSize:15,lineHeight:1,padding:0}}>×</button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div style={{display:'flex',gap:6}}>
                    <input type="date" className="form-input" style={{flex:1}} value={certDataInputSP} onChange={e=>setCertDataInputSP(e.target.value)}/>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={()=>aggiungiCertDataSP(certDataInputSP)}>+ Aggiungi</button>
                  </div>
                  {(() => {
                    const suggerite = [...new Set(
                      appuntamentiPaz.filter(a=>a.stato!=='cancellato').map(a=>a.data?.slice(0,10)).filter(Boolean)
                    )].filter(d => !certDateSP.includes(d)).sort().slice(0,8);
                    return suggerite.length > 0 ? (
                      <div style={{marginTop:8}}>
                        <div style={{fontSize:11,color:'var(--text3)',marginBottom:4}}>Dalle visite del paziente:</div>
                        <div style={{display:'flex',flexWrap:'wrap',gap:5}}>
                          {suggerite.map(d => (
                            <button key={d} type="button" onClick={()=>aggiungiCertDataSP(d)}
                              style={{fontSize:11,padding:'3px 9px',borderRadius:20,border:'1px solid #BAE6FD',background:'#EFF6FF',color:'#1D4ED8',cursor:'pointer'}}>
                              + {new Date(d+'T12:00:00').toLocaleDateString('it-IT')}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null;
                  })()}
                </div>
                <div style={{fontSize:12,color:'var(--text3)',marginBottom:10}}>Paziente: <strong>{paz?.cognome} {paz?.nome}</strong></div>
                <div className="flex gap2">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={()=>setShowCertSP(false)}>Annulla</button>
                  <button type="button" className="btn btn-primary btn-sm" disabled={certDateSP.length===0 || certOrariErrati.length>0} onClick={stampaCertificatoSP}><I n="printer" s={11}/> Stampa certificato</button>
                </div>
              </div>
            )}
            {preventivi.length===0 && (
              <div style={{fontSize:12,color:'var(--text3)'}}>Nessun preventivo salvato per questo paziente.</div>
            )}
          </div>
        </div>
      )}

      {/* CONSENSI */}
      {tab==="consensi" && paz && (
        <div className="card" style={{padding:20}}>
          <ConsentiSection pazienteFisso={paz} />
        </div>
      )}

      {/* APPUNTAMENTI */}
      {tab==="appuntamenti" && (() => {
        const oggi = new Date().toISOString().slice(0,10);
        const statoLabel = {confermato:'Confermato',in_attesa:'In attesa',arrivato:'In sala',in_corso:'In cura',completato:'Concluso',no_show:'No-show',incerto:'Incerto',cancellato:'Cancellato'};
        const statoCls   = {confermato:'bg-blue',in_attesa:'',arrivato:'bg-green',in_corso:'bg-orange',completato:'bg-green',no_show:'bg-red',incerto:'bg-orange',cancellato:'bg-red'};

        const filtra = (list) => {
          const q = appQ.trim().toLowerCase();
          if (!q) return list;
          return list.filter(a =>
            (a.note||'').toLowerCase().includes(q) ||
            (a.prestazione_nome||'').toLowerCase().includes(q) ||
            (a.riunito||'').toLowerCase().includes(q) ||
            (a.stato||'').toLowerCase().includes(q) ||
            (statoLabel[a.stato]||'').toLowerCase().includes(q) ||
            new Date(a.data.slice(0,10)+'T12:00').toLocaleDateString('it-IT').includes(q)
          );
        };

        const tuttiNonCanc = appuntamentiPaz.filter(a=>a.stato!=='cancellato');
        const futuri  = filtra(tuttiNonCanc.filter(a=>a.data>=oggi).sort((a,b)=>a.data>b.data?1:-1));
        const passati = filtra(tuttiNonCanc.filter(a=>a.data<oggi).sort((a,b)=>a.data>b.data?-1:1));
        const cancellati = filtra(appuntamentiPaz.filter(a=>a.stato==='cancellato').sort((a,b)=>a.data>b.data?-1:1));
        const cercando = appQ.trim().length > 0;
        const passatiVis = (cercando || mostraTutti) ? passati : passati.slice(0, 5);

        const renderApp = (a) => (
          <div key={a.id} style={{display:'flex',alignItems:'center',gap:10,padding:'9px 0',borderBottom:'1px solid var(--border)',opacity:a.stato==='cancellato'?.5:1}}>
            <div style={{minWidth:90,fontSize:13,fontWeight:600}}>{new Date(a.data.slice(0,10)+'T12:00').toLocaleDateString('it-IT',{day:'numeric',month:'short',year:'numeric'})}</div>
            <div style={{minWidth:70,fontSize:12,color:'var(--text2)'}}>{a.start_time?.slice(0,5)}–{a.end_time?.slice(0,5)}</div>
            <div style={{flex:1,fontSize:13}}>{a.riunito}</div>
            <div style={{fontSize:12,color:'var(--text3)',flex:1}}>{a.note || (a.prestazioni?.length ? a.prestazioni.map(p=>p.nome).join(' + ') : a.prestazione_nome) || '—'}</div>
            <span className={`badge ${statoCls[a.stato]||''}`} style={{fontSize:10}}>{statoLabel[a.stato]||a.stato}</span>
          </div>
        );

        return (
          <div className="card">
            <div className="card-header">
              <span className="card-title">Appuntamenti <span style={{fontWeight:400,fontSize:12,color:'var(--text3)'}}>({tuttiNonCanc.length})</span></span>
              <div className="flex gap2">
                <button className="btn btn-primary btn-sm" onClick={()=>{
                  setFormAppSP({riunito:riunitiListSP[0]?.nome||'',data:oggi,start_time:'09:00',end_time:'10:00',tipo:'produzione',note:''});
                  setAltrePrestazioniSP([]);
                  setErrAppSP(''); setShowNewAppSP(true);
                }}><I n="plus" s={12}/> Nuovo</button>
              </div>
            </div>

            {/* Barra ricerca */}
            <div style={{padding:'10px 16px 0',borderBottom:'1px solid var(--border)'}}>
              <div style={{position:'relative',maxWidth:360,marginBottom:10}}>
                <I n="search" s={12} style={{position:'absolute',left:9,top:'50%',transform:'translateY(-50%)',color:'var(--text3)',pointerEvents:'none'}}/>
                <input className="form-input" style={{paddingLeft:28,fontSize:12}}
                  placeholder="Filtra per nota, prestazione, riunito, stato, data…"
                  value={appQ} onChange={e=>setAppQ(e.target.value)}/>
                {appQ && <button onClick={()=>setAppQ('')} style={{position:'absolute',right:8,top:'50%',transform:'translateY(-50%)',background:'none',border:'none',cursor:'pointer',color:'var(--text3)',fontSize:14,lineHeight:1}}>×</button>}
              </div>
              {cercando && (
                <div style={{fontSize:11,color:'var(--text3)',marginBottom:8}}>
                  {futuri.length+passati.length+cancellati.length} risultat{futuri.length+passati.length+cancellati.length===1?'o':'i'} per "{appQ}"
                </div>
              )}
            </div>

            <div className="card-body">
              {tuttiNonCanc.length===0 && !cercando && <div className="empty">Nessun appuntamento</div>}
              {cercando && futuri.length===0 && passati.length===0 && cancellati.length===0 && (
                <div className="empty">Nessun risultato per "{appQ}"</div>
              )}

              {futuri.length>0 && <>
                <div style={{fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.5px',color:'var(--text3)',marginBottom:6}}>Prossimi</div>
                {futuri.map(renderApp)}
              </>}

              {passati.length>0 && <div style={{marginTop:futuri.length?16:0}}>
                <div style={{fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.5px',color:'var(--text3)',marginBottom:6}}>Precedenti</div>
                {passatiVis.map(renderApp)}
                {!cercando && passati.length>5 && (
                  <button className="btn btn-ghost btn-sm" style={{marginTop:6,width:'100%',fontSize:11}} onClick={()=>setMostraTutti(v=>!v)}>
                    {mostraTutti ? `↑ Mostra meno` : `↓ Mostra tutti i ${passati.length} precedenti`}
                  </button>
                )}
              </div>}

              {cercando && cancellati.length>0 && <div style={{marginTop:16}}>
                <div style={{fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.5px',color:'var(--text3)',marginBottom:6}}>Cancellati</div>
                {cancellati.map(renderApp)}
              </div>}
            </div>
          </div>
        );
      })()}

      {/* MODAL — Nuovo appuntamento dalla scheda */}
      {showNewAppSP && (
        <div className="overlay"><div className="modal">
          <div className="modal-header">
            <div className="modal-title">Nuovo appuntamento — {paz?.cognome} {paz?.nome}</div>
            <button className="btn btn-ghost btn-icon" onClick={()=>{setShowNewAppSP(false);setAltrePrestazioniSP([]);}}><I n="x"/></button>
          </div>
          <div className="modal-body">
            <div className="form-row mb3">
              <div className="form-group">
                <label className="form-label">Riunito *</label>
                <select className="form-input" value={formAppSP.riunito} onChange={e=>setFormAppSP(f=>({...f,riunito:e.target.value}))}>
                  <option value="">— seleziona —</option>
                  {riunitiListSP.map(r=><option key={r.id} value={r.nome}>{r.nome}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Data *</label>
                <input type="date" className="form-input" value={formAppSP.data} onChange={e=>setFormAppSP(f=>({...f,data:e.target.value}))}/>
              </div>
            </div>
            <div className="form-row mb3">
              <div className="form-group">
                <label className="form-label">Inizio *</label>
                <input type="time" className="form-input" value={formAppSP.start_time} onChange={e=>{
                  const st = e.target.value;
                  // Se l'orario fine non è ancora stato impostato, lo suggerisce dalla durata della prestazione; altrimenti lo lascia intatto
                  setFormAppSP(f=>({...f,start_time:st,end_time:f.end_time||(f.prestazione_durata?calcolaEndTime(st,f.prestazione_durata):f.end_time)}));
                }}/>
              </div>
              <div className="form-group">
                <label className="form-label">Fine</label>
                <input type="time" className="form-input" value={formAppSP.end_time} onChange={e=>setFormAppSP(f=>({...f,end_time:e.target.value}))}/>
              </div>
            </div>
            <div className="form-row mb3">
              <div className="form-group">
                <label className="form-label">Tipo</label>
                <select className="form-input" value={formAppSP.tipo} onChange={e=>setFormAppSP(f=>({...f,tipo:e.target.value}))}>
                  <option value="produzione">Produzione</option>
                  <option value="igiene">Igiene</option>
                  <option value="estetica">Estetica</option>
                  <option value="acquisizione">Acquisizione</option>
                  <option value="urgenza">Urgenza</option>
                </select>
              </div>
            </div>
            {/* Procedura dal listino */}
            <div className="form-group mb3" style={{position:'relative'}}>
              <label className="form-label">Procedura <span style={{fontWeight:400,color:'var(--text3)',fontSize:11}}>(opzionale — durata consigliata, non vincolante)</span></label>
              {formAppSP.prestazione_id ? (
                <div style={{display:'flex',gap:6,alignItems:'center'}}>
                  <span style={{flex:1,fontSize:12,padding:'4px 8px',background:'var(--accent-l)',border:'1px solid var(--accent-m)',borderRadius:5}}>{formAppSP.prestazione_nome} — {formAppSP.prestazione_durata} min</span>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{setFormAppSP(f=>({...f,prestazione_id:null,prestazione_nome:'',prestazione_durata:0}));setPrestSearchSP('');}}><I n="x" s={11}/></button>
                </div>
              ) : (
                <>
                  <input className="form-input" placeholder="Cerca nel listino…" value={prestSearchSP}
                    onChange={e=>setPrestSearchSP(e.target.value)}
                    onFocus={()=>setPrestFocusSP(true)}
                    onBlur={()=>setTimeout(()=>setPrestFocusSP(false),150)}/>
                  {prestFocusSP && listinoSP.length>0 && (
                    <div style={{position:'absolute',zIndex:300,top:'100%',left:0,right:0,background:'white',border:'1px solid var(--border)',borderRadius:6,boxShadow:'0 4px 16px rgba(0,0,0,.12)',maxHeight:180,overflowY:'auto'}}>
                      {listinoSP.filter(p=>!prestSearchSP||p.descrizione.toLowerCase().includes(prestSearchSP.toLowerCase())).slice(0,20).map(p=>(
                        <div key={p.id} onMouseDown={()=>{
                          // La durata del listino è solo un suggerimento: non sovrascrive un orario fine già impostato dall'operatore
                          const et = formAppSP.end_time || calcolaEndTime(formAppSP.start_time, p.durata_minuti||0);
                          setFormAppSP(f=>({...f,prestazione_id:p.id,prestazione_nome:p.descrizione,prestazione_durata:p.durata_minuti||0,end_time:et||f.end_time}));
                          setPrestSearchSP(p.descrizione); setPrestFocusSP(false);
                        }} style={{padding:'6px 12px',cursor:'pointer',fontSize:12,borderBottom:'1px solid var(--border)',display:'flex',justifyContent:'space-between'}}>
                          <span style={{fontWeight:600}}>{p.descrizione}</span>
                          <span style={{color:'var(--text3)',marginLeft:8}}>{p.durata_minuti||30} min</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
            <ExtraPrestazioniPicker listino={listinoSP} value={altrePrestazioniSP} onChange={setAltrePrestazioniSP} excludeId={formAppSP.prestazione_id}/>
            <div className="form-group mb3">
              <label className="form-label">Note</label>
              <input className="form-input" value={formAppSP.note} onChange={e=>setFormAppSP(f=>({...f,note:e.target.value}))} placeholder="Lavoro previsto, note…"/>
            </div>
            {errAppSP && <div className="alert-banner red">{errAppSP}</div>}
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={()=>{setShowNewAppSP(false);setPrestSearchSP('');setAltrePrestazioniSP([]);}}>Annulla</button>
            <button className="btn btn-primary" disabled={savingAppSP||!formAppSP.riunito||!formAppSP.data} onClick={async()=>{
              setSavingAppSP(true); setErrAppSP('');
              const prestazioneIds = [formAppSP.prestazione_id, ...altrePrestazioniSP.map(p=>p.id)].filter(Boolean);
              const r = await apiFetch('/api/appuntamenti',{method:'POST',body:JSON.stringify({
                paziente_id: pazienteId,
                riunito: formAppSP.riunito,
                tipo: formAppSP.tipo,
                data: formAppSP.data,
                start_time: formAppSP.start_time,
                end_time: formAppSP.end_time||formAppSP.start_time,
                note: formAppSP.note||null,
                prestazione_id: formAppSP.prestazione_id||null,
                prestazione_ids: prestazioneIds,
              })});
              const d = await r.json();
              if (!r.ok) { setErrAppSP(d.error||'Errore'); setSavingAppSP(false); return; }
              setSavingAppSP(false); setShowNewAppSP(false); setAltrePrestazioniSP([]); caricaAppPaz();
              setTab('appuntamenti');
            }}><I n="check" s={13}/> {savingAppSP?'Salvataggio…':'Salva'}</button>
          </div>
        </div></div>
      )}

      {/* MODAL — Nuovo preventivo */}
      {showAddPrev && (()=>{
        const opColors = {A:'#3b82f6',B:'#10b981',C:'#f59e0b',D:'#8b5cf6'};
        const tabs = ['comune',...nuovoPrev.opzioni];
        const activeTab = nuovoPrev.activeTab||'comune';
        const pianiDaFare = piani.filter(p=>p.stato==='da_fare');
        // Totale comune: piano selezionati + eventuali voci manuali comuni
        const totComune =
          pianiDaFare.filter(p=>nuovoPrev.pianoSel[p.id]?.selected)
            .reduce((s,p)=>s+(parseFloat(nuovoPrev.pianoSel[p.id]?.importo??p.prezzo)||0),0) +
          nuovoPrev.voci.filter(v=>!v.opzione).reduce((s,v)=>s+(parseFloat(v.importo)||0),0);
        // Range (min/max) considerando i lavori incerti
        const vociManCom = nuovoPrev.voci.filter(v=>!v.opzione).reduce((s,v)=>s+(parseFloat(v.importo)||0),0);
        const [totComMin, totComMax] = pianiDaFare.filter(p=>nuovoPrev.pianoSel[p.id]?.selected).reduce(([a,b],p)=>{
          const sel = nuovoPrev.pianoSel[p.id];
          const [x,y] = rangeVoce(sel?.importo??p.prezzo, sel?.alt_descrizione, sel?.alt_importo);
          return [a+x,b+y];
        },[vociManCom,vociManCom]);

        const voceOpTab = nuovoPrev.voci.filter(v=>v.opzione===activeTab);

        const addOpzione = () => {
          const next = ['A','B','C','D'].find(o=>!nuovoPrev.opzioni.includes(o));
          if(!next) return;
          setNuovoPrev(p=>({...p, opzioni:[...p.opzioni,next], activeTab:next}));
        };
        const removeOpzione = (op) => {
          const nuoveOp = nuovoPrev.opzioni.filter(o=>o!==op);
          const nuoveVoci = nuovoPrev.voci.filter(v=>v.opzione!==op);
          setNuovoPrev(p=>({...p, opzioni:nuoveOp, voci:nuoveVoci, activeTab:p.activeTab===op?'comune':p.activeTab}));
        };
        const removeVoceOp = (idx) => {
          const target = voceOpTab[idx];
          const globalIdx = nuovoPrev.voci.indexOf(target);
          const vs=[...nuovoPrev.voci]; vs.splice(globalIdx,1);
          setNuovoPrev(p=>({...p,voci:vs}));
        };
        const updateVoceOp = (idx,field,val) => {
          const target = voceOpTab[idx];
          const globalIdx = nuovoPrev.voci.indexOf(target);
          const vs=[...nuovoPrev.voci]; vs[globalIdx]={...vs[globalIdx],[field]:val};
          setNuovoPrev(p=>({...p,voci:vs}));
        };
        const toggleDenteOp = (idx, d) => {
          const cur = voceOpTab[idx].denti || [];
          updateVoceOp(idx, 'denti', cur.includes(d) ? cur.filter(x=>x!==d) : [...cur, d]);
        };
        // Listino filtrato per la tab opzione attiva
        const listinoFiltrato = prevListinoQ
          ? listino.filter(l=>l.attivo!==false && (l.descrizione.toLowerCase().includes(prevListinoQ.toLowerCase())||(l.codice||'').toLowerCase().includes(prevListinoQ.toLowerCase()))).slice(0,20)
          : [];

        return (
          <div className="overlay"><div className="modal modal-lg" style={{maxWidth:680}}>
            <div className="modal-header">
              <div className="modal-title">Nuovo preventivo</div>
              <button className="btn btn-ghost btn-icon" onClick={()=>setShowAddPrev(false)}><I n="x"/></button>
            </div>
            <div className="modal-body">
              {/* Tab bar */}
              <div style={{display:'flex',gap:0,marginBottom:14,borderBottom:'2px solid var(--border)'}}>
                {tabs.map(t=>(
                  <button key={t} style={{padding:'7px 16px',fontSize:12,fontWeight:600,border:'none',cursor:'pointer',
                    borderBottom: activeTab===t ? `2px solid ${t==='comune'?'#64748b':opColors[t]}` : '2px solid transparent',
                    color: activeTab===t ? (t==='comune'?'#64748b':opColors[t]) : 'var(--text3)',
                    background:'none',marginBottom:-2,display:'flex',alignItems:'center',gap:5}}
                    onClick={()=>setNuovoPrev(p=>({...p,activeTab:t}))}>
                    {t==='comune' ? 'Comune (piano di cura)' : `Opzione ${t}`}
                    {t!=='comune' && nuovoPrev.opzioni.length>1 && (
                      <span onMouseDown={e=>{e.preventDefault();e.stopPropagation();removeOpzione(t);}}
                        style={{width:14,height:14,display:'flex',alignItems:'center',justifyContent:'center',borderRadius:'50%',
                          background:'rgba(0,0,0,.1)',fontSize:11,lineHeight:1,flexShrink:0}}>&times;</span>
                    )}
                  </button>
                ))}
                {nuovoPrev.opzioni.length < 4 && (
                  <button style={{padding:'7px 12px',fontSize:12,border:'none',cursor:'pointer',color:'var(--accent)',background:'none',marginBottom:-2,fontWeight:600}}
                    onClick={addOpzione}><I n="plus" s={11}/> Opzione</button>
                )}
              </div>

              {/* ── TAB COMUNE: piano di cura ── */}
              {activeTab==='comune' && (<>
                <div style={{fontSize:11,color:'var(--text3)',marginBottom:10,padding:'6px 10px',background:'var(--surface2)',borderRadius:6}}>
                  Seleziona le cure dal piano di cura. Verranno incluse in tutte le opzioni.
                </div>
                {pianiDaFare.length===0 && (
                  <div style={{color:'var(--text3)',fontSize:13,marginBottom:12}}>Nessun lavoro "da fare" nel piano di cura.</div>
                )}
                {pianiDaFare.map(p=>{
                  const sel = nuovoPrev.pianoSel[p.id];
                  const checked = sel?.selected ?? true;
                  const importo = sel?.importo ?? String(p.prezzo??'');
                  const hasAlt = !!(sel?.alt_descrizione);
                  const altOpen = prevAltForId === p.id;
                  const altListino = prevAltQ
                    ? listino.filter(l=>l.attivo!==false&&(l.descrizione.toLowerCase().includes(prevAltQ.toLowerCase())||(l.codice||'').toLowerCase().includes(prevAltQ.toLowerCase()))).slice(0,15)
                    : [];
                  return (
                    <div key={p.id} style={{marginBottom:6}}>
                      {/* Riga principale */}
                      <div style={{display:'flex',alignItems:'center',gap:8,
                        padding:'7px 10px',borderRadius:hasAlt||altOpen?'6px 6px 0 0':'6px',
                        border:'1px solid var(--border)',borderBottom:(hasAlt||altOpen)?'none':undefined,
                        background:checked?'var(--surface)':'var(--surface2)',opacity:checked?1:.55}}>
                        <input type="checkbox" checked={checked}
                          onChange={e=>setNuovoPrev(pr=>({...pr,pianoSel:{...pr.pianoSel,[p.id]:{...sel,selected:e.target.checked,importo}}}))}
                          style={{width:15,height:15,flexShrink:0,cursor:'pointer'}}/>
                        <span style={{flex:1,fontSize:13}}>{p.descrizione}</span>
                        <input type="number" className="form-input" style={{width:90,textAlign:'right',fontSize:12}}
                          value={importo} placeholder="€" disabled={!checked}
                          onChange={e=>setNuovoPrev(pr=>({...pr,pianoSel:{...pr.pianoSel,[p.id]:{...sel,selected:true,importo:e.target.value}}}))}/>
                        <button style={{fontSize:10,padding:'2px 7px',border:`1px solid ${hasAlt?'var(--accent)':'var(--border)'}`,
                          borderRadius:4,background:hasAlt?'var(--accent-l)':'transparent',
                          color:hasAlt?'var(--accent)':'var(--text3)',cursor:'pointer',whiteSpace:'nowrap'}}
                          onClick={()=>{setPrevAltForId(altOpen?null:p.id); setPrevAltQ(''); setPrevAltFocus(false);}}>
                          {hasAlt?ALT_BADGE[tipoAlt(sel.alt_descrizione,sel.alt_importo)]:'Incerto?'}
                        </button>
                      </div>
                      {/* Incertezza già impostata (non in modifica) */}
                      {hasAlt && !altOpen && (
                        <div style={{display:'flex',alignItems:'center',gap:8,padding:'6px 10px 6px 34px',
                          border:'1px solid var(--border)',borderTop:'1px dashed var(--border)',borderRadius:'0 0 6px 6px',
                          background:'#fffbeb'}}>
                          <span style={{flex:1,fontSize:12,color:'#92400e'}}>↕ {altTesto(sel.alt_descrizione,sel.alt_importo,importo)}</span>
                          <span style={{fontSize:12,fontWeight:600,color:'var(--text2)'}}>{fmtRangeIt(...rangeVoce(importo,sel.alt_descrizione,sel.alt_importo))}</span>
                          <button style={{border:'none',background:'none',cursor:'pointer',color:'var(--text3)',fontSize:15,lineHeight:1,padding:'0 2px'}}
                            onClick={()=>setNuovoPrev(pr=>({...pr,pianoSel:{...pr.pianoSel,[p.id]:{...sel,alt_descrizione:null,alt_importo:null}}}))}>×</button>
                        </div>
                      )}
                      {/* Selettore tipo di lavoro */}
                      {altOpen && (
                        <div style={{padding:'8px 10px',border:'1px solid var(--border)',borderTop:'1px dashed #fbbf24',
                          borderRadius:'0 0 6px 6px',background:'#fffbeb'}}>
                          <IncertoPicker compact
                            prezzo={importo}
                            prestazione={listino.find(l=>String(l.id)===String(p.prestazione_id))}
                            listino={listino}
                            altDescrizione={sel?.alt_descrizione}
                            altImporto={sel?.alt_importo}
                            onChange={(d,i)=>setNuovoPrev(pr=>({...pr,pianoSel:{...pr.pianoSel,[p.id]:{...(pr.pianoSel[p.id]||{importo}),selected:true,alt_descrizione:d,alt_importo:i==null?null:String(i)}}}))}/>
                          <div style={{textAlign:'right',marginTop:6}}>
                            <button className="btn btn-sm btn-secondary" style={{fontSize:11}} onClick={()=>setPrevAltForId(null)}>Fatto</button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </>)}

              {/* ── TAB OPZIONE: ricerca listino ── */}
              {activeTab!=='comune' && (<>
                <div style={{fontSize:11,color:'var(--text3)',marginBottom:10,padding:'6px 10px',background:'var(--surface2)',borderRadius:6}}>
                  Totale opzione {activeTab} = comune ({fmtRangeIt(totComMin,totComMax)}) + prestazioni sotto
                </div>
                {/* Ricerca listino */}
                <div style={{position:'relative',marginBottom:12}}>
                  <input className="form-input" placeholder="Cerca nel listino (es. corona, impianto…)"
                    value={prevListinoQ}
                    onChange={e=>{setPrevListinoQ(e.target.value);setPrevListinoFocus(true);}}
                    onFocus={()=>setPrevListinoFocus(true)}
                    onBlur={()=>setTimeout(()=>setPrevListinoFocus(false),200)}/>
                  {prevListinoFocus && listinoFiltrato.length>0 && (
                    <div style={{position:'absolute',top:'100%',left:0,right:0,zIndex:200,background:'#fff',
                      border:'1px solid var(--border)',borderRadius:6,boxShadow:'0 4px 12px rgba(0,0,0,.1)',maxHeight:220,overflowY:'auto'}}>
                      {listinoFiltrato.map(l=>(
                        <div key={l.id} style={{display:'flex',alignItems:'center',gap:8,padding:'8px 12px',cursor:'pointer',
                          fontSize:13,borderBottom:'1px solid var(--border)'}}
                          onMouseDown={e=>{
                            e.preventDefault();
                            const opzione = activeTab;
                            setNuovoPrev(p=>({...p, voci:[...p.voci,{descrizione:l.descrizione, importo:String(l.prezzo??''), opzione}]}));
                            setPrevListinoQ('');
                          }}>
                          <span style={{flex:1}}>{l.descrizione}</span>
                          {l.codice && <span style={{fontSize:11,color:'var(--text3)'}}>{l.codice}</span>}
                          <span style={{fontWeight:600,color:'var(--accent)',flexShrink:0}}>€{Number(l.prezzo).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {prevListinoFocus && prevListinoQ && listinoFiltrato.length===0 && (
                    <div style={{position:'absolute',top:'100%',left:0,right:0,zIndex:200,background:'#fff',
                      border:'1px solid var(--border)',borderRadius:6,padding:'10px 12px',fontSize:12,color:'var(--text3)'}}>
                      Nessuna prestazione trovata
                    </div>
                  )}
                </div>
                {/* Lista voci aggiunte per questa opzione */}
                {voceOpTab.length===0 && (
                  <div style={{color:'var(--text3)',fontSize:12,marginBottom:8}}>Cerca e seleziona una prestazione dal listino</div>
                )}
                {voceOpTab.map((v,i)=>{
                  const denti = ordinaDentiFDI(v.denti||[]);
                  const unit = parseFloat(v.importo)||0;
                  return (
                  <div key={i} style={{marginBottom:7,padding:'7px 10px',borderRadius:6,border:'1px solid var(--border)',background:'var(--surface)'}}>
                    <div style={{display:'flex',alignItems:'center',gap:8}}>
                      <span style={{flex:1,fontSize:13}}>
                        {v.descrizione}
                        {denti.length>0 && <span style={{color:'var(--text3)'}}> — {denti.join(', ')}</span>}
                      </span>
                      <button className={`btn btn-sm ${v.dentiOpen?'btn-primary':'btn-secondary'}`} style={{fontSize:11,padding:'3px 8px'}}
                        onClick={()=>updateVoceOp(i,'dentiOpen',!v.dentiOpen)}>
                        🦷 Denti{denti.length>0?` (${denti.length})`:''}
                      </button>
                      <input type="number" className="form-input" style={{width:90,textAlign:'right',fontSize:12}}
                        value={v.importo} placeholder="€" title={denti.length>1?'Prezzo per dente':''}
                        onChange={e=>updateVoceOp(i,'importo',e.target.value)}/>
                      <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>removeVoceOp(i)}><I n="x" s={12}/></button>
                    </div>
                    {v.dentiOpen && (
                      <div style={{marginTop:8,padding:'8px',background:'var(--surface2)',borderRadius:6}}>
                        {DENTI_FDI_RIGHE.map((riga,ri)=>(
                          <div key={ri} style={{display:'flex',justifyContent:'center',gap:3,marginBottom:ri===0?6:0,flexWrap:'wrap'}}>
                            {riga.map((d,di)=>{
                              const on = denti.includes(d);
                              return (
                                <button key={d} type="button" onClick={()=>toggleDenteOp(i,d)}
                                  style={{width:34,height:28,fontSize:11,fontWeight:on?700:500,borderRadius:5,cursor:'pointer',
                                    marginLeft:di===8?8:0,
                                    border:on?'1.5px solid var(--accent)':'1px solid var(--border)',
                                    background:on?'var(--accent)':'#fff',color:on?'#fff':'var(--text2)'}}>
                                  {d}
                                </button>
                              );
                            })}
                          </div>
                        ))}
                        <div style={{fontSize:11,color:'var(--text3)',marginTop:6,textAlign:'center'}}>
                          {denti.length===0 ? 'Nessun dente: la voce resta senza dente (es. arcata intera)'
                            : <>{denti.length} {denti.length===1?'dente selezionato':'denti selezionati'} × {eurIt(unit)} = <strong>{eurIt(unit*denti.length)}</strong></>}
                        </div>
                      </div>
                    )}
                  </div>
                  );
                })}
              </>)}

              {/* Totali per opzione */}
              <div style={{marginTop:16,borderTop:'1px solid var(--border)',paddingTop:12,display:'flex',gap:10,flexWrap:'wrap'}}>
                {nuovoPrev.opzioni.map(op=>{
                  const opSpec = nuovoPrev.voci.filter(v=>v.opzione===op).reduce((s,v)=>s+(parseFloat(v.importo)||0)*Math.max(1,(v.denti||[]).length),0);
                  return (
                    <div key={op} style={{fontSize:13,padding:'6px 12px',borderRadius:6,background:'var(--surface2)',
                      border:`1.5px solid ${opColors[op]||'#3b82f6'}`}}>
                      <span style={{fontWeight:600,color:opColors[op]||'#3b82f6'}}>Opzione {op}</span>
                      <span style={{fontWeight:700,marginLeft:8}}>{fmtRangeIt(totComMin+opSpec,totComMax+opSpec)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={()=>setShowAddPrev(false)}>Annulla</button>
              <button className="btn btn-primary" onClick={aggiungiPreventivo} disabled={saving}><I n="check" s={13}/> Crea preventivo</button>
            </div>
          </div></div>
        );
      })()}
    </div>
  );
}

// ─── LISTINO PAGE ────────────────────────────────────────────────────────────
function ListinoPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [catFil, setCatFil] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({codice:"",descrizione:"",prezzo:"",costo_materiali_default:"",categoria:"",durata_minuti:30,supplemento_descrizione:"",supplemento_importo:""});
  const [saving, setSaving] = useState(false);
  const [editingDurata, setEditingDurata] = useState({id:null,valore:''});
  const [editItem, setEditItem] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [showImport, setShowImport] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importProg, setImportProg] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [detectedHeaders, setDetectedHeaders] = useState([]);
  const fileRef = useRef(null);
  const [seduteExpanded, setSeduteExpanded] = useState(new Set());
  const [seduteMap, setSeduteMap]           = useState({});
  const [newSedutaNome, setNewSedutaNome]   = useState({});
  const [nomiSedute, setNomiSedute]         = useState([]);
  const [sedutaFocus, setSedutaFocus]       = useState(null);

  const carica = async () => {
    setLoading(true);
    const r = await apiFetch("/api/prestazioni/listino?tutti=1");
    const d = await r.json();
    setItems(Array.isArray(d) ? d : []);
    setLoading(false);
  };
  useEffect(() => {
    carica();
    apiFetch('/api/listino-sedute/nomi').then(r=>r.json()).then(d=>setNomiSedute(Array.isArray(d)?d:[]));
  }, []);

  const categorie = [...new Set(items.map(i=>i.categoria).filter(Boolean))].sort();
  const filtered  = items.filter(i => {
    const m = `${i.codice||""} ${i.descrizione} ${i.categoria||""}`.toLowerCase();
    return m.includes(q.toLowerCase()) && (!catFil || i.categoria===catFil);
  });

  const toggleAttivo = async (id) => {
    await apiFetch(`/api/prestazioni/listino/${id}`, {method:"PATCH"});
    carica();
  };

  const aggiungiVoce = async () => {
    if (!form.descrizione||!form.prezzo) return;
    setSaving(true);
    await apiFetch("/api/prestazioni/listino", {
      method:"POST",
      body:JSON.stringify({...form,prezzo:parseFloat(form.prezzo)||0,costo_materiali_default:parseFloat(form.costo_materiali_default)||0,durata_minuti:parseInt(form.durata_minuti)||30})
    });
    setSaving(false); setShowAdd(false);
    setForm({codice:"",descrizione:"",prezzo:"",costo_materiali_default:"",categoria:"",durata_minuti:30,supplemento_descrizione:"",supplemento_importo:""});
    carica();
  };

  const salvaDurata = async (id, valore) => {
    const minuti = parseInt(valore);
    if (!minuti || minuti < 5) return;
    await apiFetch(`/api/prestazioni/listino/${id}`, {method:"PUT", body:JSON.stringify({durata_minuti:minuti})});
    setEditingDurata({id:null,valore:''});
    carica();
  };

  const apriEdit = (i) => {
    setEditItem(i);
    setEditForm({descrizione:i.descrizione,prezzo:String(i.prezzo),costo_materiali_default:String(i.costo_materiali_default||0),categoria:i.categoria||'',codice:i.codice||'',durata_minuti:String(i.durata_minuti||30),supplemento_descrizione:i.supplemento_descrizione||'',supplemento_importo:i.supplemento_importo!=null?String(Number(i.supplemento_importo)):''});
  };

  const salvaEdit = async () => {
    if (!editForm.descrizione||!editForm.prezzo) return;
    const r = await apiFetch(`/api/prestazioni/listino/${editItem.id}`, {
      method:"PUT",
      body:JSON.stringify({
        descrizione:editForm.descrizione,
        prezzo:parseFloat(editForm.prezzo)||0,
        costo_materiali_default:parseFloat(editForm.costo_materiali_default)||0,
        categoria:editForm.categoria||null,
        durata_minuti:parseInt(editForm.durata_minuti)||30,
        codice:editForm.codice||'',
        supplemento_descrizione:editForm.supplemento_descrizione||'',
        supplemento_importo:editForm.supplemento_importo,
      })
    });
    if (!r.ok) { const e = await r.json().catch(()=>({})); alert(e.error||'Errore nel salvataggio'); return; }
    setEditItem(null);
    carica();
  };

  const handleFileXlsx = async (e) => {
    const file = e.target.files[0]; if (!file) return; e.target.value='';
    try {
      const rows = await parseXlsxFile(file);
      const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
      setDetectedHeaders(headers);
      const mapped = rows.map(mapListinoRow).filter(r=>r.descrizione);
      setImportRows(mapped); setImportResult(null); setShowImport(true);
    } catch { alert("Errore nel leggere il file Excel"); }
  };

  const eseguiImport = async () => {
    let ok=0, dup=0, err=0;
    setImportProg(0);
    for (let i=0; i<importRows.length; i++) {
      const r = await apiFetch("/api/prestazioni/listino",{method:"POST",body:JSON.stringify(importRows[i])});
      if (r.ok) ok++; else if (r.status===400) dup++; else err++;
      setImportProg(i+1);
    }
    setImportResult({ok,dup,err}); setImportProg(null); carica();
  };

  const scaricaListino = () => {
    const righe = [...items]
      .sort((a,b) => (a.categoria||'').localeCompare(b.categoria||'','it') || a.descrizione.localeCompare(b.descrizione,'it'))
      .map(i => ({
        'Codice':          i.codice || '',
        'Categoria':       i.categoria || '',
        'Descrizione':     i.descrizione,
        'Prezzo':          Number(i.prezzo) || 0,
        'Costo materiali': Number(i.costo_materiali_default) || 0,
        'Durata (min)':    Number(i.durata_minuti) || 30,
        'Attivo':          i.attivo ? 'Sì' : 'No',
      }));
    const ws = XLSX.utils.json_to_sheet(righe);
    ws['!cols'] = [{wch:8},{wch:28},{wch:60},{wch:10},{wch:15},{wch:12},{wch:8}];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Listino');
    XLSX.writeFile(wb, `Listino_Sardent_${new Date().toLocaleDateString('sv-SE')}.xlsx`);
  };

  const caricaSedute = async (prestId) => {
    const r = await apiFetch(`/api/listino-sedute/${prestId}`);
    if (r.ok) { const d = await r.json(); setSeduteMap(m=>({...m,[prestId]:d})); }
  };
  const toggleSedute = (prestId) => {
    setSeduteExpanded(s => {
      const next = new Set(s);
      if (next.has(prestId)) { next.delete(prestId); } else { next.add(prestId); caricaSedute(prestId); }
      return next;
    });
  };
  const aggiungiSeduta = async (prestId) => {
    const nome = (newSedutaNome[prestId] || '').trim();
    if (!nome) return;
    await apiFetch('/api/listino-sedute', {method:'POST', body:JSON.stringify({prestazione_id:prestId,nome,ordine:seduteMap[prestId]?.length??0})});
    setNewSedutaNome(m=>({...m,[prestId]:''}));
    setSedutaFocus(null);
    await caricaSedute(prestId);
    if (!nomiSedute.includes(nome)) setNomiSedute(prev=>[nome,...prev]);
  };
  const eliminaSeduta = async (sedutaId, prestId) => {
    await apiFetch(`/api/listino-sedute/${sedutaId}`, {method:'DELETE'});
    await caricaSedute(prestId);
  };

  return (
    <div className="page">
      <div className="card">
        <div className="card-header">
          <div className="flex fac gap2">
            <div style={{position:"relative",width:220}}>
              <span style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:"var(--text3)"}}><I n="search" s={14}/></span>
              <input className="form-input" style={{paddingLeft:32}} placeholder="Cerca voce…" value={q} onChange={e=>setQ(e.target.value)}/>
            </div>
            {categorie.length>0 && (
              <select className="form-select" style={{width:160}} value={catFil} onChange={e=>setCatFil(e.target.value)}>
                <option value="">Tutte le categorie</option>
                {categorie.map(c=><option key={c} value={c}>{c}</option>)}
              </select>
            )}
            <span className="text-xs-muted">{filtered.length} voci</span>
          </div>
          <div className="flex fac gap2">
            <input type="file" ref={fileRef} accept=".xlsx,.xls,.ods,.csv" onChange={handleFileXlsx} style={{display:"none"}}/>
            <button className="btn btn-secondary" onClick={()=>fileRef.current?.click()}><I n="file" s={13}/> Importa XLSX</button>
            <button className="btn btn-secondary" onClick={scaricaListino} disabled={loading||items.length===0}><I n="file" s={13}/> Scarica listino</button>
            <button className="btn btn-primary" onClick={()=>setShowAdd(true)}><I n="plus" s={13}/> Aggiungi</button>
          </div>
        </div>
        <div className="table-wrap">
          {loading ? <div className="empty">Caricamento…</div>
           : items.length===0 ? <div className="empty">Listino vuoto — importa un file Excel o aggiungi manualmente.</div>
           : (
            <table>
              <thead><tr><th>Codice</th><th>Descrizione</th><th>Categoria</th><th>Prezzo</th><th>Costo mat.</th><th>Durata</th><th>Stato</th></tr></thead>
              <tbody>
                {filtered.map(i=>(
                  <React.Fragment key={i.id}>
                  <tr style={{opacity:i.attivo?1:.5}}>
                    <td className="text-xs-muted">{i.codice||"—"}</td>
                    <td className="font-bold text-sm" data-label="Descrizione">{i.descrizione}
                      {i.supplemento_importo!=null && <div style={{fontSize:10.5,fontWeight:600,color:'#92400e',marginTop:2}}>+ {eurIt(i.supplemento_importo)} · {i.supplemento_descrizione}</div>}
                    </td>
                    <td className="text-xs-muted" data-label="Categoria">{i.categoria||"—"}</td>
                    <td data-label="Prezzo"><strong>€{Number(i.prezzo).toLocaleString("it")}</strong></td>
                    <td className="text-xs-muted" data-label="Costo mat.">€{Number(i.costo_materiali_default||0).toLocaleString("it")}</td>
                    <td style={{minWidth:80}} data-label="Durata">
                      {editingDurata.id===i.id ? (
                        <input type="number" min={5} max={480} style={{width:60,fontSize:12,padding:'2px 4px',border:'1px solid var(--border)',borderRadius:4}}
                          value={editingDurata.valore}
                          onChange={e=>setEditingDurata(d=>({...d,valore:e.target.value}))}
                          onBlur={()=>salvaDurata(i.id,editingDurata.valore)}
                          onKeyDown={e=>{if(e.key==='Enter')salvaDurata(i.id,editingDurata.valore);if(e.key==='Escape')setEditingDurata({id:null,valore:''}); }}
                          autoFocus/>
                      ) : (
                        <span style={{cursor:'pointer',fontSize:12,color:'var(--text2)',borderBottom:'1px dashed var(--border)'}}
                          onClick={()=>setEditingDurata({id:i.id,valore:String(i.durata_minuti||30)})}
                          title="Clicca per modificare">
                          {i.durata_minuti||30} min
                        </span>
                      )}
                    </td>
                    <td style={{whiteSpace:'nowrap'}}>
                      <button className="btn btn-ghost btn-icon btn-sm" title="Modifica" onClick={()=>apriEdit(i)}><I n="edit" s={12}/></button>
                      <button className={`btn btn-sm ${i.attivo?"btn-secondary":"btn-danger"}`} style={{fontSize:11,marginLeft:4}} onClick={()=>toggleAttivo(i.id)}>
                        {i.attivo?"Attivo":"Disattivo"}
                      </button>
                      <button className="btn btn-sm btn-ghost" style={{fontSize:11,marginLeft:4,color:seduteExpanded.has(i.id)?"var(--accent)":"var(--text3)"}}
                        onClick={()=>toggleSedute(i.id)} title="Gestisci sedute predefinite">
                        Sedute{seduteMap[i.id]?.length?<span style={{marginLeft:3,background:"var(--accent)",color:"white",borderRadius:10,padding:"0 5px",fontSize:10}}>{seduteMap[i.id].length}</span>:null}
                      </button>
                    </td>
                  </tr>
                  {seduteExpanded.has(i.id) && (
                    <tr>
                      <td colSpan={7} style={{background:"#F8FAFC",padding:"12px 16px",borderBottom:"2px solid var(--border)"}}>
                        <div style={{fontSize:12,fontWeight:600,color:"var(--text2)",marginBottom:8}}>Sedute predefinite — {i.descrizione}</div>
                        <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:10}}>
                          {(seduteMap[i.id]||[]).map((s,idx)=>(
                            <span key={s.id} style={{display:"flex",alignItems:"center",gap:4,background:"#E0F2FE",border:"1px solid #BAE6FD",borderRadius:20,padding:"3px 10px",fontSize:11}}>
                              <span style={{color:"#0369A1",fontWeight:600}}>{idx+1}.</span>
                              <span>{s.nome}</span>
                              {s.durata_minuti&&<span style={{color:"var(--text3)",marginLeft:2}}>{s.durata_minuti}min</span>}
                              <button style={{background:"none",border:"none",cursor:"pointer",color:"#94A3B8",padding:"0 2px",lineHeight:1,fontSize:14}} onClick={()=>eliminaSeduta(s.id,i.id)}>×</button>
                            </span>
                          ))}
                          {(!seduteMap[i.id]||seduteMap[i.id].length===0)&&(
                            <span style={{fontSize:12,color:"var(--text3)",fontStyle:"italic"}}>Nessuna seduta definita</span>
                          )}
                        </div>
                        <div style={{display:"flex",gap:6,alignItems:"center",position:"relative"}}>
                          <div style={{position:"relative",flex:1,maxWidth:300}}>
                            <input className="form-input" style={{fontSize:12,width:"100%"}}
                              placeholder="Nome seduta (es. Prima seduta, Presa impronte…)"
                              value={newSedutaNome[i.id]||''}
                              onChange={e=>setNewSedutaNome(m=>({...m,[i.id]:e.target.value}))}
                              onFocus={()=>setSedutaFocus(i.id)}
                              onBlur={()=>setTimeout(()=>setSedutaFocus(null),150)}
                              onKeyDown={e=>{if(e.key==='Enter')aggiungiSeduta(i.id);}}/>
                            {sedutaFocus===i.id && nomiSedute.filter(n=>!(newSedutaNome[i.id])||n.toLowerCase().includes((newSedutaNome[i.id]||'').toLowerCase())).length>0 && (
                              <div style={{position:"absolute",zIndex:500,top:"100%",left:0,right:0,background:"white",
                                border:"1px solid var(--border)",borderRadius:6,boxShadow:"0 4px 16px rgba(0,0,0,.12)",
                                maxHeight:180,overflowY:"auto"}}>
                                {nomiSedute
                                  .filter(n=>!(newSedutaNome[i.id])||n.toLowerCase().includes((newSedutaNome[i.id]||'').toLowerCase()))
                                  .slice(0,15)
                                  .map((n,idx)=>(
                                    <div key={idx}
                                      onMouseDown={()=>{setNewSedutaNome(m=>({...m,[i.id]:n}));setSedutaFocus(null);}}
                                      style={{padding:"6px 10px",cursor:"pointer",fontSize:12,
                                        borderBottom:"1px solid var(--border)",
                                        background:"white"}}
                                      onMouseEnter={e=>e.currentTarget.style.background='var(--surface)'}
                                      onMouseLeave={e=>e.currentTarget.style.background='white'}>
                                      {n}
                                    </div>
                                  ))}
                              </div>
                            )}
                          </div>
                          <button className="btn btn-primary btn-sm" style={{fontSize:11}} onClick={()=>aggiungiSeduta(i.id)}
                            disabled={!(newSedutaNome[i.id]||'').trim()}>
                            <I n="plus" s={11}/> Aggiungi
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal aggiunta manuale */}
      {showAdd && (
        <div className="overlay"><div className="modal">
          <div className="modal-header"><div className="modal-title">Nuova voce listino</div><button className="btn btn-ghost btn-icon" onClick={()=>setShowAdd(false)}><I n="x"/></button></div>
          <div className="modal-body">
            <div className="form-group"><label className="form-label">Descrizione *</label><input className="form-input" value={form.descrizione} onChange={e=>setForm({...form,descrizione:e.target.value})} autoFocus placeholder="Es. Detartrasi completa"/></div>
            <div className="form-row mb3">
              <div className="form-group"><label className="form-label">Prezzo € *</label><input type="number" className="form-input" value={form.prezzo} onChange={e=>setForm({...form,prezzo:e.target.value})}/></div>
              <div className="form-group"><label className="form-label">Costo materiali €</label><input type="number" className="form-input" value={form.costo_materiali_default} onChange={e=>setForm({...form,costo_materiali_default:e.target.value})}/></div>
            </div>
            <div className="form-row mb3">
              <div className="form-group"><label className="form-label">Categoria</label><input className="form-input" value={form.categoria} onChange={e=>setForm({...form,categoria:e.target.value})} placeholder="Es. Igiene, Endodonzia…"/></div>
              <div className="form-group"><label className="form-label">Codice</label><input className="form-input" value={form.codice} onChange={e=>setForm({...form,codice:e.target.value})}/></div>
            </div>
            <div className="form-group">
              <label className="form-label">Durata (minuti)</label>
              <input type="number" min={5} max={480} className="form-input" value={form.durata_minuti} onChange={e=>setForm({...form,durata_minuti:e.target.value})} placeholder="30"/>
              <div style={{fontSize:11,color:'var(--text3)',marginTop:3}}>Usata per calcolare l'orario di fine in agenda</div>
            </div>
            <div className="form-row" style={{marginTop:12}}>
              <div className="form-group"><label className="form-label">Supplemento opzionale</label><input className="form-input" value={form.supplemento_descrizione} onChange={e=>setForm({...form,supplemento_descrizione:e.target.value})} placeholder="Es. Con stabilizzazione su locator"/></div>
              <div className="form-group"><label className="form-label">Importo supplemento €</label><input type="number" className="form-input" value={form.supplemento_importo} onChange={e=>setForm({...form,supplemento_importo:e.target.value})} placeholder="vuoto = nessuno"/></div>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={()=>setShowAdd(false)}>Annulla</button>
            <button className="btn btn-primary" onClick={aggiungiVoce} disabled={saving||!form.descrizione||!form.prezzo}><I n="check" s={13}/> Salva</button>
          </div>
        </div></div>
      )}

      {/* Modal modifica voce */}
      {editItem && (
        <div className="overlay"><div className="modal">
          <div className="modal-header"><div className="modal-title">Modifica — {editItem.descrizione}</div><button className="btn btn-ghost btn-icon" onClick={()=>setEditItem(null)}><I n="x"/></button></div>
          <div className="modal-body">
            <div className="form-group mb3"><label className="form-label">Descrizione *</label><input className="form-input" value={editForm.descrizione} onChange={e=>setEditForm(f=>({...f,descrizione:e.target.value}))} autoFocus/></div>
            <div className="form-row mb3">
              <div className="form-group"><label className="form-label">Prezzo € *</label><input type="number" className="form-input" value={editForm.prezzo} onChange={e=>setEditForm(f=>({...f,prezzo:e.target.value}))}/></div>
              <div className="form-group"><label className="form-label">Costo materiali €</label><input type="number" className="form-input" value={editForm.costo_materiali_default} onChange={e=>setEditForm(f=>({...f,costo_materiali_default:e.target.value}))}/></div>
            </div>
            <div className="form-row mb3">
              <div className="form-group"><label className="form-label">Categoria</label><input className="form-input" value={editForm.categoria} onChange={e=>setEditForm(f=>({...f,categoria:e.target.value}))}/></div>
              <div className="form-group"><label className="form-label">Codice</label><input className="form-input" value={editForm.codice} onChange={e=>setEditForm(f=>({...f,codice:e.target.value}))}/></div>
            </div>
            <div className="form-group">
              <label className="form-label">Durata (minuti)</label>
              <input type="number" min={5} max={480} className="form-input" value={editForm.durata_minuti} onChange={e=>setEditForm(f=>({...f,durata_minuti:e.target.value}))}/>
            </div>
            <div className="form-row" style={{marginTop:12}}>
              <div className="form-group"><label className="form-label">Supplemento opzionale</label><input className="form-input" value={editForm.supplemento_descrizione} onChange={e=>setEditForm(f=>({...f,supplemento_descrizione:e.target.value}))} placeholder="Es. Con stabilizzazione su locator"/></div>
              <div className="form-group"><label className="form-label">Importo supplemento €</label><input type="number" className="form-input" value={editForm.supplemento_importo} onChange={e=>setEditForm(f=>({...f,supplemento_importo:e.target.value}))} placeholder="vuoto = nessuno"/></div>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={()=>setEditItem(null)}>Annulla</button>
            <button className="btn btn-primary" onClick={salvaEdit} disabled={!editForm.descrizione||!editForm.prezzo}><I n="check" s={13}/> Salva</button>
          </div>
        </div></div>
      )}

      {/* Modal import XLSX */}
      {showImport && (
        <div className="overlay"><div className="modal">
          <div className="modal-header">
            <div className="modal-title">Importa listino XLSX</div>
            <button className="btn btn-ghost btn-icon" onClick={()=>{setShowImport(false);setImportResult(null);}}><I n="x"/></button>
          </div>
          <div className="modal-body">
            {importResult ? (
              <div>
                <div style={{background:"#DCFCE7",border:"1px solid #BBF7D0",borderRadius:8,padding:"10px 14px",color:"#15803D",fontSize:13,marginBottom:12}}>
                  ✓ Importazione completata
                </div>
                <div style={{fontSize:13,lineHeight:2.2}}>
                  <div>✅ Importate: <strong>{importResult.ok}</strong></div>
                  {importResult.dup>0 && <div>⚠️ Duplicate saltate: <strong>{importResult.dup}</strong></div>}
                  {importResult.err>0 && <div>❌ Errori: <strong>{importResult.err}</strong></div>}
                </div>
              </div>
            ) : (
              <>
                {/* Intestazioni colonne rilevate dal file */}
                <div style={{marginBottom:14,fontSize:12,background:"#F8FAFC",border:"1px solid var(--border)",borderRadius:6,padding:"8px 12px"}}>
                  <div style={{color:"var(--text3)",marginBottom:4,fontWeight:600}}>Colonne rilevate nel file:</div>
                  <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>
                    {detectedHeaders.map(h=>(
                      <span key={h} style={{background:"#E2E8F0",borderRadius:10,padding:"1px 9px",fontSize:11,color:"#475569"}}>{h}</span>
                    ))}
                  </div>
                </div>

                {importRows.length === 0 ? (
                  <div style={{background:"#FEF2F2",border:"1px solid #FECACA",borderRadius:8,padding:"10px 14px",color:"#B91C1C",fontSize:13}}>
                    ⚠️ Nessuna voce riconosciuta. Il sistema cerca le colonne di descrizione con questi nomi (case insensitive): <br/>
                    <em>descrizione, denominazione, nome, prestazione, voce, atto, titolo</em><br/>
                    e per il prezzo: <em>prezzo, tariffa, importo, tariffario, euro</em>.<br/><br/>
                    Dimmi i nomi esatti delle colonne che vedi sopra e aggiorno il mappatore.
                  </div>
                ) : (
                  <div style={{fontSize:13,marginBottom:12}}>
                    <div style={{marginBottom:8}}>Trovate <strong>{importRows.length}</strong> voci valide.</div>
                    <div style={{background:"var(--surface2)",borderRadius:6,padding:"8px 12px",fontSize:12,lineHeight:1.9}}>
                      {importRows.slice(0,3).map((r,i)=>(
                        <div key={i}>{r.codice?`[${r.codice}] `:''}<strong>{r.descrizione}</strong>{r.prezzo?` — €${r.prezzo}`:''}
                          {r.categoria?<span style={{color:'var(--text3)'}}> · {r.categoria}</span>:null}
                        </div>
                      ))}
                      {importRows.length>3 && <div style={{color:'var(--text3)'}}>… e altre {importRows.length-3} voci</div>}
                    </div>
                  </div>
                )}

                {importProg!==null && (
                  <div style={{marginBottom:12}}>
                    <div style={{fontSize:12,color:"var(--text2)",marginBottom:5}}>Importazione… {importProg}/{importRows.length}</div>
                    <div style={{background:"var(--surface2)",borderRadius:4,height:6,overflow:"hidden"}}>
                      <div style={{height:"100%",background:"var(--accent)",width:`${(importProg/importRows.length)*100}%`,transition:"width .1s"}}/>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={()=>{setShowImport(false);setImportResult(null);}}>
              {importResult?"Chiudi":"Annulla"}
            </button>
            {!importResult && (
              <button className="btn btn-primary" onClick={eseguiImport} disabled={importProg!==null||importRows.length===0}>
                <I n="check" s={13}/> Importa {importRows.length} voci
              </button>
            )}
          </div>
        </div></div>
      )}
    </div>
  );
}

// ─── PIANI PAGE ───────────────────────────────────────────────────────────────
function PianiPage({ pazienti, piani, onOpen }) {
  return (
    <div className="page">
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Paziente</th><th>Lavori</th><th>Eseguiti</th><th>Da fare</th><th>Residuo</th><th>Score</th><th></th></tr></thead>
            <tbody>
              {pazienti.map(p=>{
                const ll=piani[p.id]||[];
                if(!ll.length) return null;
                const eseg=ll.filter(l=>l.stato==="eseguito").length;
                const res=ll.filter(l=>l.stato==="da_fare").reduce((s,l)=>s+l.prezzo,0);
                return (
                  <tr key={p.id} className="clickable" onClick={()=>onOpen(p)}>
                    <td><strong>{p.cognome} {p.nome}</strong></td>
                    <td data-label="Lavori">{ll.length}</td>
                    <td data-label="Eseguiti"><span className="badge bg-green">{eseg}</span></td>
                    <td data-label="Da fare"><span className="badge bg-orange">{ll.length-eseg}</span></td>
                    <td data-label="Residuo"><strong>€{res.toLocaleString("it")}</strong></td>
                    <td data-label="Score"><div className={`score ${scoreBadge(p.score)}`}>{p.score}</div></td>
                    <td><button className="btn btn-sm btn-secondary" onClick={e=>{e.stopPropagation();onOpen(p);}}>Apri</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// Colore per categoria di prestazione (listino) negli slot dell'Agenda — un colore
// diverso a colpo d'occhio per ogni categoria, indipendente dallo stato dell'appuntamento
// (che resta prioritario: no-show/arrivato/in cura/ecc. hanno sempre il loro colore).
const CATEGORIA_COLORI = {
  'Anestesia':                     { bg:'#FEE2E2', color:'#B91C1C', border:'#EF4444' },
  'Chirurgia':                     { bg:'#FFEDD5', color:'#9A3412', border:'#F97316' },
  'Endodonzia':                    { bg:'#FEF9C3', color:'#854D0E', border:'#EAB308' },
  'Igiene e Prevenzione':          { bg:'#CCFBF1', color:'#0F766E', border:'#14B8A6' },
  'Implantologia':                 { bg:'#DCFCE7', color:'#15803D', border:'#22C55E' },
  'Intarsi e Restauri Indiretti':  { bg:'#ECFCCB', color:'#4D7C0F', border:'#84CC16' },
  'Medicina Estetica':             { bg:'#FCE7F3', color:'#9D174D', border:'#EC4899' },
  'Ortodonzia':                    { bg:'#DBEAFE', color:'#1D4ED8', border:'#3B82F6' },
  'Otturazioni e Conservativa':    { bg:'#CFFAFE', color:'#0E7490', border:'#06B6D4' },
  'Pacchetti e Piani':             { bg:'#E2E8F0', color:'#334155', border:'#64748B' },
  'Protesi':                       { bg:'#EDE9FE', color:'#5B21B6', border:'#8B5CF6' },
  'Protesi Fissa':                 { bg:'#E0E7FF', color:'#3730A3', border:'#6366F1' },
  'Protesi Totale e Scheletrata':  { bg:'#F5E6D3', color:'#78350F', border:'#B45309' },
};
const CATEGORIA_DEFAULT = { bg:'#F1F5F9', color:'#475569', border:'#94A3B8' };
const coloreCategoria = (cat) => CATEGORIA_COLORI[cat] || CATEGORIA_DEFAULT;
// Elenco leggibile di tutte le prestazioni collegate a un appuntamento (es. "Igiene + Otturazione")
const prestazioniTesto = (app) => app.prestazioni?.length ? app.prestazioni.map(p=>p.nome).join(' + ') : app.prestazione_nome;

// ─── LISTA D'ATTESA PAGE ─────────────────────────────────────────────────────
function ListaAttesaPage() {
  const TIPI = ['igiene','produzione','estetica','acquisizione','urgenza'];
  const tipoLabel = {igiene:'Igiene',produzione:'Produzione',estetica:'Estetica',acquisizione:'Acquisizione',urgenza:'Urgenza'};
  const [lista, setLista]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroStato, setFiltroStato] = useState('in_attesa');
  const [showForm, setShowForm]   = useState(false);
  const [pazienti, setPazienti]   = useState([]);
  const [pazSearch, setPazSearch] = useState('');
  const [pazResults, setPazResults] = useState([]);
  const [pazSel, setPazSel]       = useState(null);
  const [listino, setListino]     = useState([]);
  const [form, setForm] = useState({ tipo:'igiene', prestazione_id:'', note:'' });
  const [saving, setSaving]       = useState(false);
  const [err, setErr]             = useState('');

  const carica = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filtroTipo)  params.set('tipo', filtroTipo);
    if (filtroStato) params.set('stato', filtroStato);
    const r = await apiFetch(`/api/lista-attesa?${params}`);
    if (r.ok) setLista(await r.json());
    setLoading(false);
  };

  useEffect(() => { carica(); }, [filtroTipo, filtroStato]);

  useEffect(() => {
    apiFetch('/api/pazienti').then(async r => { if (r.ok) setPazienti(await r.json()); });
    apiFetch('/api/prestazioni/listino').then(async r => { if (r.ok) setListino(await r.json()); });
  }, []);

  // Ricerca pazienti
  useEffect(() => {
    if (pazSearch.length < 2) { setPazResults([]); return; }
    const q = pazSearch.toLowerCase();
    setPazResults(pazienti.filter(p =>
      (p.cognome+' '+p.nome).toLowerCase().includes(q) ||
      (p.nome+' '+p.cognome).toLowerCase().includes(q)
    ).slice(0,8));
  }, [pazSearch, pazienti]);

  const aggiungi = async () => {
    if (!pazSel) { setErr('Seleziona un paziente'); return; }
    setErr(''); setSaving(true);
    const r = await apiFetch('/api/lista-attesa', {
      method:'POST',
      body: JSON.stringify({
        paziente_id: pazSel.id,
        tipo: form.tipo,
        prestazione_id: form.prestazione_id || null,
        note: form.note || null,
      }),
    });
    const d = await r.json();
    setSaving(false);
    if (!r.ok) { setErr(d.error || 'Errore'); return; }
    setShowForm(false);
    setPazSel(null); setPazSearch('');
    setForm({ tipo:'igiene', prestazione_id:'', note:'' });
    carica();
  };

  const aggiornaStato = async (id, stato) => {
    await apiFetch(`/api/lista-attesa/${id}`, { method:'PUT', body: JSON.stringify({ stato }) });
    carica();
  };

  const statoLabel = { in_attesa:'In attesa', contattato:'Contattato', prenotato:'Prenotato', rimosso:'Rimosso' };
  const statoCls   = { in_attesa:'bg-orange', contattato:'bg-blue', prenotato:'bg-green', rimosso:'bg-red' };

  return (
    <div className="page">
      {/* Toolbar */}
      <div style={{display:'flex',gap:10,marginBottom:16,flexWrap:'wrap',alignItems:'center'}}>
        <select className="form-input" style={{width:150}} value={filtroTipo} onChange={e=>setFiltroTipo(e.target.value)}>
          <option value="">Tutti i tipi</option>
          {TIPI.map(t => <option key={t} value={t}>{tipoLabel[t]}</option>)}
        </select>
        <select className="form-input" style={{width:150}} value={filtroStato} onChange={e=>setFiltroStato(e.target.value)}>
          <option value="in_attesa">In attesa</option>
          <option value="">Tutti gli stati</option>
          <option value="contattato">Contattato</option>
          <option value="prenotato">Prenotato</option>
          <option value="rimosso">Rimosso</option>
        </select>
        <button className="btn btn-primary btn-sm" style={{marginLeft:'auto'}} onClick={()=>setShowForm(v=>!v)}>
          <I n="plus" s={14}/> Aggiungi paziente
        </button>
      </div>

      {/* Form aggiunta */}
      {showForm && (
        <div className="card mb4" style={{padding:16}}>
          <div className="card-title mb2" style={{fontSize:14}}>Nuovo paziente in lista d'attesa</div>
          {err && <div className="badge bg-red mb2">{err}</div>}
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:10,marginBottom:10}}>
            {/* Ricerca paziente */}
            <div style={{gridColumn:'1/-1',position:'relative'}}>
              <input className="form-input" placeholder="Cerca paziente…" value={pazSel ? `${pazSel.cognome} ${pazSel.nome}` : pazSearch}
                onChange={e=>{ setPazSel(null); setPazSearch(e.target.value); }}
              />
              {pazResults.length>0 && !pazSel && (
                <div style={{position:'absolute',top:'100%',left:0,right:0,background:'var(--white)',border:'1px solid var(--border)',borderRadius:6,zIndex:50,maxHeight:200,overflowY:'auto'}}>
                  {pazResults.map(p => (
                    <div key={p.id} style={{padding:'7px 12px',cursor:'pointer',fontSize:13}}
                      onClick={()=>{ setPazSel(p); setPazSearch(''); setPazResults([]); }}>
                      {p.cognome} {p.nome} {p.telefono && <span style={{color:'var(--slate)',marginLeft:6}}>{p.telefono}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="form-label">Tipo appuntamento</label>
              <select className="form-input" value={form.tipo} onChange={e=>setForm(f=>({...f,tipo:e.target.value}))}>
                {TIPI.map(t=><option key={t} value={t}>{tipoLabel[t]}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Prestazione (opz.)</label>
              <select className="form-input" value={form.prestazione_id} onChange={e=>setForm(f=>({...f,prestazione_id:e.target.value}))}>
                <option value="">— nessuna —</option>
                {listino.filter(l=>!filtroTipo||l.categoria?.toLowerCase()===filtroTipo).map(l=>(
                  <option key={l.id} value={l.id}>{l.descrizione}</option>
                ))}
              </select>
            </div>
            <div style={{gridColumn:'1/-1'}}>
              <label className="form-label">Note</label>
              <input className="form-input" placeholder="es. disponibile solo il pomeriggio…" value={form.note}
                onChange={e=>setForm(f=>({...f,note:e.target.value}))}/>
            </div>
          </div>
          <div style={{display:'flex',gap:8}}>
            <button className="btn btn-primary btn-sm" onClick={aggiungi} disabled={saving}>
              {saving ? 'Salvataggio…' : 'Aggiungi in lista'}
            </button>
            <button className="btn btn-ghost btn-sm" onClick={()=>{ setShowForm(false); setErr(''); }}>Annulla</button>
          </div>
        </div>
      )}

      {/* Tabella */}
      {loading ? <div className="empty">Caricamento…</div> : lista.length === 0 ? (
        <div className="empty">
          <I n="calendar" s={32}/><br/>Nessun paziente in lista d'attesa
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th><th>Paziente</th><th>Tipo</th><th>Prestazione</th>
                  <th>In lista dal</th><th>App. già fissato</th><th>Note</th><th>Stato</th><th></th>
                </tr>
              </thead>
              <tbody>
                {lista.map((r,i) => (
                  <tr key={r.id}>
                    <td className="text-muted" style={{fontSize:12}}>{i+1}</td>
                    <td>
                      <div className="font-bold" style={{fontSize:13}}>{r.paziente_nome}</div>
                      {r.paziente_tel && (
                        <a href={`https://wa.me/${r.paziente_tel.replace(/\D/g,'').replace(/^(?!39)/,'39')}`}
                          target="_blank" rel="noreferrer" style={{fontSize:11,color:'var(--azzurro)'}}>
                          {r.paziente_tel}
                        </a>
                      )}
                    </td>
                    <td><span className="badge bg-blue" style={{fontSize:11}}>{tipoLabel[r.tipo]||r.tipo}</span></td>
                    <td style={{fontSize:12,color:'var(--slate)'}}>{r.prestazione_nome || '—'}</td>
                    <td style={{fontSize:12}}>
                      {new Date(r.data_richiesta+'T12:00:00').toLocaleDateString('it-IT',{day:'numeric',month:'short',year:'numeric'})}
                    </td>
                    <td style={{fontSize:12}}>
                      {r.appuntamento_data
                        ? `${new Date(r.appuntamento_data+'T12:00:00').toLocaleDateString('it-IT',{day:'numeric',month:'short'})} ${r.appuntamento_ora?.slice(0,5)||''}`
                        : <span className="text-muted">—</span>}
                    </td>
                    <td style={{fontSize:12,maxWidth:140,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}
                      title={r.note}>{r.note||'—'}</td>
                    <td><span className={`badge ${statoCls[r.stato]||''}`} style={{fontSize:11}}>{statoLabel[r.stato]||r.stato}</span></td>
                    <td>
                      <div style={{display:'flex',gap:4}}>
                        {r.stato === 'in_attesa' && (
                          <button className="btn btn-secondary btn-sm" style={{fontSize:11,padding:'2px 8px'}}
                            onClick={()=>aggiornaStato(r.id,'contattato')}>Contattato</button>
                        )}
                        {(r.stato === 'in_attesa' || r.stato === 'contattato') && (
                          <button className="btn btn-primary btn-sm" style={{fontSize:11,padding:'2px 8px'}}
                            onClick={()=>aggiornaStato(r.id,'prenotato')}>Prenotato</button>
                        )}
                        {r.stato !== 'rimosso' && (
                          <button className="btn btn-ghost btn-sm" style={{fontSize:11,padding:'2px 8px',color:'var(--danger)'}}
                            onClick={()=>aggiornaStato(r.id,'rimosso')}>Rimuovi</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── AGENDA PAGE ─────────────────────────────────────────────────────────────
function AgendaPage({ onOpenPaz }) {
  const oggi = new Date().toISOString().slice(0,10);
  const [data, setData] = useState(oggi);
  const [appuntamenti, setAppuntamenti] = useState([]);
  const [colonneRiuniti, setColonneRiuniti] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({riunito:"",start_time:"09:00",end_time:"10:00"});
  const [pazSearch, setPazSearch] = useState("");
  const [pazResults, setPazResults] = useState([]);
  const [pazSel, setPazSel] = useState(null);
  const [pianoItems, setPianoItems] = useState([]);
  const [pianoLoading, setPianoLoading] = useState(false);
  const [lavSel, setLavSel] = useState("");
  const [durata, setDurata] = useState(60);
  const [listinoAg, setListinoAg] = useState([]);
  const [prestSelAg, setPrestSelAg] = useState(null);
  const [altrePrestazioniAg, setAltrePrestazioniAg] = useState([]); // prestazioni aggiuntive oltre a quella principale
  const [prestSearchAg, setPrestSearchAg] = useState("");
  const [prestFocusAg, setPrestFocusAg] = useState(false);
  const [seduteAg, setSeduteAg] = useState([]);
  const [sedutaSelAg, setSedutaSelAg] = useState("");
  const [saving, setSaving] = useState(false);
  const [errModal, setErrModal] = useState("");
  const [showIcsImport, setShowIcsImport] = useState(false);
  const [icsResult, setIcsResult] = useState(null);
  const [icsPreview, setIcsPreview] = useState(null);
  const [icsRaw, setIcsRaw] = useState('');
  const [icsLoading, setIcsLoading] = useState(false);
  const icsImportRef = useRef(null);
  const [editApp, setEditApp] = useState(null);
  const [editForm, setEditForm] = useState({riunito:'',data:'',start_time:'',end_time:'',tipo:'produzione',note:''});
  const [editPrestazioni, setEditPrestazioni] = useState([]); // prestazioni collegate all'appuntamento in modifica
  const [editSaving, setEditSaving] = useState(false);
  const [editErr, setEditErr] = useState('');
  const [selStart, setSelStart] = useState(null);
  const [selEnd, setSelEnd]     = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const isDraggingRef = useRef(false);
  const selStartRef   = useRef(null);
  const selEndRef     = useRef(null);
  const [vista, setVista] = useState('giorno');
  const [appMulti, setAppMulti] = useState([]);
  // Su mobile forza sempre la vista giorno (settimana/mese hanno scroll laterale)
  useEffect(() => {
    const mq = window.matchMedia('(max-width:1024px)');
    const check = (e) => { if (e.matches) setVista('giorno'); };
    if (mq.matches) setVista('giorno');
    mq.addEventListener('change', check);
    return () => mq.removeEventListener('change', check);
  }, []);
  const [loadingMulti, setLoadingMulti] = useState(false);
  const [showSearch, setShowSearch]     = useState(false);
  const [searchQ, setSearchQ]           = useState('');
  const [searchRes, setSearchRes]       = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [suggeritiSlot, setSuggeritiSlot] = useState([]);
  const [suggeritiTipo, setSuggeritiTipo] = useState('');

  const tipoClass = {igiene:"slot-igiene",produzione:"slot-produzione",estetica:"slot-estetica",acquisizione:"slot-acquisizione"};
  const tipoLabel = {igiene:"Igiene",produzione:"Produzione",estetica:"Estetica",acquisizione:"Acquisizione"};

  useEffect(() => {
    apiFetch("/api/riuniti").then(r=>r.json()).then(d=>{
      if (Array.isArray(d)) setColonneRiuniti(d.map(r=>r.nome));
    });
    apiFetch("/api/prestazioni/listino?tutti=1").then(r=>r.json()).then(d=>{
      setListinoAg(Array.isArray(d) ? d.filter(i=>i.attivo) : []);
    });
  }, []);

  // Carica sedute quando si seleziona una prestazione nel modal
  useEffect(() => {
    if (!prestSelAg) { setSeduteAg([]); setSedutaSelAg(""); return; }
    apiFetch(`/api/listino-sedute/${prestSelAg.id}`)
      .then(r=>r.json())
      .then(d => setSeduteAg(Array.isArray(d) ? d : []));
  }, [prestSelAg]);

  const firstLoad = useRef(true);
  const carica = async (d) => {
    if (firstLoad.current) { setLoading(true); firstLoad.current = false; }
    const r = await apiFetch(`/api/appuntamenti?data=${d}`);
    const res = await r.json();
    setAppuntamenti(Array.isArray(res) ? res : []);
    setLoading(false);
  };

  useEffect(() => { carica(data); }, [data]);

  useEffect(() => {
    if (pazSearch.length < 2) { setPazResults([]); return; }
    clearTimeout(window._pazAgTimer);
    window._pazAgTimer = setTimeout(async () => {
      const mio = window._pazAgReq = (window._pazAgReq||0) + 1;
      const r = await apiFetch(`/api/pazienti?search=${encodeURIComponent(pazSearch)}`);
      const d = await r.json();
      if (mio !== window._pazAgReq) return;
      setPazResults(Array.isArray(d) ? d.slice(0,6) : []);
    }, 300);
  }, [pazSearch]);

  // Carica piano di cura quando si seleziona un paziente
  useEffect(() => {
    if (!pazSel) { setPianoItems([]); setLavSel(""); return; }
    setPianoLoading(true);
    apiFetch(`/api/piani/${pazSel.id}`).then(r=>r.json()).then(d=>{
      const daFare = (Array.isArray(d) ? d : []).filter(l=>l.stato==="da_fare");
      setPianoItems(daFare);
      setLavSel(daFare.length ? String(daFare[0].id) : "");
      setPianoLoading(false);
    });
  }, [pazSel]);

  // Quando si seleziona un lavoro dal piano, cerca la prestazione corrispondente nel listino
  // e imposta prestSelAg → fa scattare il caricamento delle sedute in automatico
  useEffect(() => {
    if (!lavSel || pianoItems.length === 0 || listinoAg.length === 0) return;
    const lavoro = pianoItems.find(l => String(l.id) === lavSel);
    if (!lavoro) return;
    let prest = lavoro.prestazione_id ? listinoAg.find(p => p.id === lavoro.prestazione_id) : null;
    if (!prest) {
      const d = lavoro.descrizione.toLowerCase();
      prest = listinoAg.find(p => d.includes(p.descrizione.toLowerCase()))
           || listinoAg.find(p => p.descrizione.toLowerCase().includes(d));
    }
    if (prest) {
      setPrestSelAg(prest);
      setPrestSearchAg('');
    }
  }, [lavSel]);

  // Calcola end_time da start_time + durata impostata dall'operatore (le prestazioni extra sono solo indicative, non influenzano la durata)
  useEffect(() => {
    if (!form.start_time) return;
    const [h, m] = form.start_time.split(":").map(Number);
    const totMin = h * 60 + m + durata;
    const endH = Math.floor(totMin / 60);
    const endM = totMin % 60;
    setForm(f=>({...f, end_time:`${String(endH).padStart(2,"0")}:${String(endM).padStart(2,"0")}`}));
  }, [form.start_time, durata]);

  const navGiorno = (delta) => {
    const d = new Date(data + "T12:00:00");
    if (vista === 'settimana') d.setDate(d.getDate() + delta * 7);
    else if (vista === 'mese') d.setMonth(d.getMonth() + delta);
    else d.setDate(d.getDate() + delta);
    setData(d.toISOString().slice(0,10));
  };

  const chiudiModal = () => {
    setShowModal(false); setPazSearch(""); setPazSel(null); setErrModal("");
    setPianoItems([]); setLavSel(""); setDurata(60);
    setPrestSelAg(null); setPrestSearchAg(""); setSeduteAg([]); setSedutaSelAg(""); setAltrePrestazioniAg([]);
    setForm({riunito:"",start_time:"09:00",end_time:"10:00",tipo:"produzione",noteLibere:"",tecnico_presente:false});
    setSelStart(null); setSelEnd(null); setIsDragging(false);
    isDraggingRef.current = false; selStartRef.current = null; selEndRef.current = null;
  };

  const salva = async () => {
    if (!pazSel || !form.riunito || !form.start_time) { setErrModal("Completa i campi obbligatori"); return; }
    const lavoro = pianoItems.find(l=>String(l.id)===lavSel);
    const sedutaNome = seduteAg.find(s=>String(s.id)===sedutaSelAg)?.nome || "";
    const noteFinale = sedutaNome ? sedutaNome : (lavoro ? lavoro.descrizione : "");
    const notaManuale = form.noteLibere?.trim() || "";
    const prestazioneIds = [prestSelAg?.id, ...altrePrestazioniAg.map(p=>p.id)].filter(Boolean);
    const payload = {
      ...form,
      paziente_id: pazSel.id,
      data,
      tipo: form.tipo || "produzione",
      note: notaManuale || noteFinale,
      prestazione_id: prestSelAg?.id || null,
      prestazione_ids: prestazioneIds,
    };
    setSaving(true); setErrModal("");
    const r = await apiFetch("/api/appuntamenti", { method:"POST", body:JSON.stringify(payload) });
    const res = await r.json();
    if (!r.ok) { setErrModal(res.error||"Errore"); setSaving(false); return; }
    setSaving(false); chiudiModal(); carica(data);
  };

  const cambiaStato = async (id, stato) => {
    await apiFetch(`/api/appuntamenti/${id}/stato`, {method:"PUT", body:JSON.stringify({stato})});
    carica(data);
  };

  const inviaReminder = async (id) => {
    const r = await apiFetch(`/api/appuntamenti/${id}/reminder`, {method:"POST"});
    const d = await r.json();
    if (!r.ok) alert(d.error || 'Errore invio WA');
    else carica(data);
  };

  const cancella = async (id) => {
    if (!window.confirm("Eliminare questo appuntamento?")) return;
    const r = await apiFetch(`/api/appuntamenti/${id}`, {method:"DELETE"});
    const d = await r.json().catch(() => ({}));
    if (d.suggeriti?.length) { setSuggeritiSlot(d.suggeriti); setSuggeritiTipo(d.tipo || ''); }
    carica(data);
  };

  const apriModifica = (a) => {
    setEditApp(a);
    setEditForm({
      riunito: a.riunito,
      data: a.data?.slice(0,10) || data,
      start_time: a.start_time?.slice(0,5) || '',
      end_time: a.end_time?.slice(0,5) || '',
      tipo: a.tipo || 'produzione',
      note: a.note || '',
      tecnico_presente: !!a.tecnico_presente,
    });
    setEditPrestazioni(a.prestazioni || []);
    setEditErr('');
  };

  const salvaModifica = async () => {
    setEditSaving(true); setEditErr('');
    const r = await apiFetch(`/api/appuntamenti/${editApp.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...editForm, prestazione_ids: editPrestazioni.map(p=>p.id) }),
    });
    const res = await r.json();
    if (!r.ok) { setEditErr(res.error || 'Errore'); setEditSaving(false); return; }
    setEditSaving(false); setEditApp(null); carica(data);
  };

  // ── Helper date per vista settimana/mese ───────────────────────────────────
  const addDaysAg = (ds, n) => { const d = new Date(ds+'T12:00:00'); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };
  const getLunediAg = (ds) => { const d = new Date(ds+'T12:00:00'), w = d.getDay(); d.setDate(d.getDate()-(w===0?6:w-1)); return d.toISOString().slice(0,10); };

  useEffect(() => {
    if (vista === 'giorno') { setAppMulti([]); return; }
    let dal, al;
    if (vista === 'settimana') {
      dal = getLunediAg(data); al = addDaysAg(dal, 6);
    } else {
      const dm = new Date(data+'T12:00:00');
      const primo = new Date(dm.getFullYear(), dm.getMonth(), 1);
      const dow = primo.getDay();
      const startD = new Date(primo); startD.setDate(1-(dow===0?6:dow-1));
      dal = startD.toISOString().slice(0,10);
      al = addDaysAg(dal, 41);
    }
    setLoadingMulti(true);
    apiFetch(`/api/appuntamenti?dal=${dal}&al=${al}`)
      .then(r => r.json())
      .then(d => { setAppMulti(Array.isArray(d) ? d : []); setLoadingMulti(false); })
      .catch(() => setLoadingMulti(false));
  }, [data, vista]);

  useEffect(() => {
    if (!showSearch || searchQ.trim().length < 2) { setSearchRes([]); return; }
    setSearchLoading(true);
    clearTimeout(window._agSearchTimer);
    window._agSearchTimer = setTimeout(async () => {
      const r = await apiFetch(`/api/appuntamenti?search=${encodeURIComponent(searchQ.trim())}`);
      const d = await r.json();
      setSearchRes(Array.isArray(d) ? d : []);
      setSearchLoading(false);
    }, 350);
  }, [searchQ, showSearch]);

  // ── Selezione celle per drag-to-create ─────────────────────────────────────
  const toMinsFn = (t) => { const [h,m]=(t||"00:00").slice(0,5).split(":").map(Number); return h*60+m; };
  const fmtMins  = (m) => `${String(Math.floor(m/60)).padStart(2,"0")}:${String(m%60).padStart(2,"0")}`;
  const isCellSelected = (slot, riunito) => {
    if (!selStart || !selEnd || selStart.riunito !== riunito) return false;
    const s = toMinsFn(slot);
    const lo = Math.min(toMinsFn(selStart.slot), toMinsFn(selEnd.slot));
    const hi = Math.max(toMinsFn(selStart.slot), toMinsFn(selEnd.slot));
    return s >= lo && s <= hi;
  };
  // mouseup globale: finisce la selezione e apre il modal
  useEffect(() => {
    const onUp = () => {
      if (!isDraggingRef.current) return;
      const s0 = selStartRef.current, s1 = selEndRef.current;
      isDraggingRef.current = false;
      setIsDragging(false); setSelStart(null); setSelEnd(null);
      selStartRef.current = null; selEndRef.current = null;
      if (!s0 || !s1) return;
      const lo = Math.min(toMinsFn(s0.slot), toMinsFn(s1.slot));
      const hi = Math.max(toMinsFn(s0.slot), toMinsFn(s1.slot)) + 15;
      setForm(f => ({...f, riunito: s0.riunito, start_time: fmtMins(lo), end_time: fmtMins(hi), tipo: f.tipo||"produzione"}));
      setDurata(hi - lo);
      setShowModal(true);
    };
    document.addEventListener("mouseup", onUp);
    return () => document.removeEventListener("mouseup", onUp);
  }, []);  // registra una volta sola — usa refs per i valori correnti

  // Colonne: riuniti dal DB + eventuali nomi extra negli appuntamenti
  const cols = colonneRiuniti.length
    ? [...new Set([...colonneRiuniti, ...appuntamenti.map(a=>a.riunito).filter(Boolean)])]
    : [...new Set(appuntamenti.map(a=>a.riunito).filter(Boolean))];

  // Slot ogni 15 minuti 08:00–20:00
  const slots = [];
  for (let m = 8 * 60; m <= 20 * 60; m += 15) {
    const hh = Math.floor(m / 60), mm = m % 60;
    slots.push(`${String(hh).padStart(2,"0")}:${String(mm).padStart(2,"0")}`);
  }

  const toMins = (t) => { const [h,m] = (t||"00:00").slice(0,5).split(":").map(Number); return h*60+m; };

  const getApp = (slot, riunito) => {
    const s = toMins(slot);
    return appuntamenti.find(a => {
      if (a.riunito !== riunito || a.stato === "cancellato") return false;
      const t = toMins(a.start_time);
      return t >= s && t < s + 15;
    });
  };

  const isOccupied = (slot, riunito) => {
    const s = toMins(slot);
    return appuntamenti.some(a => {
      if (a.riunito !== riunito || a.stato === "cancellato") return false;
      const st = toMins(a.start_time);
      const et = toMins(a.end_time || a.start_time);
      return s > st && s < et;
    });
  };

  let vistaFmt = '';
  if (vista === 'giorno') {
    vistaFmt = new Date(data+"T12:00:00").toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"});
  } else if (vista === 'settimana') {
    const _lun = getLunediAg(data), _dom = addDaysAg(_lun, 6);
    const _dl = new Date(_lun+'T12:00:00'), _dd = new Date(_dom+'T12:00:00');
    vistaFmt = _dl.getMonth()===_dd.getMonth()
      ? `${_dl.getDate()}–${_dd.getDate()} ${_dl.toLocaleDateString('it-IT',{month:'long',year:'numeric'})}`
      : `${_dl.toLocaleDateString('it-IT',{day:'numeric',month:'short'})}–${_dd.toLocaleDateString('it-IT',{day:'numeric',month:'short',year:'numeric'})}`;
  } else {
    vistaFmt = new Date(data+'T12:00:00').toLocaleDateString('it-IT',{month:'long',year:'numeric'});
  }
  const leggiIcsText = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ev => resolve(ev.target.result);
    reader.onerror = reject;
    reader.readAsText(file, 'utf-8');
  });

  const handleIcsImport = async (e) => {
    const file = e.target.files[0]; if (!file) return; e.target.value='';
    setIcsLoading(true); setIcsResult(null); setIcsPreview(null); setShowIcsImport(true);
    try {
      const text = await leggiIcsText(file);
      setIcsRaw(text);
      // Prima: anteprima (non importa ancora)
      const r = await apiFetch('/api/appuntamenti/preview-ics', { method:'POST', body: JSON.stringify({ ics: text }) });
      let d; try { d = await r.json(); } catch { d = { error: `HTTP ${r.status}` }; }
      if (!r.ok) { setIcsResult({ error: d.error || `Errore server (${r.status})` }); }
      else { setIcsPreview(d); }
    } catch (err) { setIcsResult({ error: 'Errore: ' + (err?.message || 'sconosciuto') }); }
    setIcsLoading(false);
  };

  const eseguiIcsImport = async () => {
    setIcsLoading(true); setIcsPreview(null);
    try {
      const r = await apiFetch('/api/appuntamenti/import-ics', { method:'POST', body: JSON.stringify({ ics: icsRaw }) });
      let d; try { d = await r.json(); } catch { d = { error: `HTTP ${r.status}` }; }
      if (!r.ok) { setIcsResult({ error: d.error || `Errore server (${r.status})` }); }
      else { setIcsResult(d); carica(data); }
    } catch (err) { setIcsResult({ error: 'Errore: ' + (err?.message || 'sconosciuto') }); }
    setIcsLoading(false);
  };

  const visibili = appuntamenti.filter(a=>a.stato!=="cancellato");
  const n_noshow   = visibili.filter(a=>a.stato==="no_show").length;
  const n_arrivati = visibili.filter(a=>a.stato==="arrivato").length;
  const n_in_corso = visibili.filter(a=>a.stato==="in_corso").length;
  const n_incerto  = visibili.filter(a=>a.stato==="incerto").length;
  const n_conf     = visibili.filter(a=>["confermato","arrivato","in_corso","completato"].includes(a.stato)).length;
  const showRate  = visibili.length > 0 ? Math.round(n_conf/visibili.length*100) : null;

  return (
    <div className="page">
      {/* PANNELLO SUGGERITI LISTA D'ATTESA */}
      {suggeritiSlot.length > 0 && (
        <div style={{background:'#FFFBEB',border:'1px solid #FCD34D',borderRadius:10,padding:'12px 16px',marginBottom:16,display:'flex',flexDirection:'column',gap:8}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}>
            <span style={{fontWeight:700,fontSize:14,color:'#92400E'}}>
              ⏳ Slot liberato ({suggeritiTipo}) — {suggeritiSlot.length} pazient{suggeritiSlot.length===1?'e':'i'} in lista d'attesa
            </span>
            <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>setSuggeritiSlot([])} style={{flexShrink:0}}><I n="close" s={14}/></button>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:6}}>
            {suggeritiSlot.map((s,i) => (
              <div key={s.id} style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap',padding:'6px 8px',background:'#FEF9C3',borderRadius:6}}>
                <span style={{fontWeight:600,fontSize:13,minWidth:140}}>{i+1}. {s.paziente_nome}</span>
                {s.prestazione_nome && <span style={{fontSize:12,color:'#78716C',flexShrink:0}}>— {s.prestazione_nome}</span>}
                <span style={{fontSize:11,color:'#A16207',flexShrink:0}}>In lista dal {new Date(s.data_richiesta+'T12:00:00').toLocaleDateString('it-IT',{day:'numeric',month:'short'})}</span>
                <div style={{display:'flex',gap:6,marginLeft:'auto',flexShrink:0}}>
                  {s.paziente_tel && (
                    <a href={`https://wa.me/${s.paziente_tel.replace(/\D/g,'').replace(/^(?!39)/,'39')}`} target="_blank" rel="noreferrer"
                      className="btn btn-secondary btn-sm" style={{fontSize:11}}>
                      <I n="whatsapp" s={12}/> Chiama
                    </a>
                  )}
                  <button className="btn btn-primary btn-sm" style={{fontSize:11}}
                    onClick={() => { setShowModal(true); setForm(f=>({...f,tipo:suggeritiTipo})); setSuggeritiSlot([]); }}>
                    Prenota
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* NAVIGATION */}
      <div className="flex fac gap2 mb4" style={{justifyContent:"space-between",flexWrap:"wrap"}}>
        <div className="flex fac gap2">
          <button className="btn btn-secondary btn-icon" onClick={()=>navGiorno(-1)}><I n="back" s={14}/></button>
          <input type="date" className="form-input" style={{width:150}} value={data} onChange={e=>setData(e.target.value)}/>
          <button className="btn btn-secondary btn-icon" style={{transform:"scaleX(-1)"}} onClick={()=>navGiorno(1)}><I n="back" s={14}/></button>
          {data !== oggi && (
            <button className="btn btn-secondary" style={{fontSize:12,padding:'4px 10px'}} onClick={()=>setData(oggi)}>
              Oggi
            </button>
          )}
          <span className="text-muted text-sm" style={{marginLeft:4}}>{vistaFmt}</span>
          <div style={{display:'flex',background:'var(--surface2)',borderRadius:8,padding:2,gap:2,marginLeft:8}}>
            {[['giorno','Giorno'],['settimana','Settimana'],['mese','Mese']].map(([id,lbl])=>(
              <button key={id}
                className={id !== 'giorno' ? 'agenda-vista-multi' : ''}
                style={{padding:'3px 10px',borderRadius:6,border:'none',cursor:'pointer',
                  fontSize:12,fontWeight:600,transition:'all .15s',
                  background:vista===id?'var(--accent)':'transparent',
                  color:vista===id?'white':'var(--slate)'}}
                onClick={()=>setVista(id)}>{lbl}</button>
            ))}
          </div>
        </div>
        <div className="flex fac gap2" style={{flexWrap:'wrap'}}>
          {showRate !== null && <span className="badge bg-green">Show rate: {showRate}%</span>}
          {n_arrivati > 0 && <span className="badge" style={{background:"#CCFBF1",color:"#0F766E"}}>{n_arrivati} in sala</span>}
          {n_in_corso > 0 && <span className="badge" style={{background:"#FEF3C7",color:"#92400E"}}>{n_in_corso} in cura</span>}
          {n_incerto > 0 && <span className="badge" style={{background:"#FEF9C3",color:"#854D0E"}}>⏳ {n_incerto} att. conf.</span>}
          {n_noshow > 0 && <span className="badge bg-red">{n_noshow} no-show</span>}
          <span className="badge bg-blue">{visibili.length} appuntamenti</span>
          <span className="lvl-badge lvl-2">L2</span>
          <button className="btn btn-secondary" onClick={async()=>{
            const token = localStorage.getItem('token');
            const r = await fetch(`/api/appuntamenti/ics?dal=${data}&al=${data}`, {headers:{'Authorization':'Bearer '+token}});
            const text = await r.text();
            const blob = new Blob([text],{type:'text/calendar'});
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href=url; a.download=`sardent-${data}.ics`; a.click(); URL.revokeObjectURL(url);
          }}><I n="file" s={13}/> Esporta ICS</button>
          <input type="file" ref={icsImportRef} accept=".ics" onChange={handleIcsImport} style={{display:"none"}}/>
          <button className="btn btn-secondary" onClick={()=>{ setIcsResult(null); icsImportRef.current?.click(); }} disabled={icsLoading}>
            {icsLoading ? 'Importazione…' : <><I n="file" s={13}/> Importa ICS</>}
          </button>
          <button className="btn btn-secondary"
            style={{background: showSearch ? 'var(--accent)' : '', color: showSearch ? 'white' : ''}}
            onClick={()=>{ setShowSearch(v=>!v); setSearchQ(''); setSearchRes([]); }}>
            <I n="search" s={13}/> Cerca paziente
          </button>
          <button className="btn btn-primary" onClick={()=>{setShowModal(true);if(colonneRiuniti.length>0)setForm(f=>({...f,riunito:f.riunito||colonneRiuniti[0]}));}}><I n="plus" s={13}/> Nuovo</button>
        </div>
      </div>

      {/* ── PANNELLO RICERCA ─────────────────────────────── */}
      {showSearch && (
        <div className="card mb4" style={{padding:'14px 16px'}}>
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:12}}>
            <div style={{position:'relative',flex:1,maxWidth:400}}>
              <I n="search" s={13} style={{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:'var(--text3)',pointerEvents:'none'}}/>
              <input
                autoFocus
                className="form-input"
                style={{paddingLeft:32,width:'100%'}}
                placeholder="Nome o cognome paziente…"
                value={searchQ}
                onChange={e=>{ setSearchQ(e.target.value); setSearchLoading(true); }}
              />
            </div>
            {searchLoading && <span className="text-muted text-sm">Ricerca…</span>}
            {!searchLoading && searchRes.length > 0 && (
              <span className="text-muted text-sm">{searchRes.length} appuntament{searchRes.length===1?'o':'i'} trovat{searchRes.length===1?'o':'i'}</span>
            )}
          </div>

          {searchQ.trim().length >= 2 && !searchLoading && searchRes.length === 0 && (
            <div className="empty" style={{padding:'16px 0'}}>Nessun appuntamento trovato per "{searchQ}"</div>
          )}
          {searchQ.trim().length < 2 && (
            <div className="text-muted text-sm" style={{padding:'4px 0'}}>Digita almeno 2 caratteri per cercare</div>
          )}

          {searchRes.length > 0 && (() => {
            const statoInfo = {
              confermato:  { label:'Confermato',   bg:'#DCFCE7', c:'#15803D' },
              incerto:     { label:'Att. conferma', bg:'#FEF9C3', c:'#854D0E' },
              arrivato:    { label:'In sala',       bg:'#CCFBF1', c:'#0F766E' },
              in_corso:    { label:'In cura',       bg:'#FEF3C7', c:'#92400E' },
              completato:  { label:'Completato',    bg:'#F1F5F9', c:'#334155' },
              cancellato:  { label:'Cancellato',    bg:'#FEE2E2', c:'#B91C1C' },
              no_show:     { label:'No-show',       bg:'#FEE2E2', c:'#B91C1C' },
            };
            const tipoInfo = { igiene:'Igiene', produzione:'Produzione', estetica:'Estetica', acquisizione:'Acquisizione' };
            const gruppi = {};
            searchRes.forEach(a => {
              const k = `${a.paziente_nome}__${a.paziente_id}`;
              if (!gruppi[k]) gruppi[k] = [];
              gruppi[k].push(a);
            });
            const renderRow = (a) => {
              const st = statoInfo[a.stato] || { label: a.stato, bg:'#F1F5F9', c:'#334155' };
              const dataFmt = a.data ? new Date(a.data.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT',{weekday:'short',day:'numeric',month:'short',year:'numeric'}) : '—';
              return (
                <tr key={a.id} className="clickable"
                  style={{borderBottom:'1px solid var(--surface2)'}}
                  onClick={()=>{ setData(a.data?.slice(0,10)||data); setVista('giorno'); setShowSearch(false); setSearchQ(''); setSearchRes([]); }}>
                  <td style={{padding:'6px 8px 6px 0', width:180, fontWeight:600, color:'var(--ink)'}}>
                    {dataFmt}
                  </td>
                  <td style={{padding:'6px 4px', width:60, color:'var(--text3)', fontVariantNumeric:'tabular-nums'}} data-label="Ora">
                    {a.start_time?.slice(0,5)||'—'}
                  </td>
                  <td style={{padding:'6px 4px', width:90, color:'var(--text3)'}} data-label="Riunito">
                    {a.riunito||'—'}
                  </td>
                  <td style={{padding:'6px 4px', color:'var(--slate)', fontSize:11}} data-label="Nota">
                    {a.note || a.prestazione_nome || tipoInfo[a.tipo] || a.tipo || '—'}
                  </td>
                  <td style={{padding:'6px 0 6px 8px', textAlign:'right'}} data-label="Stato">
                    <span style={{
                      display:'inline-block', padding:'2px 8px', borderRadius:20,
                      fontSize:10, fontWeight:700,
                      background: st.bg, color: st.c
                    }}>{st.label}</span>
                  </td>
                </tr>
              );
            };

            return Object.entries(gruppi).map(([key, apps]) => {
              const [nomePaz] = key.split('__');
              const futuri  = apps.filter(a=>a.data && a.data.slice(0,10)>=oggi)
                .sort((a,b)=> (a.data.slice(0,10)+a.start_time) > (b.data.slice(0,10)+b.start_time) ? 1 : -1);
              const passati = apps.filter(a=>!a.data || a.data.slice(0,10)<oggi)
                .sort((a,b)=> (a.data.slice(0,10)+a.start_time) > (b.data.slice(0,10)+b.start_time) ? -1 : 1);
              return (
                <div key={key} style={{marginBottom:14}}>
                  <div style={{fontWeight:700, fontSize:13, color:'var(--ink)', marginBottom:6, paddingBottom:4, borderBottom:'1px solid var(--border)'}}>
                    {nomePaz}
                    <span style={{fontWeight:400, fontSize:11, color:'var(--text3)', marginLeft:8}}>{apps.length} appuntament{apps.length===1?'o':'i'}</span>
                  </div>
                  {futuri.length>0 && <>
                    <div style={{fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.5px',color:'var(--text3)',margin:'6px 0 4px'}}>Prossimi</div>
                    <div className="table-wrap">
                    <table style={{width:'100%', fontSize:12, borderCollapse:'collapse'}}>
                      <tbody>{futuri.map(renderRow)}</tbody>
                    </table>
                    </div>
                  </>}
                  {passati.length>0 && <>
                    <div style={{fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.5px',color:'var(--text3)',margin:futuri.length?'12px 0 4px':'6px 0 4px'}}>Precedenti</div>
                    <div className="table-wrap">
                    <table style={{width:'100%', fontSize:12, borderCollapse:'collapse'}}>
                      <tbody>{passati.map(renderRow)}</tbody>
                    </table>
                    </div>
                  </>}
                </div>
              );
            });
          })()}
        </div>
      )}

      {vista === 'giorno' && (<>
      {/* LEGENDA COLORI CATEGORIA — solo le categorie presenti negli appuntamenti del giorno */}
      {(() => {
        const categorieOggi = [...new Set(visibili.map(a => a.prestazione_categoria || 'Senza categoria'))];
        if (categorieOggi.length === 0) return null;
        return (
          <div style={{display:'flex',flexWrap:'wrap',gap:'6px 14px',alignItems:'center',margin:'0 0 12px',fontSize:11.5,color:'var(--text3)'}}>
            {categorieOggi.map(cat => {
              const c = cat === 'Senza categoria' ? CATEGORIA_DEFAULT : coloreCategoria(cat);
              return (
                <div key={cat} style={{display:'flex',alignItems:'center',gap:5}}>
                  <span style={{width:10,height:10,borderRadius:3,background:c.bg,border:`2px solid ${c.border}`,flexShrink:0}}/>
                  {cat}
                </div>
              );
            })}
          </div>
        );
      })()}
      {/* GRIGLIA */}
      <div className="card mb4">
        {loading ? (
          <div className="empty">Caricamento…</div>
        ) : cols.length === 0 ? (
          <div className="empty">Nessun appuntamento per questa data</div>
        ) : (
          <div className="agenda-daily-grid-wrap" style={{overflowX:"auto"}}>
            <div style={{
              display:"grid",
              gridTemplateColumns:`60px ${cols.map(()=>"1fr").join(" ")}`,
              minWidth: 60 + cols.length*160
            }}>
              <div className="agenda-header"></div>
              {cols.map(r=><div key={r} className="agenda-header">{r}</div>)}
              {slots.map(slot=>(
                <>
                  <div key={`t-${slot}`} className="agenda-time" style={{fontSize:slot.endsWith(':00')?11.5:9,color:slot.endsWith(':00')?'var(--slate)':'var(--line)',paddingTop:slot.endsWith(':00')?undefined:2}}>
                    {slot.endsWith(':00') ? slot : '·'}
                  </div>
                  {cols.map(riunito=>{
                    const app = getApp(slot, riunito);
                    const occ = !app && isOccupied(slot, riunito);
                    const sel = isCellSelected(slot, riunito);
                    return (
                      <div key={`${slot}-${riunito}`} className="agenda-cell"
                        style={{
                          height:26,
                          background: sel ? "#BFDBFE" : occ ? "#F4F1EC" : "var(--surface)",
                          cursor: app||occ ? "default" : "cell",
                          userSelect: "none",
                        }}
                        onMouseDown={e=>{
                          if (app||occ) return;
                          e.preventDefault();
                          isDraggingRef.current=true; selStartRef.current={slot,riunito}; selEndRef.current={slot,riunito};
                          setIsDragging(true); setSelStart({slot,riunito}); setSelEnd({slot,riunito});
                        }}
                        onMouseEnter={()=>{
                          if (!isDraggingRef.current || selStartRef.current?.riunito!==riunito) return;
                          selEndRef.current={slot,riunito}; setSelEnd({slot,riunito});
                        }}>
                        {app && (() => {
                          // L'appuntamento occupa visivamente tutta la sua durata (non solo
                          // la riga dei 15 min in cui inizia), così c'è spazio per mostrare
                          // anche la prestazione sotto al cognome invece di tagliarla via.
                          const durMin = Math.max(15, toMins(app.end_time || app.start_time) - toMins(app.start_time));
                          const nSlots = Math.round(durMin / 15);
                          // Lo stato (no-show, arrivato, in cura...) ha sempre la priorità visiva;
                          // altrimenti il colore indica la categoria della prestazione, per
                          // riconoscere a colpo d'occhio il tipo di appuntamento.
                          const statusClass =
                            app.stato==="no_show"    ? "slot-noshow" :
                            app.stato==="completato" ? "slot-completato" :
                            app.stato==="in_corso"   ? "slot-in-corso" :
                            app.stato==="arrivato"   ? "slot-arrivato" :
                            app.stato==="incerto"    ? "slot-incerto" : null;
                          const catColore = statusClass ? null : coloreCategoria(app.prestazione_categoria);
                          return (
                            <div className={`agenda-slot ${statusClass||''}`}
                              style={{
                                height: nSlots*26-4, zIndex: nSlots>1?2:1,
                                ...(catColore ? { background:catColore.bg, color:catColore.color, borderLeft:`3px solid ${catColore.border}` } : {}),
                              }}
                              title={`${app.paziente_nome} — ${app.start_time?.slice(0,5)}–${app.end_time?.slice(0,5)}${prestazioniTesto(app)?' — '+prestazioniTesto(app):''} [${app.stato}]`}>
                              <div style={{fontWeight:600,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",cursor:onOpenPaz?"pointer":"default"}}
                                onClick={onOpenPaz ? (e)=>{e.stopPropagation();onOpenPaz({id:app.paziente_id});} : undefined}>
                                {app.paziente_nome?.split(" ").slice(-1)[0]}
                              </div>
                              <div style={{opacity:.8,fontSize:10,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
                                {app.note || prestazioniTesto(app) || tipoLabel[app.tipo] || app.tipo}
                              </div>
                              {app.tecnico_presente && (
                                <span title="Presenza tecnico richiesta"
                                  style={{position:'absolute',top:2,right:app.stato==='no_show'?28:2,fontSize:10,lineHeight:1,opacity:.9}}>
                                  🔬
                                </span>
                              )}
                              {app.stato === 'no_show' && (
                                <button
                                  title="Prenota questo slot"
                                  style={{position:'absolute',bottom:2,right:2,fontSize:9,fontWeight:700,padding:'1px 5px',background:'#fff',border:'1px solid #9B463C',borderRadius:3,color:'#9B463C',cursor:'pointer',lineHeight:1.4,opacity:.9}}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const durMs = toMins(app.end_time||app.start_time) - toMins(app.start_time);
                                    setForm(f => ({...f, riunito, start_time: app.start_time?.slice(0,5), end_time: app.end_time?.slice(0,5), tipo: f.tipo||'produzione'}));
                                    setDurata(durMs > 0 ? durMs : 30);
                                    setShowModal(true);
                                  }}>
                                  + prenota
                                </button>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })}
                </>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* LISTA DETTAGLIO */}
      {visibili.length > 0 && (
        <div className="card">
          <div className="card-header"><span className="card-title">Dettaglio appuntamenti</span></div>

          {/* ── DESKTOP: tabella classica ── */}
          <div className="table-wrap agenda-detail-table">
            <table>
              <thead><tr><th>Orario</th><th>Paziente</th><th className="agenda-col-riunito">Riunito</th><th className="agenda-col-tipo">Tipo</th><th>Stato</th><th></th></tr></thead>
              <tbody>
                {visibili.sort((a,b)=>(a.start_time||"").localeCompare(b.start_time||"")).map(a=>(
                  <tr key={a.id}>
                    <td className="text-sm font-bold">{a.start_time?.slice(0,5)}–{a.end_time?.slice(0,5)}</td>
                    <td data-label="Paziente">
                      <div className="font-bold text-sm" style={{cursor:onOpenPaz?"pointer":"default",color:onOpenPaz?"var(--accent)":"inherit"}}
                        onClick={onOpenPaz?()=>onOpenPaz({id:a.paziente_id}):undefined}>
                        {a.paziente_nome}
                      </div>
                      {a.paziente_tel && <div className="text-xs-muted">{a.paziente_tel}</div>}
                    </td>
                    <td className="text-sm agenda-col-riunito" data-label="Riunito">{a.riunito}</td>
                    <td className="agenda-col-tipo" data-label="Tipo">
                      <span style={{display:"inline-block",padding:"2px 8px",borderRadius:20,fontSize:11,fontWeight:600}}
                        className={tipoClass[a.tipo]||"bg-gray"}>
                        {tipoLabel[a.tipo]||a.tipo}
                      </span>
                    </td>
                    <td data-label="Stato" className="td-stack">
                      <div className="flex fac gap2" style={{flexWrap:"wrap"}}>
                        <select className="form-select" style={{width:"auto",fontSize:11.5,padding:"3px 7px"}}
                          value={a.stato} onChange={e=>cambiaStato(a.id,e.target.value)}>
                          <option value="in_attesa">In attesa</option>
                          <option value="incerto">Att. conferma</option>
                          <option value="confermato">Confermato</option>
                          <option value="arrivato">In sala</option>
                          <option value="in_corso">In cura</option>
                          <option value="completato">Concluso</option>
                          <option value="no_show">No-show</option>
                        </select>
                        {a.stato !== "cancellato" && a.stato !== "no_show" && waReminderLink(a) && (
                          <a href={waReminderLink(a)} target="_blank" rel="noopener noreferrer"
                            className="btn btn-sm"
                            style={{background:"#DCFCE7",color:"#15803D",border:"1px solid #BBF7D0",gap:4,whiteSpace:"nowrap",textDecoration:"none"}}>
                            <I n="whatsapp" s={12}/> Reminder
                          </a>
                        )}
                        {(a.stato==="confermato"||a.stato==="incerto"||a.stato==="in_attesa") && (
                          <button className="btn btn-sm" style={{background:"#DCFCE7",color:"#15803D",border:"1px solid #BBF7D0",whiteSpace:"nowrap",fontWeight:600}}
                            onClick={()=>cambiaStato(a.id,"arrivato")}>✓ Arrivato</button>
                        )}
                        {a.stato==="arrivato" && (
                          <button className="btn btn-sm" style={{background:"#FEF3C7",color:"#92400E",border:"1px solid #FDE68A",whiteSpace:"nowrap",fontWeight:600}}
                            onClick={()=>cambiaStato(a.id,"in_corso")}>▶ In cura</button>
                        )}
                        {a.stato==="in_corso" && (
                          <button className="btn btn-sm" style={{background:"#E0E7FF",color:"#3730A3",border:"1px solid #C7D2FE",whiteSpace:"nowrap",fontWeight:600}}
                            onClick={()=>cambiaStato(a.id,"completato")}>✓ Concluso</button>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{display:'flex',gap:4}}>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>apriModifica(a)} title="Modifica"><I n="edit" s={13}/></button>
                        <button className="btn btn-ghost btn-icon btn-sm" style={{color:'#DC2626'}} onClick={()=>cancella(a.id)} title="Elimina"><I n="trash" s={13}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── MOBILE: cards ── */}
          <div className="agenda-detail-cards">
            {visibili.sort((a,b)=>(a.start_time||"").localeCompare(b.start_time||"")).map(a => {
              const notaApp = a.note || prestazioniTesto(a) || tipoLabel[a.tipo] || '';
              return (
                <div key={a.id} className="aac">
                  {/* riga 1: orario · riunito · tipo */}
                  <div className="aac-top">
                    <span className="aac-time">{a.start_time?.slice(0,5)}–{a.end_time?.slice(0,5)}</span>
                    <span className="aac-sep">·</span>
                    <span className="aac-riunito">{a.riunito}</span>
                    <span className={`aac-tipo-badge ${tipoClass[a.tipo]||'bg-gray'}`}>{tipoLabel[a.tipo]||a.tipo}</span>
                  </div>
                  {/* riga 2: nome paziente */}
                  <div className={`aac-nome${onOpenPaz?' link':''}`}
                    onClick={onOpenPaz?()=>onOpenPaz({id:a.paziente_id}):undefined}>
                    {a.paziente_nome}
                  </div>
                  {/* riga 3: telefono + nota */}
                  <div className="aac-sub">
                    {a.paziente_tel && <span>{a.paziente_tel}</span>}
                    {a.paziente_tel && notaApp && <span> · </span>}
                    {notaApp && <span style={{fontStyle:'italic'}}>{notaApp}</span>}
                  </div>
                  {/* riga 4: stato select */}
                  <div className="aac-stato-row">
                    <select className="form-select" value={a.stato} onChange={e=>cambiaStato(a.id,e.target.value)}>
                      <option value="in_attesa">In attesa</option>
                      <option value="incerto">Att. conferma</option>
                      <option value="confermato">Confermato</option>
                      <option value="arrivato">In sala</option>
                      <option value="in_corso">In cura</option>
                      <option value="completato">Concluso</option>
                      <option value="no_show">No-show</option>
                    </select>
                    {a.stato !== "cancellato" && a.stato !== "no_show" && waReminderLink(a) && (
                      <a href={waReminderLink(a)} target="_blank" rel="noopener noreferrer"
                        className="btn btn-sm"
                        style={{background:"#DCFCE7",color:"#15803D",border:"1px solid #BBF7D0",minHeight:36,textDecoration:"none",flexShrink:0}}>
                        <I n="whatsapp" s={14}/> WA
                      </a>
                    )}
                  </div>
                  {/* riga 5: bottone azione rapida per avanzare stato */}
                  {(a.stato==="confermato"||a.stato==="incerto"||a.stato==="in_attesa") && (
                    <div className="aac-btn-row">
                      <button className="btn" style={{background:"#DCFCE7",color:"#15803D",border:"1px solid #BBF7D0",fontWeight:700,flex:1,justifyContent:'center'}}
                        onClick={()=>cambiaStato(a.id,"arrivato")}>
                        ✓ Segna arrivato
                      </button>
                    </div>
                  )}
                  {a.stato==="arrivato" && (
                    <div className="aac-btn-row">
                      <button className="btn" style={{background:"#FEF3C7",color:"#92400E",border:"1px solid #FDE68A",fontWeight:700,flex:1,justifyContent:'center'}}
                        onClick={()=>cambiaStato(a.id,"in_corso")}>
                        ▶ Inizia visita
                      </button>
                    </div>
                  )}
                  {a.stato==="in_corso" && (
                    <div className="aac-btn-row">
                      <button className="btn" style={{background:"#E0E7FF",color:"#3730A3",border:"1px solid #C7D2FE",fontWeight:700,flex:1,justifyContent:'center'}}
                        onClick={()=>cambiaStato(a.id,"completato")}>
                        ✓ Concluso
                      </button>
                    </div>
                  )}
                  {/* riga 6: footer modifica/elimina */}
                  <div className="aac-footer">
                    <button className="btn btn-secondary" onClick={()=>apriModifica(a)}>
                      <I n="edit" s={14}/> Modifica
                    </button>
                    <button className="btn btn-danger" onClick={()=>cancella(a.id)}>
                      <I n="trash" s={14}/> Elimina
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      </>)}

      {/* VISTA SETTIMANA */}
      {vista === 'settimana' && (() => {
        const lun = getLunediAg(data);
        const giorni = Array.from({length:7}, (_, i) => addDaysAg(lun, i));
        const nomiG = ['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];
        return (
          <div className="agenda-week-wrap card mb4" style={{overflowX:'auto'}}>
            <div style={{display:'grid', gridTemplateColumns:'repeat(7,1fr)', minWidth:700, borderLeft:'1px solid var(--border)'}}>
              {giorni.map((g, i) => {
                const isOg = g === oggi;
                const gd = new Date(g+'T12:00:00');
                return (
                  <div key={g}
                    style={{
                      padding:'8px 6px', textAlign:'center',
                      borderBottom:'2px solid var(--border)',
                      borderRight:'1px solid var(--border)',
                      background: isOg ? '#EFF6FF' : 'var(--mist)',
                      cursor:'pointer', userSelect:'none',
                    }}
                    onClick={() => { setData(g); setVista('giorno'); }}>
                    <div style={{fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.06em',
                      color: isOg?'var(--accent)':'var(--slate)'}}>{nomiG[i]}</div>
                    <div style={{fontSize:22,fontWeight:700,lineHeight:'1.2',
                      color: isOg?'var(--accent)':'var(--text)'}}>{gd.getDate()}</div>
                    <div style={{fontSize:9,color:'var(--text3)',marginTop:1}}>
                      {gd.toLocaleDateString('it-IT',{month:'short'})}
                    </div>
                  </div>
                );
              })}
              {giorni.map(g => {
                const apps = appMulti
                  .filter(a => a.data?.slice(0,10) === g && a.stato !== 'cancellato')
                  .sort((a,b) => (a.start_time||'').localeCompare(b.start_time||''));
                return (
                  <div key={'body-'+g} style={{
                    padding:'4px', minHeight:130,
                    borderRight:'1px solid var(--border)',
                  }}>
                    {loadingMulti ? (
                      <div style={{padding:8,textAlign:'center',fontSize:11,color:'var(--text3)'}}>…</div>
                    ) : apps.map(a => { const statusClass =
                          a.stato==='no_show'    ? 'slot-noshow' :
                          a.stato==='completato' ? 'slot-completato' :
                          a.stato==='in_corso'   ? 'slot-in-corso' :
                          a.stato==='arrivato'   ? 'slot-arrivato' :
                          a.stato==='incerto'    ? 'slot-incerto' : null;
                      const catColore = statusClass ? null : coloreCategoria(a.prestazione_categoria);
                      return (
                      <div key={a.id}
                        className={statusClass||''}
                        style={{
                          margin:'2px 0',borderRadius:5,padding:'3px 7px',
                          fontSize:10.5,cursor:'pointer',
                          whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',
                          ...(catColore ? { background:catColore.bg, color:catColore.color, borderLeft:`3px solid ${catColore.border}` } : {}),
                        }}
                        onClick={() => apriModifica(a)}
                        title={`${a.paziente_nome} ${a.start_time?.slice(0,5)}–${a.end_time?.slice(0,5)}${prestazioniTesto(a)?' — '+prestazioniTesto(a):''}`}>
                        <span style={{fontWeight:700}}>{a.start_time?.slice(0,5)}</span>{' '}
                        {a.paziente_nome?.split(' ').pop()}
                        {prestazioniTesto(a) && <span style={{opacity:.75,marginLeft:5}}>— {prestazioniTesto(a)}</span>}
                        <span style={{opacity:.65,marginLeft:5,fontSize:9}}>{a.riunito}</span>
                      </div>
                    );})}
                    <button
                      style={{
                        width:'100%',marginTop:4,background:'none',cursor:'pointer',
                        border:'1px dashed var(--line)',borderRadius:5,
                        padding:'2px 0',fontSize:10,color:'var(--text3)',
                      }}
                      onClick={() => {
                        setData(g);
                        setForm(f => ({...f, riunito: colonneRiuniti[0]||''}));
                        setShowModal(true);
                      }}>+</button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* VISTA MESE */}
      {vista === 'mese' && (() => {
        const d0 = new Date(data+'T12:00:00');
        const anno = d0.getFullYear(), mese = d0.getMonth();
        const primo = new Date(anno, mese, 1);
        const dowP = primo.getDay();
        const startD = new Date(primo);
        startD.setDate(1 - (dowP === 0 ? 6 : dowP - 1));
        const giorni = Array.from({length:42}, (_, i) => {
          const dd = new Date(startD); dd.setDate(startD.getDate() + i);
          return dd.toISOString().slice(0,10);
        });
        const nomiG = ['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];
        return (
          <div className="card mb4">
            <div style={{display:'grid', gridTemplateColumns:'repeat(7,1fr)', borderLeft:'1px solid var(--border)'}}>
              {nomiG.map(n => (
                <div key={n} style={{
                  padding:'6px 4px',textAlign:'center',fontWeight:700,fontSize:10,
                  textTransform:'uppercase',letterSpacing:'.05em',color:'var(--slate)',
                  background:'var(--mist)',borderBottom:'1px solid var(--border)',
                  borderRight:'1px solid var(--border)',
                }}>{n}</div>
              ))}
              {giorni.map(g => {
                const gd = new Date(g+'T12:00:00');
                const isMese = gd.getMonth() === mese;
                const isOg = g === oggi;
                const apps = appMulti.filter(a => a.data?.slice(0,10) === g && a.stato !== 'cancellato');
                return (
                  <div key={g}
                    style={{
                      minHeight:85,padding:'4px',
                      borderRight:'1px solid var(--border)',
                      borderBottom:'1px solid var(--border)',
                      cursor:'pointer',
                      background: isOg ? '#EFF6FF' : isMese ? 'var(--surface)' : 'var(--surface2)',
                    }}
                    onClick={() => { setData(g); setVista('giorno'); }}>
                    <div style={{
                      width:22,height:22,borderRadius:'50%',flexShrink:0,
                      display:'flex',alignItems:'center',justifyContent:'center',
                      marginBottom:2,fontSize:12,fontWeight: isOg?700:400,
                      background: isOg?'var(--accent)':'transparent',
                      color: isOg?'white':isMese?'var(--text)':'var(--text3)',
                    }}>{gd.getDate()}</div>
                    {loadingMulti ? null : apps.slice(0,3).map(a => { const statusClass =
                          a.stato==='no_show'    ? 'slot-noshow' :
                          a.stato==='completato' ? 'slot-completato' :
                          a.stato==='in_corso'   ? 'slot-in-corso' :
                          a.stato==='arrivato'   ? 'slot-arrivato' :
                          a.stato==='incerto'    ? 'slot-incerto' : null;
                      const catColore = statusClass ? null : coloreCategoria(a.prestazione_categoria);
                      return (
                      <div key={a.id}
                        className={statusClass||''}
                        style={{
                          borderRadius:3,padding:'1px 5px',fontSize:9.5,marginBottom:1,
                          whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',
                          ...(catColore ? { background:catColore.bg, color:catColore.color, borderLeft:`3px solid ${catColore.border}` } : {}),
                        }}
                        onClick={e => { e.stopPropagation(); apriModifica(a); }}
                        title={`${a.paziente_nome} ${a.start_time?.slice(0,5)}${prestazioniTesto(a)?' — '+prestazioniTesto(a):''}`}>
                        {a.start_time?.slice(0,5)} {a.paziente_nome?.split(' ').pop()}
                      </div>
                    );})}
                    {apps.length > 3 && (
                      <div style={{fontSize:9,color:'var(--text3)',paddingLeft:2}}>
                        +{apps.length-3} altri
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* MODAL — Nuovo appuntamento */}
      {showModal && (
        <div className="overlay"><div className="modal">
          <div className="modal-header">
            <div className="modal-title">Nuovo appuntamento — {new Date(data+"T12:00:00").toLocaleDateString("it-IT",{day:"numeric",month:"long"})}</div>
            <button className="btn btn-ghost btn-icon" onClick={chiudiModal}><I n="x"/></button>
          </div>
          <div className="modal-body">
            {/* 1. Ricerca paziente */}
            <div className="form-group">
              <label className="form-label">Paziente *</label>
              {pazSel ? (
                <div className="flex fac gap2" style={{background:"var(--accent-l)",border:"1px solid var(--accent-m)",borderRadius:7,padding:"7px 12px"}}>
                  <span className="text-sm font-bold" style={{flex:1}}>{pazSel.cognome} {pazSel.nome}</span>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{setPazSel(null);setPazSearch("");setPianoItems([]);setLavSel("");}}><I n="x" s={12}/></button>
                </div>
              ) : (
                <div style={{position:"relative"}}>
                  <input className="form-input" placeholder="Cerca paziente…" value={pazSearch}
                    onChange={e=>setPazSearch(e.target.value)} autoFocus/>
                  {pazResults.length > 0 && (
                    <div style={{position:"absolute",zIndex:50,top:"100%",left:0,right:0,background:"var(--surface)",border:"1px solid var(--border)",borderRadius:7,boxShadow:"var(--sh-lg)",marginTop:3}}>
                      {pazResults.map(p=>(
                        <div key={p.id} style={{padding:"8px 12px",cursor:"pointer",fontSize:13,borderBottom:"1px solid var(--border)"}}
                          onClick={()=>{setPazSel(p);setPazSearch("");setPazResults([]);}}>
                          <strong>{p.cognome} {p.nome}</strong>
                          {p.telefono && <span className="text-muted" style={{marginLeft:8,fontSize:12}}>{p.telefono}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 2. Lavoro dal piano di cura */}
            {pazSel && (
              <div className="form-group">
                <label className="form-label">Lavori da fare <span style={{fontWeight:400,color:"var(--text3)",fontSize:11}}>(clicca per impostare come nota)</span></label>
                {pianoLoading ? (
                  <div className="text-xs-muted" style={{padding:"8px 0"}}>Caricamento piano…</div>
                ) : pianoItems.length === 0 ? (
                  <div style={{fontSize:12,color:"var(--text3)",padding:"6px 10px",border:"1px dashed var(--border)",borderRadius:7}}>
                    Nessun lavoro in sospeso nel piano di cura
                  </div>
                ) : (
                  <div style={{display:"flex",flexWrap:"wrap",gap:5,marginTop:4}}>
                    {pianoItems.map(l=>(
                      <button key={l.id} type="button"
                        style={{padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:600,cursor:"pointer",border:"1px solid",
                          background:  lavSel===String(l.id) ? "var(--petrolio)" : "#F3F4F6",
                          color:       lavSel===String(l.id) ? "white"           : "var(--ink)",
                          borderColor: lavSel===String(l.id) ? "var(--petrolio)" : "var(--line)",
                        }}
                        onClick={()=>setLavSel(v=>v===String(l.id) ? "" : String(l.id))}>
                        {l.descrizione}{l.prezzo>0 ? ` — €${Number(l.prezzo).toLocaleString("it")}` : ""}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 2b. Procedura dal listino */}
            <div className="form-group" style={{position:"relative"}}>
              <label className="form-label">Procedura <span style={{fontWeight:400,color:"var(--text3)",fontSize:11}}>(opzionale — durata consigliata, non vincolante)</span></label>
              {prestSelAg ? (
                <div className="flex fac gap2" style={{background:"var(--accent-l)",border:"1px solid var(--accent-m)",borderRadius:7,padding:"7px 12px"}}>
                  <span className="text-sm font-bold" style={{flex:1}}>{prestSelAg.descrizione}</span>
                  <span className="text-xs-muted">{prestSelAg.durata_minuti} min</span>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{setPrestSelAg(null);setPrestSearchAg("");setSeduteAg([]);setSedutaSelAg("");}}><I n="x" s={12}/></button>
                </div>
              ) : (
                <>
                  <input className="form-input" placeholder="Cerca nel listino…" value={prestSearchAg}
                    onChange={e=>setPrestSearchAg(e.target.value)}
                    onFocus={()=>setPrestFocusAg(true)}
                    onBlur={()=>setTimeout(()=>setPrestFocusAg(false),150)}/>
                  {prestFocusAg && listinoAg.length>0 && (
                    <div style={{position:"absolute",zIndex:50,top:"100%",left:0,right:0,background:"var(--surface)",border:"1px solid var(--border)",borderRadius:7,boxShadow:"var(--sh-lg)",maxHeight:200,overflowY:"auto",marginTop:2}}>
                      {listinoAg.filter(l=>!prestSearchAg||l.descrizione.toLowerCase().includes(prestSearchAg.toLowerCase())||(l.categoria||"").toLowerCase().includes(prestSearchAg.toLowerCase())).slice(0,30).map(l=>(
                        <div key={l.id} style={{padding:"8px 12px",cursor:"pointer",fontSize:12,borderBottom:"1px solid var(--border)"}}
                          onMouseDown={()=>{setPrestSelAg(l);setPrestSearchAg("");setPrestFocusAg(false);}}>
                          <span style={{fontWeight:600}}>{l.descrizione}</span>
                          {l.categoria&&<span style={{color:"var(--text3)",marginLeft:6,fontSize:11}}>{l.categoria}</span>}
                          <span style={{float:"right",color:"var(--accent)",fontSize:11}}>{l.durata_minuti||30} min</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
              {/* Sedute della prestazione selezionata */}
              {seduteAg.length > 0 && (
                <div style={{marginTop:8}}>
                  <div style={{fontSize:11,color:"var(--text3)",marginBottom:4}}>Seduta:</div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                    {seduteAg.map(s=>(
                      <button key={s.id} type="button"
                        style={{padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:600,cursor:"pointer",border:"1px solid",
                          background:  sedutaSelAg===String(s.id) ? "var(--accent)"  : "#EFF6FF",
                          color:       sedutaSelAg===String(s.id) ? "white"           : "#1D4ED8",
                          borderColor: sedutaSelAg===String(s.id) ? "var(--accent)"  : "#BFDBFE",
                        }}
                        onClick={()=>{
                          const isSelected = sedutaSelAg===String(s.id);
                          setSedutaSelAg(isSelected ? "" : String(s.id));
                        }}>
                        {s.nome}{s.durata_minuti?<span style={{opacity:.65,fontWeight:400}}> {s.durata_minuti}min</span>:null}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <ExtraPrestazioniPicker listino={listinoAg} value={altrePrestazioniAg} onChange={setAltrePrestazioniAg} excludeId={prestSelAg?.id}/>

            {/* 3. Riunito */}
            <div className="form-group">
              <label className="form-label">Riunito *</label>
              <select className="form-select" value={form.riunito} onChange={e=>setForm({...form,riunito:e.target.value})}>
                <option value="">Seleziona…</option>
                {(colonneRiuniti.length ? colonneRiuniti : ["Riunito 1","Riunito 2"]).map(r=><option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            {/* 4. Orario + durata */}
            <div className="form-row mb3">
              <div className="form-group">
                <label className="form-label">Inizio *</label>
                <input type="time" className="form-input" value={form.start_time} onChange={e=>setForm({...form,start_time:e.target.value})}/>
              </div>
              <div className="form-group">
                <label className="form-label">Durata</label>
                <select className="form-select" value={durata} onChange={e=>setDurata(Number(e.target.value))}>
                  {[15,20,30,45,60,75,90,120].map(m=>(
                    <option key={m} value={m}>{m < 60 ? `${m} min` : `${m/60}h${m%60?` ${m%60}min`:""}`}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="text-xs-muted" style={{marginTop:-8,marginBottom:14}}>
              Fine prevista: <strong>{form.end_time}</strong>
            </div>

            {/* Tipo appuntamento */}
            <div className="form-group">
              <label className="form-label">Tipo</label>
              <select className="form-select" value={form.tipo||'produzione'} onChange={e=>setForm({...form,tipo:e.target.value})}>
                <option value="igiene">Igiene</option>
                <option value="produzione">Produzione</option>
                <option value="estetica">Estetica</option>
                <option value="acquisizione">Acquisizione</option>
              </select>
            </div>

            {/* Note libere */}
            <div className="form-group">
              <label className="form-label">Note <span style={{fontWeight:400,color:"var(--text3)",fontSize:11}}>(facoltativo)</span></label>
              <input className="form-input" value={form.noteLibere||''} onChange={e=>setForm({...form,noteLibere:e.target.value})} placeholder="Aggiunta nota facoltativa"/>
            </div>

            {/* Tecnico laboratorio */}
            <div className="form-group">
              <label style={{display:'flex',alignItems:'center',gap:8,cursor:'pointer',userSelect:'none'}}>
                <input type="checkbox" checked={!!form.tecnico_presente}
                  onChange={e=>setForm({...form,tecnico_presente:e.target.checked})}
                  style={{width:16,height:16,accentColor:'var(--petrolio)',cursor:'pointer'}}/>
                <span style={{fontWeight:600,fontSize:13}}>🔬 Presenza tecnico di laboratorio richiesta</span>
              </label>
            </div>

            {errModal && <div className="alert-banner red" style={{marginTop:8}}>{errModal}</div>}
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={chiudiModal}>Annulla</button>
            <button className="btn btn-primary" onClick={salva} disabled={saving||!pazSel||!form.riunito}>
              <I n="check" s={13}/> {saving?"Salvataggio…":"Salva"}
            </button>
          </div>
        </div></div>
      )}

      {/* MODALE — Modifica appuntamento */}
      {editApp && (
        <div className="overlay"><div className="modal">
          <div className="modal-header">
            <div className="modal-title">Modifica appuntamento — {editApp.paziente_nome}</div>
            <button className="btn btn-ghost btn-icon" onClick={()=>setEditApp(null)}><I n="x"/></button>
          </div>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Riunito</label>
              <select className="form-select" value={editForm.riunito} onChange={e=>setEditForm({...editForm,riunito:e.target.value})}>
                {(colonneRiuniti.length ? colonneRiuniti : ["Riunito 1","Riunito 2"]).map(r=><option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Data</label>
              <input type="date" className="form-input" value={editForm.data} onChange={e=>setEditForm({...editForm,data:e.target.value})}/>
            </div>
            <div className="form-row mb3">
              <div className="form-group">
                <label className="form-label">Inizio</label>
                <input type="time" className="form-input" value={editForm.start_time} onChange={e=>setEditForm({...editForm,start_time:e.target.value})}/>
              </div>
              <div className="form-group">
                <label className="form-label">Fine</label>
                <input type="time" className="form-input" value={editForm.end_time} onChange={e=>setEditForm({...editForm,end_time:e.target.value})}/>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Tipo</label>
              <select className="form-select" value={editForm.tipo} onChange={e=>setEditForm({...editForm,tipo:e.target.value})}>
                <option value="igiene">Igiene</option>
                <option value="produzione">Produzione</option>
                <option value="estetica">Estetica</option>
                <option value="acquisizione">Acquisizione</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Note</label>
              <input className="form-input" value={editForm.note} onChange={e=>setEditForm({...editForm,note:e.target.value})} placeholder="Nota o procedura"/>
            </div>
            <ExtraPrestazioniPicker listino={listinoAg} value={editPrestazioni} onChange={setEditPrestazioni} excludeId={null} label="Prestazioni"/>
            <div className="form-group" style={{marginTop:8}}>
              <label style={{display:'flex',alignItems:'center',gap:8,cursor:'pointer',userSelect:'none'}}>
                <input type="checkbox" checked={!!editForm.tecnico_presente}
                  onChange={e=>setEditForm({...editForm,tecnico_presente:e.target.checked})}
                  style={{width:16,height:16,accentColor:'var(--petrolio)',cursor:'pointer'}}/>
                <span style={{fontWeight:600,fontSize:13}}>🔬 Presenza tecnico di laboratorio richiesta</span>
              </label>
            </div>
            {editErr && <div className="alert-banner red" style={{marginTop:8}}>{editErr}</div>}
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={()=>setEditApp(null)}>Annulla</button>
            <button className="btn btn-primary" onClick={salvaModifica} disabled={editSaving||!editForm.riunito||!editForm.start_time}>
              <I n="check" s={13}/> {editSaving?"Salvataggio…":"Salva modifiche"}
            </button>
          </div>
        </div></div>
      )}

      {/* MODALE IMPORT ICS */}
      {showIcsImport && (
        <div className="overlay"><div className="modal" style={{maxWidth:540}}>
          <div className="modal-header">
            <div className="modal-title">Importa ICS</div>
            <button className="btn btn-ghost btn-icon" onClick={()=>{setShowIcsImport(false);setIcsPreview(null);setIcsResult(null);}}><I n="x"/></button>
          </div>
          <div className="modal-body">
            {icsLoading ? (
              <div style={{textAlign:"center",padding:"24px 0",color:"var(--text2)"}}>Analisi in corso…</div>
            ) : icsResult?.error ? (
              <div style={{background:"#FEE2E2",border:"1px solid #FECACA",borderRadius:8,padding:"10px 14px",color:"#991B1B",fontSize:13}}>✗ {icsResult.error}</div>
            ) : icsResult ? (
              <>
                <div style={{background:"#DCFCE7",border:"1px solid #BBF7D0",borderRadius:8,padding:"10px 14px",color:"#15803D",fontSize:13,marginBottom:12}}>
                  ✓ Importati <strong>{icsResult.importati}</strong> appuntamenti futuri
                  {icsResult.passati > 0 && <span style={{fontSize:11,marginLeft:8,opacity:0.8}}>({icsResult.passati} passati ignorati)</span>}
                </div>
                {icsResult.saltati?.length > 0 && (
                  <div style={{fontSize:12}}>
                    <div style={{fontWeight:600,marginBottom:6,color:"var(--text2)"}}>Non importati ({icsResult.saltati.length}):</div>
                    <div style={{maxHeight:180,overflowY:"auto",background:"var(--surface2)",borderRadius:6,padding:"8px 10px"}}>
                      {icsResult.saltati.map((s,i)=>(
                        <div key={i} style={{padding:"3px 0",borderBottom:"1px solid var(--line-soft)",color:"var(--text2)"}}>
                          <strong>{s.nome}</strong> — <span style={{color:"#DC2626"}}>{s.motivo}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : icsPreview ? (
              <>
                <div style={{fontSize:13,marginBottom:8,display:"flex",flexWrap:"wrap",gap:8}}>
                  <span style={{background:"var(--surface2)",borderRadius:6,padding:"3px 8px"}}>
                    Totale nel file: <strong>{icsPreview.totale}</strong>
                  </span>
                  {icsPreview.passati > 0 && (
                    <span style={{background:"#F3F4F6",borderRadius:6,padding:"3px 8px",color:"var(--text3)"}}>
                      Passati ignorati: <strong>{icsPreview.passati}</strong>
                    </span>
                  )}
                  <span style={{background:"#DCFCE7",borderRadius:6,padding:"3px 8px",color:"#15803D"}}>
                    Futuri abbinati: <strong>{icsPreview.trovati}</strong>
                  </span>
                  {icsPreview.non_trovati > 0 && (
                    <span style={{background:"#FEE2E2",borderRadius:6,padding:"3px 8px",color:"#991B1B"}}>
                      Paziente non trovato: <strong>{icsPreview.non_trovati}</strong>
                    </span>
                  )}
                </div>
                {icsPreview.futuri > 30 && (
                  <div style={{fontSize:11,color:"var(--text3)",marginBottom:6}}>
                    Anteprima primi 30 eventi futuri — verranno importati tutti i {icsPreview.trovati} abbinati.
                  </div>
                )}
                <div style={{maxHeight:280,overflowY:"auto",fontSize:12}}>
                  <table style={{width:"100%",borderCollapse:"collapse"}}>
                    <thead><tr style={{background:"var(--surface2)"}}>
                      <th style={{padding:"5px 8px",textAlign:"left"}}>Nome nel file ICS</th>
                      <th style={{padding:"5px 8px",textAlign:"left"}}>Data</th>
                      <th style={{padding:"5px 8px",textAlign:"left"}}>Paziente abbinato</th>
                    </tr></thead>
                    <tbody>
                      {icsPreview.preview.map((row,i)=>(
                        <tr key={i} style={{borderBottom:"1px solid var(--line-soft)"}}>
                          <td style={{padding:"5px 8px"}}>{row.summary}</td>
                          <td style={{padding:"5px 8px",color:"var(--text3)"}}>{row.data||"—"} {row.ora||""}</td>
                          <td style={{padding:"5px 8px"}}>
                            {row.paziente_trovato
                              ? <span style={{color:"#16a34a"}}>✓ {row.paziente_nome}</span>
                              : <span style={{color:"#DC2626"}}>✗ non trovato</span>
                            }
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {icsPreview.non_trovati > 0 && (
                  <div style={{marginTop:8,fontSize:11,color:"var(--text3)",background:"#FEF3C7",borderRadius:6,padding:"6px 10px"}}>
                    ⚠ {icsPreview.non_trovati} pazienti non trovati: verifica che il nome nel file ICS corrisponda all'anagrafica (es. "Cognome Nome" o "Nome Cognome").
                  </div>
                )}
              </>
            ) : null}
          </div>
          <div className="modal-footer">
            {icsPreview && !icsResult && (
              <button className="btn btn-primary" onClick={eseguiIcsImport} disabled={icsLoading||icsPreview.trovati===0}>
                <I n="check" s={13}/> Importa {icsPreview.trovati} appuntamenti
              </button>
            )}
            <button className="btn btn-secondary" onClick={()=>{setShowIcsImport(false);setIcsPreview(null);setIcsResult(null);}}>
              {icsResult ? 'Chiudi' : 'Annulla'}
            </button>
          </div>
        </div></div>
      )}
    </div>
  );
}

// ─── RECALL PAGE ─────────────────────────────────────────────────────────────
function RecallPage({ recallList, onOpen }) {
  const [filter, setFilter] = useState("tutti");
  const filtered = filter==="tutti" ? recallList : recallList.filter(p=>{
    const u=recallUrgency(p);
    return u&&u.level===filter;
  });

  return (
    <div className="page">
      <div className="stats-grid" style={{marginBottom:18}}>
        {[["Alta urgenza",recallList.filter(p=>recallUrgency(p)?.level==="alta").length,"c-red",">12 mesi"],["Media urgenza",recallList.filter(p=>recallUrgency(p)?.level==="media").length,"c-warn","9-12 mesi"],["Bassa urgenza",recallList.filter(p=>recallUrgency(p)?.level==="bassa").length,"c-green","6-9 mesi"],["Score medio",Math.round(recallList.reduce((s,p)=>s+p.score,0)/Math.max(recallList.length,1)),"c-purple","priorità media"],].map(([l,v,c,s])=>(
        <div key={l} className={`stat ${c}`}><div className="stat-label">{l}</div><div className="stat-val">{v}</div><div className="stat-sub">{s}</div></div>
      ))}
      </div>

      <div className="tabs">
        {[["tutti","Tutti"],["alta","Alta urgenza"],["media","Media"],["bassa","Bassa"]].map(([id,l])=>(
          <div key={id} className={`tab${filter===id?" active":""}`} onClick={()=>setFilter(id)}>{l}</div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <div className="flex fac gap2"><span className="card-title">Lista recall</span><span className="lvl-badge lvl-1">L1 AUTOMATICO</span></div>
          <span className="text-xs-muted">{filtered.length} pazienti</span>
        </div>
        <div className="card-body">
          {filtered.map(p=>{
            const u=recallUrgency(p);
            return (
              <div key={p.id} className="recall-item" onClick={()=>onOpen(p)}>
                <div className="recall-urgency" style={{background:u.color}}/>
                <div style={{flex:1}}>
                  <div className="text-sm font-bold">{p.cognome} {p.nome}</div>
                  <div className="text-xs-muted">Ultima visita: {p.ultima_visita ? new Date(p.ultima_visita).toLocaleDateString("it-IT") : "—"} — {u.label}</div>
                </div>
                <div className={`score ${scoreBadge(p.score)}`}>{p.score}</div>
                <span className={`badge ${u.level==="alta"?"bg-red":u.level==="media"?"bg-orange":"bg-green"}`}>{u.level}</span>
                {waLink(p.telefono)
                  ? <a href={waLink(p.telefono)} target="_blank" rel="noopener noreferrer"
                      className="btn btn-sm" style={{background:"#DCFCE7",color:"#15803D",border:"1px solid #BBF7D0",gap:5,textDecoration:"none"}}
                      onClick={e=>e.stopPropagation()}>
                      <I n="whatsapp" s={12}/>Richiama
                    </a>
                  : <span className="text-xs-muted" onClick={e=>e.stopPropagation()}>No tel.</span>
                }
              </div>
            );
          })}
          {filtered.length===0&&<div className="empty">Nessun paziente in questa categoria</div>}
        </div>
      </div>
    </div>
  );
}

// ─── PREVENTIVI PAGE ──────────────────────────────────────────────────────────
function PreventiviPage({ preventivi, prevScaduti, onUpdate, onDelete }) {
  const [filter,setFilter]=useState("tutti");
  const filtered=filter==="tutti"?preventivi:preventivi.filter(p=>p.stato===filter);

  return (
    <div className="page">
      {prevScaduti.length>0&&<div className="alert-banner mb4">⚠️ {prevScaduti.length} preventivi in attesa da più di 7 giorni — follow-up necessario</div>}
      <div className="stats-grid" style={{gridTemplateColumns:"repeat(3,1fr)",marginBottom:18}}>
        <div className="stat c-warn"><div className="stat-label">In attesa</div><div className="stat-val">€{preventivi.filter(p=>p.stato==="in_attesa").reduce((s,p)=>s+Number(p.totale),0).toLocaleString("it")}</div></div>
        <div className="stat c-green"><div className="stat-label">Accettati</div><div className="stat-val">€{preventivi.filter(p=>p.stato==="accettato").reduce((s,p)=>s+Number(p.totale),0).toLocaleString("it")}</div></div>
        <div className="stat c-red"><div className="stat-label">Rifiutati</div><div className="stat-val">€{preventivi.filter(p=>p.stato==="rifiutato").reduce((s,p)=>s+Number(p.totale),0).toLocaleString("it")}</div></div>
      </div>
      <div className="tabs">{[["tutti","Tutti"],["in_attesa","In attesa"],["accettato","Accettati"],["rifiutato","Rifiutati"]].map(([id,l])=><div key={id} className={`tab${filter===id?" active":""}`} onClick={()=>setFilter(id)}>{l}</div>)}</div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Paziente</th><th>Data</th><th>Attesa</th><th>Totale</th><th>Stato</th><th>WhatsApp</th><th></th></tr></thead>
            <tbody>
              {filtered.map(pr=>{
                const giorni=daysAgo(pr.created_at);
                const link=waLink(pr.paziente_telefono);
                return (
                  <tr key={pr.id}>
                    <td><strong>{pr.paziente_nome}</strong>{pr.paziente_telefono&&<div className="text-xs-muted">{pr.paziente_telefono}</div>}</td>
                    <td className="text-sm" data-label="Data">{pr.created_at ? new Date(pr.created_at).toLocaleDateString("it-IT") : "—"}</td>
                    <td data-label="Attesa">{pr.stato==="in_attesa"?<span className={`badge ${giorni>7?"bg-red":giorni>3?"bg-orange":"bg-gray"}`}>{giorni}gg</span>:<span className="text-xs-muted">—</span>}</td>
                    <td data-label="Totale"><strong>{totPreventivoTxt(pr)}</strong></td>
                    <td data-label="Stato"><select className="form-select" style={{width:"auto",fontSize:11.5,padding:"3px 7px"}} value={pr.stato} onChange={e=>onUpdate({...pr,stato:e.target.value})}><option value="in_attesa">In attesa</option><option value="accettato">Accettato</option><option value="rifiutato">Rifiutato</option></select></td>
                    <td data-label="WhatsApp">
                      {pr.stato==="in_attesa" && (
                        link
                          ? <a href={link} target="_blank" rel="noopener noreferrer" className="btn btn-sm" style={{background:"#DCFCE7",color:"#15803D",border:"1px solid #BBF7D0",gap:5,textDecoration:"none"}}><I n="whatsapp" s={12}/>Follow-up</a>
                          : <span className="text-xs-muted">No telefono</span>
                      )}
                    </td>
                    <td>
                      <button className="btn btn-ghost btn-icon btn-sm" style={{color:"#DC2626"}} onClick={()=>onDelete(pr.id)} title="Elimina preventivo"><I n="trash" s={12}/></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── PACCHETTI PAGE ───────────────────────────────────────────────────────────
function PacchettiPage() {
  const FORM_VUOTO = {nome:"",descrizione:"",prezzo:"",rate:"",mensile:"",colore:"#2B5741",prestazioni:[""]};
  const [pacchetti, setPacchetti] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(FORM_VUOTO);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const carica = () =>
    apiFetch('/api/pacchetti').then(r=>r.json())
      .then(d=>{ setPacchetti(Array.isArray(d)?d:[]); setLoading(false); });

  useEffect(() => { carica(); }, []);

  const salva = async () => {
    if (!form.nome.trim() || !form.prezzo) { setErr('Nome e prezzo sono obbligatori'); return; }
    setSaving(true); setErr('');
    const r = await apiFetch('/api/pacchetti', { method:'POST', body: JSON.stringify({
      nome: form.nome.trim(),
      descrizione: form.descrizione||null,
      prezzo: parseFloat(form.prezzo),
      rate: form.rate ? parseInt(form.rate) : null,
      prezzo_mensile: form.mensile ? parseFloat(form.mensile) : null,
      colore: form.colore,
      prestazioni: form.prestazioni.filter(Boolean),
    })});
    if (r.ok) {
      await carica();
      setShowModal(false);
      setForm(FORM_VUOTO);
    } else {
      const d = await r.json().catch(()=>({}));
      setErr(d.error || 'Errore nel salvataggio');
    }
    setSaving(false);
  };

  const elimina = async (id) => {
    await apiFetch(`/api/pacchetti/${id}`, {method:'DELETE'});
    setPacchetti(prev => prev.filter(p => p.id !== id));
  };

  if (loading) return <div className="page"><div className="loading">Caricamento…</div></div>;

  return (
    <div className="page">
      <div style={{display:"flex",justifyContent:"flex-end",marginBottom:16}}>
        <button className="btn btn-primary" onClick={()=>{setShowModal(true);setErr('');}}><I n="plus" s={13}/>Nuovo pacchetto</button>
      </div>
      {pacchetti.length===0 && <div style={{color:'var(--text3)',fontSize:13,textAlign:'center',padding:40}}>Nessun pacchetto. Aggiungine uno!</div>}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:16}}>
        {pacchetti.map(pk=>(
          <div key={pk.id} className="pacchetto-card">
            <div className="pacchetto-head" style={{background:pk.colore}}>
              <div style={{fontSize:15,fontWeight:700,marginBottom:4}}>{pk.nome}</div>
              <div style={{fontSize:22,fontWeight:700,fontFamily:"var(--font-display)",marginTop:10}}>
                €{Number(pk.prezzo).toLocaleString('it')}
                {pk.prezzo_mensile&&<span style={{fontSize:13,opacity:.8,fontWeight:400}}> · €{pk.prezzo_mensile}/mese</span>}
              </div>
              {pk.descrizione&&<div style={{fontSize:12,opacity:.85,marginTop:4}}>{pk.descrizione}</div>}
            </div>
            <div className="pacchetto-body">
              {(pk.prestazioni||[]).map((f,i)=><div key={i} className="pacchetto-feat"><span style={{color:"var(--accent)"}}>✓</span>{f}</div>)}
              <div style={{marginTop:12,display:"flex",justifyContent:"flex-end"}}>
                <button className="btn btn-danger btn-sm" onClick={()=>elimina(pk.id)}><I n="trash" s={12}/>Elimina</button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {showModal&&(
        <div className="overlay"><div className="modal modal-lg">
          <div className="modal-header"><div className="modal-title">Nuovo pacchetto</div><button className="btn btn-ghost btn-icon" onClick={()=>setShowModal(false)}><I n="x"/></button></div>
          <div className="modal-body">
            <div className="form-group"><label className="form-label">Nome *</label><input className="form-input" autoFocus value={form.nome} onChange={e=>setForm({...form,nome:e.target.value})}/></div>
            <div className="form-group"><label className="form-label">Descrizione</label><textarea className="form-textarea" rows={2} value={form.descrizione} onChange={e=>setForm({...form,descrizione:e.target.value})}/></div>
            <div className="form-row3 mb3">
              <div className="form-group"><label className="form-label">Prezzo € *</label><input type="number" className="form-input" value={form.prezzo} onChange={e=>setForm({...form,prezzo:e.target.value})}/></div>
              <div className="form-group"><label className="form-label">Rate mensili</label><input type="number" className="form-input" value={form.rate} onChange={e=>setForm({...form,rate:e.target.value})}/></div>
              <div className="form-group"><label className="form-label">€/mese</label><input type="number" className="form-input" value={form.mensile} onChange={e=>setForm({...form,mensile:e.target.value})}/></div>
            </div>
            <div className="form-group"><label className="form-label">Colore card</label><input type="color" className="form-input" style={{height:40}} value={form.colore} onChange={e=>setForm({...form,colore:e.target.value})}/></div>
            <div className="section-title" style={{marginTop:8}}>Prestazioni incluse</div>
            {form.prestazioni.map((f,i)=>(
              <div key={i} className="form-group" style={{display:'flex',gap:6}}>
                <input className="form-input" style={{flex:1}} placeholder="Es. Detartrasi x2" value={f} onChange={e=>{const p=[...form.prestazioni];p[i]=e.target.value;setForm({...form,prestazioni:p});}}/>
                {form.prestazioni.length>1&&<button className="btn btn-ghost btn-icon btn-sm" onClick={()=>setForm({...form,prestazioni:form.prestazioni.filter((_,j)=>j!==i)})}><I n="x" s={11}/></button>}
              </div>
            ))}
            <button className="btn btn-secondary btn-sm" onClick={()=>setForm({...form,prestazioni:[...form.prestazioni,""]})}><I n="plus" s={12}/>Aggiungi voce</button>
            {err&&<div style={{color:'#DC2626',fontSize:12,marginTop:10,fontWeight:600}}>{err}</div>}
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={()=>{setShowModal(false);setForm(FORM_VUOTO);setErr('');}}>Annulla</button>
            <button className="btn btn-primary" onClick={salva} disabled={saving||!form.nome.trim()||!form.prezzo}><I n="check" s={13}/>{saving?'Salvo…':'Salva'}</button>
          </div>
        </div></div>
      )}
    </div>
  );
}

// ─── CONSENSI INFORMATI ─────────────────────────────────────────────────────
// Apre una finestra e stampa il consenso compilato con i dati veri del paziente.
// I segnaposto {{...}} nel testo del template sono sostituiti qui; quelli senza
// una fonte dati nel gestionale (es. luogo di nascita) restano come rigo bianco
// nel .docx originale e non vengono toccati.
function stampaConsenso(c, impostazioni) {
  const w = window.open('', '_blank', 'width=800,height=900');
  if (!w) { alert('Popup bloccato dal browser: abilita i popup per questo sito e riprova.'); return; }
  const esc = htmlEsc;
  const blank = (n) => '_'.repeat(n);
  const dataNascita = c.paziente_data_nascita ? new Date(c.paziente_data_nascita).toLocaleDateString('it-IT') : blank(14);
  const contatti = [c.paziente_telefono, c.paziente_email].filter(Boolean).join(' · ') || blank(30);
  const tokens = {
    studio_nome:           esc(impostazioni.nome_studio) || blank(40),
    studio_indirizzo:      esc(impostazioni.indirizzo) || blank(40),
    studio_telefono:       esc(impostazioni.telefono) || blank(35),
    studio_direttore:      esc(impostazioni.direttore_sanitario) || blank(35),
    paziente_nome:         esc(`${c.paziente_cognome} ${c.paziente_nome}`),
    paziente_data_nascita: dataNascita,
    paziente_cf:           esc(c.paziente_cf) || blank(16),
    paziente_contatti:     contatti,
    paziente_luogo_nascita: esc(c.luogo_nascita) || blank(30),
    paziente_residenza:     esc(c.residenza) || blank(45),
  };
  let corpo = esc(c.template_testo);
  Object.entries(tokens).forEach(([k, v]) => { corpo = corpo.split(`{{${k}}}`).join(v); });

  // Nella riga bianca sotto "Firma e timbro dell'odontoiatra" (non quella del
  // paziente, identica ma sopra) mettiamo solo il timbro dello studio — vale
  // come timbro e firma uniti — allineato a destra, sopra quella riga.
  const rigaFirmaMedico = `Firma e timbro dell'odontoiatra\n${blank(34)}`;
  if (corpo.includes(rigaFirmaMedico)) {
    const timbroHtml = safeImgSrc(impostazioni.timbro_base64)
      ? `<div style="display:flex;justify-content:flex-end;margin:4px 0"><img src="${safeImgSrc(impostazioni.timbro_base64)}" style="max-height:90px;max-width:140px;object-fit:contain" alt="timbro"/></div>`
      : '';
    corpo = corpo.split(rigaFirmaMedico).join(`Firma e timbro dell'odontoiatra\n${timbroHtml}`);
  }

  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(c.template_titolo)}</title>
  <style>
    body{font-family:'Times New Roman',serif;margin:0;padding:40px;font-size:11.5pt;color:#111;max-width:720px;white-space:pre-wrap;line-height:1.55}
    @media print{body{padding:20px}}
  </style></head><body>${corpo}</body></html>`);
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); }, 400);
}

// Sezione riusata sia dalla pagina "Consensi" in sidebar (pazienteFisso assente,
// mostra la ricerca paziente) sia dal tab "Consensi" dentro la scheda paziente
// (pazienteFisso passato, ricerca nascosta e archivio già filtrato).
function ConsentiSection({ pazienteFisso, pazienti, onOpenPaz }) {
  const [subtab, setSubtab] = useState('emetti');
  const [templates, setTemplates] = useState([]);
  const [emessi, setEmessi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pazSel, setPazSel] = useState(null);
  const [pazQ, setPazQ] = useState('');
  const [pazFocus, setPazFocus] = useState(false);
  const [filtroStato, setFiltroStato] = useState('tutti');
  const [emettendo, setEmettendo] = useState(null);
  const [impostazioni, setImpostazioni] = useState({});
  const [formEmissione, setFormEmissione] = useState(null); // {template, cf, dataNascita, luogoNascita, residenza, salvaAnagrafica}
  const [ultimoLuogoNascita, setUltimoLuogoNascita] = useState('');
  const [ultimaResidenza, setUltimaResidenza] = useState('');
  const [categorieChiuse, setCategorieChiuse] = useState(new Set());
  // Dati appena salvati in anagrafica in questa sessione, per non richiederli di nuovo
  // se si emette subito un secondo consenso per lo stesso paziente.
  const [anagraficaAggiornata, setAnagraficaAggiornata] = useState({});

  const caricaEmessi = () => {
    const qs = pazienteFisso ? `?paziente_id=${pazienteFisso.id}` : '';
    return apiFetch(`/api/consensi-emessi${qs}`).then(r=>r.json()).then(d=>setEmessi(Array.isArray(d)?d:[]));
  };

  useEffect(() => {
    Promise.all([
      apiFetch('/api/consensi-template').then(r=>r.json()).then(d=>setTemplates(Array.isArray(d)?d:[])),
      caricaEmessi(),
      apiFetch('/api/settings').then(r=>r.json()).then(d=>{ if (d && !d.error) setImpostazioni(d); }),
    ]).then(()=>setLoading(false));
  }, [pazienteFisso?.id]);

  const pazientiFiltrati = pazQ.length>=2
    ? (pazienti||[]).filter(p => pazCorrisponde(p, pazQ)).slice(0,8)
    : [];

  const targetPazBase = pazienteFisso || pazSel;
  // Applica eventuali dati salvati in anagrafica durante questa sessione (vedi sopra),
  // così riaprendo subito un secondo consenso per lo stesso paziente non li richiede di nuovo.
  const targetPaz = targetPazBase
    ? { ...targetPazBase, ...(anagraficaAggiornata[targetPazBase.id] || {}) }
    : null;

  const apriModuloEmissione = (template) => {
    if (!targetPaz) { alert('Seleziona prima un paziente'); return; }
    setFormEmissione({
      template,
      cf: targetPaz.cf || '',
      dataNascita: targetPaz.data_nascita ? targetPaz.data_nascita.slice(0,10) : '',
      luogoNascita: targetPaz.luogo_nascita || ultimoLuogoNascita,
      residenza: targetPaz.residenza || ultimaResidenza,
      salvaAnagrafica: true,
    });
  };

  const confermaEmissione = async () => {
    const { template, cf, dataNascita, luogoNascita, residenza, salvaAnagrafica } = formEmissione;
    setEmettendo(template.id);
    const r = await apiFetch('/api/consensi-emessi', {
      method: 'POST',
      body: JSON.stringify({
        paziente_id: targetPaz.id,
        template_id: template.id,
        luogo_nascita: luogoNascita || null,
        residenza: residenza || null,
      }),
    });
    if (!r.ok) { setEmettendo(null); alert('Errore nella creazione del consenso'); return; }

    // Se l'operatore ha compilato un campo che in anagrafica mancava, e ha lasciato
    // spuntato "salva anche in anagrafica", lo salviamo sul paziente una volta per tutte.
    const daSalvare = {};
    if (salvaAnagrafica) {
      if (cf && !targetPaz.cf) daSalvare.cf = cf;
      if (dataNascita && !targetPaz.data_nascita) daSalvare.data_nascita = dataNascita;
      if (luogoNascita && !targetPaz.luogo_nascita) daSalvare.luogo_nascita = luogoNascita;
      if (residenza && !targetPaz.residenza) daSalvare.residenza = residenza;
    }
    if (Object.keys(daSalvare).length > 0) {
      const rp = await apiFetch(`/api/pazienti/${targetPaz.id}/dati-identificativi`, {
        method: 'PATCH', body: JSON.stringify(daSalvare),
      });
      if (rp.ok) {
        setAnagraficaAggiornata(prev => ({ ...prev, [targetPaz.id]: { ...prev[targetPaz.id], ...daSalvare } }));
      } else {
        const err = await rp.json().catch(()=>({}));
        alert(`Consenso emesso, ma non sono riuscito a salvare i dati in anagrafica: ${err.error || 'errore sconosciuto'}`);
      }
    }

    setEmettendo(null);
    setUltimoLuogoNascita(luogoNascita);
    setUltimaResidenza(residenza);
    setFormEmissione(null);
    const nuovo = await r.json();
    await caricaEmessi();
    const dettaglio = await apiFetch(`/api/consensi-emessi/${nuovo.id}`).then(r=>r.json());
    stampaConsenso(dettaglio, impostazioni);
  };

  const ristampa = async (id) => {
    const dettaglio = await apiFetch(`/api/consensi-emessi/${id}`).then(r=>r.json());
    stampaConsenso(dettaglio, impostazioni);
  };

  const segnaFirmato = async (id) => {
    const r = await apiFetch(`/api/consensi-emessi/${id}`, { method:'PATCH', body: JSON.stringify({ stato:'firmato' }) });
    if (r.ok) caricaEmessi();
  };

  const revoca = async (id) => {
    if (!window.confirm('Revocare questo consenso? Lo stato resterà tracciato come revocato.')) return;
    const r = await apiFetch(`/api/consensi-emessi/${id}`, { method:'PATCH', body: JSON.stringify({ stato:'revocato' }) });
    if (r.ok) caricaEmessi();
  };

  const categorie = [...new Set(templates.map(t=>t.categoria))];
  const emessiFiltrati = filtroStato==='tutti' ? emessi : emessi.filter(e=>e.stato===filtroStato);
  const toggleCategoria = (cat) => {
    setCategorieChiuse(prev => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat); else next.add(cat);
      return next;
    });
  };

  if (loading) return <div className="loading">Caricamento…</div>;

  return (
    <div>
      <div className="tabs">
        {[['emetti','Emetti'],['consulta','Consulta']].map(([id,l])=>(
          <div key={id} className={`tab${subtab===id?' active':''}`} onClick={()=>setSubtab(id)}>{l}</div>
        ))}
      </div>

      {subtab==='emetti' && (
        <div style={{marginTop:16}}>
          {!pazienteFisso && (
            <div className="form-group" style={{position:'relative',maxWidth:420,marginBottom:20}}>
              <label className="form-label">Paziente</label>
              {pazSel ? (
                <div style={{display:'flex',alignItems:'center',gap:8,padding:'8px 12px',background:'var(--surface2)',borderRadius:8}}>
                  <strong style={{fontSize:13}}>{pazSel.cognome} {pazSel.nome}</strong>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{setPazSel(null); setPazQ('');}}><I n="x" s={12}/></button>
                </div>
              ) : (
                <>
                  <input className="form-input" placeholder="Cerca per nome o cognome..." value={pazQ}
                    onChange={e=>setPazQ(e.target.value)} onFocus={()=>setPazFocus(true)}
                    onBlur={()=>setTimeout(()=>setPazFocus(false),150)} />
                  {pazFocus && pazientiFiltrati.length>0 && (
                    <div style={{position:'absolute',zIndex:300,top:'100%',left:0,right:0,background:'white',border:'1px solid var(--border)',borderRadius:6,boxShadow:'0 4px 16px rgba(0,0,0,.12)',maxHeight:200,overflowY:'auto'}}>
                      {pazientiFiltrati.map(p=>(
                        <div key={p.id} style={{padding:'8px 12px',cursor:'pointer',fontSize:13}}
                          onMouseDown={()=>{setPazSel(p); setPazQ('');}}>
                          {p.cognome} {p.nome}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {categorie.map(cat => {
            const aperta = !categorieChiuse.has(cat);
            return (
              <div key={cat} style={{marginBottom:18}}>
                <div className="section-title" style={{cursor:'pointer',userSelect:'none',display:'flex',alignItems:'center',gap:6}}
                  onClick={()=>toggleCategoria(cat)}>
                  <span style={{display:'inline-block',transition:'transform .15s',transform:aperta?'rotate(90deg)':'rotate(0deg)',fontSize:10}}>▸</span>
                  {cat}
                </div>
                {aperta && (
                  <div style={{display:'grid',gap:8}}>
                    {templates.filter(t=>t.categoria===cat).map(t=>(
                      <div key={t.id} className="card" style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 16px'}}>
                        <span style={{fontSize:13.5,fontWeight:600}}>{t.titolo}</span>
                        <button className="btn btn-primary btn-sm" disabled={emettendo===t.id || !targetPaz}
                          onClick={()=>apriModuloEmissione(t)}>
                          {emettendo===t.id ? 'Emissione…' : 'Emetti'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {subtab==='consulta' && (
        <div style={{marginTop:16}}>
          <div className="tabs" style={{marginBottom:12}}>
            {[['tutti','Tutti'],['emesso','Emesso'],['firmato','Firmato'],['revocato','Revocato']].map(([id,l])=>(
              <div key={id} className={`tab${filtroStato===id?' active':''}`} onClick={()=>setFiltroStato(id)}>{l}</div>
            ))}
          </div>
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead><tr>
                  {!pazienteFisso && <th>Paziente</th>}
                  <th>Modulo</th><th>Data</th><th>Stato</th><th>Medico</th><th></th>
                </tr></thead>
                <tbody>
                  {emessiFiltrati.map(e=>(
                    <tr key={e.id}>
                      {!pazienteFisso && (
                        <td style={{cursor:'pointer'}} onClick={()=>onOpenPaz && onOpenPaz({id:e.paziente_id})}>
                          <strong>{e.paziente_cognome} {e.paziente_nome}</strong>
                        </td>
                      )}
                      <td data-label={pazienteFisso?undefined:"Modulo"}>{e.template_titolo}</td>
                      <td className="text-sm" data-label="Data">{new Date(e.data_emissione).toLocaleDateString('it-IT')}</td>
                      <td data-label="Stato"><span className={`badge ${e.stato==='firmato'?'bg-green':e.stato==='revocato'?'bg-red':'bg-gray'}`}>{e.stato}</span></td>
                      <td className="text-sm" data-label="Medico">{e.medico_nome ? `${e.medico_nome} ${e.medico_cognome}` : '—'}</td>
                      <td>
                        <div style={{display:'flex',gap:6,justifyContent:'flex-end'}}>
                          <button className="btn btn-ghost btn-sm" onClick={()=>ristampa(e.id)}>Ristampa</button>
                          {e.stato==='emesso' && <button className="btn btn-secondary btn-sm" onClick={()=>segnaFirmato(e.id)}>Segna firmato</button>}
                          {e.stato==='firmato' && <button className="btn btn-ghost btn-sm" style={{color:'#DC2626'}} onClick={()=>revoca(e.id)}>Revoca</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {emessiFiltrati.length===0 && (
                    <tr><td colSpan={pazienteFisso?5:6} style={{textAlign:'center',color:'var(--text3)',padding:24}}>Nessun consenso emesso</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {formEmissione && (
        <div className="overlay"><div className="modal">
          <div className="modal-header">
            <div className="modal-title">{formEmissione.template.titolo}</div>
            <button className="btn btn-ghost btn-icon" onClick={()=>setFormEmissione(null)}><I n="x"/></button>
          </div>
          <div className="modal-body">
            {(() => {
              const mancaCf = !targetPaz?.cf, mancaData = !targetPaz?.data_nascita,
                    mancaLuogo = !targetPaz?.luogo_nascita, mancaResidenza = !targetPaz?.residenza;
              const qualcosaManca = mancaCf || mancaData || mancaLuogo || mancaResidenza;
              const giaInAnagrafica = <span style={{color:'var(--text3)',fontWeight:400}}> (già in anagrafica)</span>;
              return (<>
                <div style={{fontSize:12,color:'var(--text3)',marginBottom:14}}>
                  Paziente: <strong>{targetPaz?.cognome} {targetPaz?.nome}</strong>. {qualcosaManca
                    ? 'I dati mancanti in anagrafica puoi compilarli qui: lasciali vuoti per scriverli a mano sulla copia stampata, oppure compilali e verranno salvati anche in anagrafica.'
                    : 'Tutti questi dati sono già in anagrafica.'}
                </div>
                <div className="form-group">
                  <label className="form-label">Codice Fiscale{!mancaCf && giaInAnagrafica}</label>
                  <input className="form-input" placeholder="es. RSSMRA80A01B354U" value={formEmissione.cf}
                    disabled={!mancaCf}
                    onChange={e=>setFormEmissione(f=>({...f, cf:e.target.value.toUpperCase()}))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Data di nascita{!mancaData && giaInAnagrafica}</label>
                  <input type="date" className="form-input" value={formEmissione.dataNascita}
                    disabled={!mancaData}
                    onChange={e=>setFormEmissione(f=>({...f, dataNascita:e.target.value}))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Luogo di nascita{!mancaLuogo && giaInAnagrafica}</label>
                  <input className="form-input" placeholder="es. Cagliari" value={formEmissione.luogoNascita}
                    disabled={!mancaLuogo}
                    onChange={e=>setFormEmissione(f=>({...f, luogoNascita:e.target.value}))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Residenza (indirizzo, città){!mancaResidenza && giaInAnagrafica}</label>
                  <input className="form-input" placeholder="es. Via Roma 1, Cagliari" value={formEmissione.residenza}
                    disabled={!mancaResidenza}
                    onChange={e=>setFormEmissione(f=>({...f, residenza:e.target.value}))} />
                </div>
                {qualcosaManca && (
                  <label style={{display:'flex',alignItems:'center',gap:8,fontSize:12.5,marginTop:6,cursor:'pointer'}}>
                    <input type="checkbox" checked={formEmissione.salvaAnagrafica}
                      onChange={e=>setFormEmissione(f=>({...f, salvaAnagrafica:e.target.checked}))} />
                    Salva anche in anagrafica i dati mancanti che compilo qui
                  </label>
                )}
              </>);
            })()}
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={()=>setFormEmissione(null)}>Annulla</button>
            <button className="btn btn-primary" onClick={confermaEmissione} disabled={emettendo===formEmissione.template.id}>
              <I n="check" s={13}/> {emettendo===formEmissione.template.id ? 'Emissione…' : 'Emetti e stampa'}
            </button>
          </div>
        </div></div>
      )}
    </div>
  );
}

function ConsentiPage({ pazienti, onOpenPaz }) {
  return (
    <div className="page">
      <ConsentiSection pazienti={pazienti} onOpenPaz={onOpenPaz} />
    </div>
  );
}

// ─── PREMI PAGE ───────────────────────────────────────────────────────────────
function PremiPage({ vendite, utenti, pacchetti, pazienti }) {
  const byVend = utenti.map(u=>({ ...u, mie:vendite.filter(v=>v.venditoreId===u.id), tot:vendite.filter(v=>v.venditoreId===u.id).reduce((s,v)=>s+v.importo,0) })).sort((a,b)=>b.tot-a.tot);
  const maxT = Math.max(...byVend.map(u=>u.tot),1);
  return (
    <div className="page">
      <div className="stats-grid" style={{marginBottom:18}}>
        <div className="stat c-green"><div className="stat-label">Vendite totali</div><div className="stat-val">{vendite.length}</div><div className="stat-sub">pacchetti</div></div>
        <div className="stat c-blue"><div className="stat-label">Ricavi pacchetti</div><div className="stat-val">€{vendite.reduce((s,v)=>s+v.importo,0).toLocaleString("it")}</div></div>
        <div className="stat c-warn"><div className="stat-label">Top venditore</div><div className="stat-val">{byVend[0]?.nome.split(" ")[0]}</div><div className="stat-sub">{byVend[0]?.mie.length} vendite</div></div>
        <div className="stat c-purple"><div className="stat-label">Media/venditore</div><div className="stat-val">€{Math.round(vendite.reduce((s,v)=>s+v.importo,0)/utenti.length)}</div></div>
      </div>
      <div className="g2">
        <div className="card">
          <div className="card-header"><span className="card-title">Classifica venditori</span></div>
          <div className="card-body">
            {byVend.map((u,i)=>(
              <div key={u.id} className="flex fac gap2" style={{padding:"10px 0",borderBottom:"1px solid var(--border)"}}>
                <div className={`rank-num${i===0?" gold":""}`}>{i+1}</div>
                <div style={{flex:1}}><div className="text-sm font-bold">{u.nome}</div><div className="text-xs-muted">{u.ruolo} · {u.mie.length} vendite</div></div>
                <div className="rank-bar"><div className="rank-fill" style={{width:`${(u.tot/maxT)*100}%`}}/></div>
                <strong style={{fontSize:13.5,color:"var(--accent)",minWidth:60,textAlign:"right"}}>€{u.tot.toLocaleString("it")}</strong>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header"><span className="card-title">Dettaglio vendite</span></div>
          <div className="card-body" style={{padding:0}}>
            <div className="table-wrap">
            <table>
              <thead><tr><th>Data</th><th>Pacchetto</th><th>Paziente</th><th>Venditore</th><th>€</th></tr></thead>
              <tbody>
                {vendite.sort((a,b)=>b.data.localeCompare(a.data)).map(v=>{
                  const pk=pacchetti.find(x=>x.id===v.pacchettoId);
                  const paz=pazienti.find(x=>x.id===v.pazienteId);
                  const vend=utenti.find(x=>x.id===v.venditoreId);
                  return (<tr key={v.id}><td className="text-xs-muted">{v.data}</td><td className="text-sm" data-label="Pacchetto">{pk?.nome?.split(" ").slice(0,2).join(" ")}</td><td className="text-sm" data-label="Paziente">{paz?.cognome}</td><td className="text-xs-muted" data-label="Venditore">{vend?.nome?.split(" ").slice(-1)}</td><td data-label="€"><strong>€{v.importo}</strong></td></tr>);
                })}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── FATTURAZIONE PAGE ────────────────────────────────────────────────────────
function FattPage({ preventivi, pazienti, onUpdate }) {
  const [syncing,setSyncing]=useState(false);
  const [syncOk,setSyncOk]=useState(false);
  const accettati=preventivi.filter(p=>p.stato==="accettato");
  const sync=()=>{setSyncing(true);setTimeout(()=>{setSyncing(false);setSyncOk(true);setTimeout(()=>setSyncOk(false),3000)},1800)};
  return (
    <div className="page">
      <div className="genya-bar">
        <div>
          <div style={{fontSize:15,fontWeight:700,marginBottom:5}}>Genya One Click</div>
          <div className="flex fac gap2" style={{fontSize:12.5,opacity:.85}}>
            <span className={`dot ${syncOk?"dot-green":"dot-yellow"} pulse`}/>
            {syncOk?"Sincronizzazione completata ✓":"In attesa di sincronizzazione"}
          </div>
          <div style={{fontSize:11,opacity:.4,marginTop:5}}>API REST · GDPR compliant · L4 automazione</div>
        </div>
        <div className="flex fac gap2">
          <span className="lvl-badge lvl-4">L4 AUTO</span>
          <button className="btn" style={{background:"rgba(255,255,255,0.15)",color:"#fff",border:"1px solid rgba(255,255,255,0.25)"}} onClick={sync}>
            {syncing?<span className="pulse">Sync in corso…</span>:<><I n="genya" s={13}/>Sincronizza Genya</>}
          </button>
        </div>
      </div>

      <div style={{background:"#FEF3C7",border:"1px solid #FDE68A",borderRadius:8,padding:"10px 14px",fontSize:12.5,color:"#B45309",marginBottom:18}}>
        <strong>L4 — Automazione attiva a regime:</strong> ogni preventivo accettato genererà automaticamente una bozza fattura in Genya ogni ora. Nessun click manuale necessario.
      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">Preventivi pronti per fatturazione</span><span className="badge bg-green">{accettati.length} da fatturare</span></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Paziente</th><th>CF</th><th>Data</th><th>Importo</th><th>Voci</th><th>Genya</th></tr></thead>
            <tbody>
              {accettati.map(pr=>{
                const paz=pazienti.find(p=>p.id===pr.pazienteId);
                return (
                  <tr key={pr.id}>
                    <td><strong>{paz?.cognome} {paz?.nome}</strong></td>
                    <td className="text-xs-muted" data-label="CF">{paz?.cf}</td>
                    <td className="text-sm" data-label="Data">{pr.data}</td>
                    <td data-label="Importo"><strong>€{pr.totale.toLocaleString("it")}</strong></td>
                    <td className="text-xs-muted" data-label="Voci">{pr.voci.map(v=>v.desc).join(", ")}</td>
                    <td><button className="btn btn-sm btn-primary" onClick={sync}><I n="invoice" s={12}/>Invia</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── TESSERINO ────────────────────────────────────────────────────────────────
function TesserinoPage({ utenteAuth }) {
  const isRiunito = utenteAuth?.ruolo === "riunito";

  const [step,       setStep]      = useState(isRiunito ? "operatore" : "riunito");
  const [riuniti,    setRiuniti]   = useState([]);
  const [operatori,  setOperatori] = useState([]);
  const [selRiunito, setSelRiunito] = useState(
    isRiunito ? { id: utenteAuth.riunito_id, nome: `Riunito ${utenteAuth.cognome}` } : null
  );
  const [feedback, setFeedback] = useState(null);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    const fetchRiuniti = isRiunito
      ? Promise.resolve([])
      : apiFetch("/api/riuniti").then(r => r.json());

    Promise.all([
      fetchRiuniti,
      apiFetch("/api/operatori").then(r => r.json()),
    ]).then(([r, o]) => {
      setRiuniti(Array.isArray(r) ? r : []);
      setOperatori(Array.isArray(o) ? o : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  // Se è un riunito loggato, carica anche il nome reale dal DB
  useEffect(() => {
    if (!isRiunito) return;
    apiFetch("/api/riuniti?tutti=1")
      .then(r => r.json())
      .then(list => {
        const found = list.find(r => r.id === utenteAuth.riunito_id);
        if (found) setSelRiunito(found);
      })
      .catch(() => {});
  }, []);

  const selezionaRiunito = (r) => {
    setSelRiunito(r);
    setStep("operatore");
    setFeedback(null);
  };

  const timbra = async (op) => {
    try {
      const r = await apiFetch("/api/presenze/timbra", {
        method: "POST",
        body: JSON.stringify({ operatore_id: op.id, riunito_id: selRiunito?.id }),
      });
      const data = await r.json();
      setFeedback({ nome: `${op.nome} ${op.cognome}`, ...data });
      setTimeout(() => setFeedback(null), 5000);
    } catch {}
  };

  const initials  = (op) => `${op.nome[0]}${op.cognome[0]}`.toUpperCase();
  const roleBadge = { medico: "b-concluso", assistente: "b-da-eseguire", igienista: "b-in-corso" };

  if (loading) return <div className="page"><div className="empty">Caricamento…</div></div>;

  return (
    <div className="page">
      {step === "riunito" ? (
        <>
          <p className="text-sm text-muted" style={{ marginBottom: 24 }}>
            Seleziona il riunito in cui lavorerai oggi.
          </p>
          {riuniti.length === 0 ? (
            <div className="empty">Nessun riunito attivo — contatta l'amministratore.</div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 16 }}>
              {riuniti.map((r, i) => {
                const c = r.colore || '#2B7A85';
                return (
                  <div key={r.id}
                    style={{ cursor:"pointer", background:"var(--white)", border:`2px solid ${c}20`, borderRadius:"var(--r-lg)", padding:"36px 20px 28px", textAlign:"center", boxShadow:"var(--sh-sm)", transition:"transform .15s,box-shadow .15s" }}
                    onClick={() => selezionaRiunito(r)}
                    onMouseEnter={e => { e.currentTarget.style.transform="translateY(-3px)"; e.currentTarget.style.boxShadow="var(--sh-md)"; e.currentTarget.style.borderColor=c; }}
                    onMouseLeave={e => { e.currentTarget.style.transform=""; e.currentTarget.style.boxShadow="var(--sh-sm)"; e.currentTarget.style.borderColor=`${c}20`; }}>
                    <div style={{
                      width:72, height:72, borderRadius:"var(--r-lg)",
                      background:c, color:"#fff",
                      display:"flex", alignItems:"center", justifyContent:"center",
                      fontSize:30, fontWeight:800, margin:"0 auto 18px", boxShadow:`0 8px 24px ${c}44`,
                    }}>{i + 1}</div>
                    <div style={{ fontSize:17, fontWeight:700, color:"var(--ink)" }}>{r.nome}</div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="flex fac gap2" style={{ marginBottom: 20 }}>
            {!isRiunito && (
              <button className="btn btn-secondary btn-sm"
                onClick={() => { setStep("riunito"); setFeedback(null); }}>
                <I n="back" s={13} /> Cambia riunito
              </button>
            )}
            <span className="badge bg-green" style={{ fontSize: 13, padding: "4px 12px" }}>{selRiunito?.nome}</span>
          </div>
          <p className="text-sm text-muted" style={{ marginBottom: 16 }}>
            Chi è presente? Tocca il tuo nome per timbrare. Il sistema rileva automaticamente mattina o pomeriggio (spartiacque ore 14:00 ora italiana).
          </p>
          {feedback && (
            <div className={`alert-banner${feedback.registrata ? "" : " red"}`} style={{ marginBottom: 20 }}>
              {feedback.registrata
                ? `Buona ${feedback.fascia}! ${feedback.nome} registrato/a in ${selRiunito?.nome}.`
                : `${feedback.nome} — presenza ${feedback.fascia} già registrata per oggi.`}
            </div>
          )}
          {operatori.length === 0 ? (
            <div className="empty">Nessun operatore attivo.</div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 16 }}>
              {operatori.map(op => {
                const c = op.colore || '#2B7A85';
                return (
                  <div key={op.id}
                    style={{ cursor:"pointer", background:"var(--white)", border:`2px solid ${c}20`, borderRadius:"var(--r-lg)", padding:"28px 16px 22px", textAlign:"center", boxShadow:"var(--sh-sm)", transition:"transform .15s,box-shadow .15s" }}
                    onClick={() => timbra(op)}
                    onMouseEnter={e => { e.currentTarget.style.transform="translateY(-3px)"; e.currentTarget.style.boxShadow="var(--sh-md)"; e.currentTarget.style.borderColor=c; }}
                    onMouseLeave={e => { e.currentTarget.style.transform=""; e.currentTarget.style.boxShadow="var(--sh-sm)"; e.currentTarget.style.borderColor=`${c}20`; }}>
                    <div style={{
                      width:64, height:64, borderRadius:"50%",
                      background:c, color:"#fff",
                      display:"flex", alignItems:"center", justifyContent:"center",
                      fontSize:22, fontWeight:800, margin:"0 auto 14px", boxShadow:`0 6px 18px ${c}44`,
                    }}>{initials(op)}</div>
                    <div style={{ fontSize:14, fontWeight:700, color:"var(--ink)", marginBottom:6 }}>{op.nome}<br/>{op.cognome}</div>
                    <span className={`badge ${roleBadge[op.ruolo] || "bg-gray"}`}>{op.ruolo}</span>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── REPORT COMPENSI ──────────────────────────────────────────────────────────
function CompensazionePage() {
  const oggi      = new Date().toISOString().slice(0,10);
  const primoMese = oggi.slice(0,7) + "-01";

  const [operatori, setOperatori] = useState([]);
  const [selected,  setSelected]  = useState("");
  const [dal,       setDal]       = useState(primoMese);
  const [al,        setAl]        = useState(oggi);
  const [report,    setReport]    = useState(null);
  const [presenze,  setPresenze]  = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [errore,    setErrore]    = useState("");

  useEffect(() => {
    apiFetch("/api/operatori?tutti=1").then(r => r.json()).then(setOperatori).catch(() => {});
  }, []);

  const opSelezionato = operatori.find(o => o.id === parseInt(selected));
  const isAssistente  = opSelezionato?.ruolo === "assistente";

  const calcola = async () => {
    if (!selected) return;
    setLoading(true); setErrore(""); setReport(null); setPresenze([]);
    try {
      const [rReport, rPresenze] = await Promise.all([
        apiFetch(`/api/prestazioni/report/${selected}?dal=${dal}&al=${al}`).then(r => r.json()),
        apiFetch(`/api/presenze?operatore_id=${selected}&dal=${dal}&al=${al}`).then(r => r.json()),
      ]);
      if (rReport.error) { setErrore(rReport.error); } else { setReport(rReport); setPresenze(rPresenze); }
    } catch { setErrore("Errore di connessione"); }
    setLoading(false);
  };

  const esportaCSV = () => {
    if (!presenze.length || !opSelezionato) return;
    const nomeFile = `presenze_${opSelezionato.cognome}_${al.slice(0,7)}.csv`;
    const righe = [
      `Operatore;${opSelezionato.cognome} ${opSelezionato.nome}`,
      `Ruolo;${opSelezionato.ruolo}`,
      `Periodo;${dal} → ${al}`,
      '',
      'Data;Fascia;Ore',
      ...presenze.map(p => {
        const data = new Date(p.data).toLocaleDateString('it-IT');
        return `${data};${p.fascia};4`;
      }),
      '',
      `Totale presenze;${presenze.length};`,
      `Totale giornate;${(presenze.length / 2).toFixed(1)};`,
      `Totale ore;${presenze.length * 4};`,
    ];
    const csv = '﻿' + righe.join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = nomeFile; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page">
      <div className="card" style={{marginBottom:18}}>
        <div className="card-body">
          <div className="form-row3">
            <div className="form-group">
              <label className="form-label">Operatore</label>
              <select className="form-select" value={selected} onChange={e => { setSelected(e.target.value); setReport(null); }}>
                <option value="">— Seleziona —</option>
                {operatori.map(op => (
                  <option key={op.id} value={op.id}>{op.cognome} {op.nome} ({op.ruolo})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Dal</label>
              <input type="date" className="form-input" value={dal} onChange={e => setDal(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Al</label>
              <input type="date" className="form-input" value={al} onChange={e => setAl(e.target.value)} />
            </div>
          </div>
          <button className="btn btn-primary" onClick={calcola} disabled={!selected || loading}>
            {loading ? "Calcolo in corso…" : "Calcola"}
          </button>
        </div>
      </div>

      {errore && <div className="alert-banner red" style={{marginBottom:16}}>{errore}</div>}

      {report && (
        <>
          {/* ── STAT CARD DIVERSE PER ASSISTENTE vs MEDICO ── */}
          <div className="card" style={{marginBottom:18}}>
            <div className="card-header">
              <span className="card-title">{report.operatore.cognome} {report.operatore.nome}</span>
              <span className="text-xs-muted">{dal} → {al}</span>
            </div>
            <div className="card-body">
              {isAssistente ? (
                <div className="stats-grid" style={{gridTemplateColumns:"repeat(3,1fr)",marginBottom:0}}>
                  <div className="stat c-blue">
                    <div className="stat-label">Presenze (mezze giornate)</div>
                    <div className="stat-val">{report.mezze_giornate}</div>
                    <div className="stat-sub">timbrature registrate</div>
                  </div>
                  <div className="stat c-green">
                    <div className="stat-label">Giornate lavorate</div>
                    <div className="stat-val">{(report.mezze_giornate / 2).toFixed(1)}</div>
                    <div className="stat-sub">ogni presenza = 0.5 giornata</div>
                  </div>
                  <div className="stat c-warn">
                    <div className="stat-label">Ore totali</div>
                    <div className="stat-val">{report.mezze_giornate * 4}</div>
                    <div className="stat-sub">4 ore per ogni presenza</div>
                  </div>
                </div>
              ) : (
                <div className="stats-grid" style={{gridTemplateColumns:"repeat(4,1fr)",marginBottom:0}}>
                  <div className="stat c-blue">
                    <div className="stat-label">Mezze giornate</div>
                    <div className="stat-val">{report.mezze_giornate}</div>
                    <div className="stat-sub">{report.n_prestazioni} prestazioni</div>
                  </div>
                  <div className="stat c-green">
                    <div className="stat-label">Incasso totale</div>
                    <div className="stat-val">€{Number(report.incasso_totale).toLocaleString("it")}</div>
                  </div>
                  <div className="stat c-warn">
                    <div className="stat-label">Costo materiali</div>
                    <div className="stat-val">€{Number(report.materiali_totale).toLocaleString("it")}</div>
                  </div>
                  <div className="stat c-purple">
                    <div className="stat-label">Compenso dovuto</div>
                    <div className="stat-val" style={{color:"var(--accent)"}}>€{Number(report.compenso).toLocaleString("it")}</div>
                    <div className="stat-sub">{report.dettaglio}</div>
                  </div>
                </div>
              )}
              {!isAssistente && !report.tipo_compenso && (
                <div className="alert-banner" style={{marginTop:16}}>
                  Nessuna regola di compenso impostata — vai in Gestione Operatori per configurarla.
                </div>
              )}
            </div>
          </div>

          {presenze.length > 0 && (
            <div className="card">
              <div className="card-header">
                <span className="card-title">Dettaglio presenze</span>
                <div className="flex fac gap2">
                  <span className="badge bg-blue">{presenze.length} timbrature</span>
                  {isAssistente && (
                    <button className="btn btn-secondary btn-sm" onClick={esportaCSV}>
                      <I n="file" s={12} /> Esporta CSV
                    </button>
                  )}
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Fascia</th>
                      {isAssistente && <th>Ore</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {presenze.map(p => (
                      <tr key={p.id}>
                        <td>{new Date(p.data).toLocaleDateString('it-IT')}</td>
                        <td data-label="Fascia"><span className={`badge ${p.fascia==="mattina"?"bg-blue":"bg-orange"}`}>{p.fascia}</span></td>
                        {isAssistente && <td className="text-sm" data-label="Ore">4h</td>}
                      </tr>
                    ))}
                  </tbody>
                  {isAssistente && (
                    <tfoot>
                      <tr>
                        <td colSpan={2} style={{fontWeight:600, padding:"10px 13px", borderTop:"2px solid var(--border)"}}>
                          Totale
                        </td>
                        <td style={{fontWeight:600, padding:"10px 13px", borderTop:"2px solid var(--border)"}}>
                          {presenze.length * 4}h
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── FOGLIO GIORNALIERE (admin) ───────────────────────────────────────────────
function GiornalierePage() {
  const oggi = new Date();
  const [anno, setAnno] = useState(oggi.getFullYear());
  const [mese, setMese] = useState(oggi.getMonth() + 1);
  const [dati, setDati] = useState([]);
  const [loading, setLoading] = useState(false);

  const nomiMesi = ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno',
                    'Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];

  useEffect(() => {
    setLoading(true);
    apiFetch(`/api/presenze/giornaliere?anno=${anno}&mese=${mese}`)
      .then(r => r.json())
      .then(d => { setDati(Array.isArray(d) ? d : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [anno, mese]);

  const giorniMese = new Date(anno, mese, 0).getDate();
  const giorni = Array.from({length: giorniMese}, (_, i) => i + 1);
  const pad2 = n => String(n).padStart(2, '0');
  const giornoPad = g => `${anno}-${pad2(mese)}-${pad2(g)}`;
  const dowOfDay = g => new Date(anno, mese - 1, g).getDay();
  const isWeG = g => { const d = dowOfDay(g); return d === 0 || d === 6; };
  const totaleOp = op => Object.values(op.giorni).reduce((s, v) => s + v, 0);

  const stampa = () => {
    const nomiGiorniB = ['D','L','M','M','G','V','S'];

    const headerCols = giorni.map(g => {
      const dow = dowOfDay(g);
      const we = isWeG(g);
      return `<th style="background:${we?'#D1D5DB':'#F9FAFB'};width:18px;padding:1px 0;font-size:8px;border:1px solid #9CA3AF;text-align:center">` +
             `<div>${g}</div><div style="font-size:6px;color:#6B7280">${nomiGiorniB[dow]}</div></th>`;
    }).join('');

    const righe = dati.map((op, idx) => {
      const oreOrdCols = giorni.map(g => {
        const ore = op.giorni[giornoPad(g)];
        const we = isWeG(g);
        return `<td style="background:${we?'#D1D5DB':'#FFFFFF'};text-align:center;border:1px solid #9CA3AF;font-size:8px;padding:1px;${ore?'font-weight:700;color:#166534':''}">` +
               `${ore||''}</td>`;
      }).join('');
      const emptyCols = giorni.map(g =>
        `<td style="background:${isWeG(g)?'#D1D5DB':'#FFFFFF'};border:1px solid #9CA3AF;padding:1px"></td>`
      ).join('');
      const tot = totaleOp(op);
      return `<tr>
        <td rowspan="3" style="border:1px solid #9CA3AF;text-align:center;font-size:8px;vertical-align:middle;padding:2px">${idx+1}</td>
        <td rowspan="3" style="border:1px solid #9CA3AF;font-size:8px;vertical-align:middle;padding:2px 4px;white-space:nowrap">
          <strong>${op.cognome} ${op.nome}</strong><br/><span style="font-size:7px;color:#6B7280">${op.ruolo}</span>
        </td>
        <td style="border:1px solid #9CA3AF;font-size:8px;text-align:center;font-weight:700;padding:1px 2px">O</td>
        ${oreOrdCols}
        <td style="border:1px solid #9CA3AF;text-align:center;font-size:9px;font-weight:700;background:#DCFCE7;color:#166534">${tot||''}</td>
        <td style="border:1px solid #9CA3AF"></td><td style="border:1px solid #9CA3AF"></td>
      </tr>
      <tr>
        <td style="border:1px solid #9CA3AF;font-size:8px;text-align:center;font-weight:700;padding:1px 2px">S</td>
        ${emptyCols}
        <td style="border:1px solid #9CA3AF"></td><td style="border:1px solid #9CA3AF"></td><td style="border:1px solid #9CA3AF"></td>
      </tr>
      <tr>
        <td style="border:1px solid #9CA3AF;font-size:8px;text-align:center;font-weight:700;padding:1px 2px">A</td>
        ${emptyCols}
        <td style="border:1px solid #9CA3AF"></td><td style="border:1px solid #9CA3AF"></td><td style="border:1px solid #9CA3AF"></td>
      </tr>`;
    }).join('');

    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<title>Giornaliere ${nomiMesi[mese-1]} ${anno}</title>
<style>
  body{font-family:Arial,sans-serif;margin:6mm}
  @page{size:A4 landscape;margin:8mm}
  table{border-collapse:collapse;width:100%;table-layout:fixed}
  *{box-sizing:border-box}
</style></head><body>
<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:5px;gap:10px">
  <div>
    <div style="font-size:8px;font-weight:700;text-transform:uppercase;color:#6B7280">DITTA O REPARTO</div>
    <div style="font-size:14px;font-weight:700">Sardent srls</div>
  </div>
  <div style="text-align:center;flex:1">
    <div style="font-size:10px;font-weight:700">REGISTRO PRESENZE PER FORNITURA DATI AL CONSULENTE DEL LAVORO</div>
    <div style="font-size:8px;color:#374151">PER LIBRO UNICO DEL LAVORO — Art. 39 L.133/2008</div>
  </div>
  <div style="text-align:right;font-size:9px;white-space:nowrap">
    <div><strong>Periodo:</strong> ${nomiMesi[mese-1]} ${anno}</div>
    <div style="margin-top:4px;border:1px solid #9CA3AF;padding:2px 6px;font-size:8px">FOGLIO PRESENZE n. ____</div>
  </div>
</div>
<table>
  <thead>
    <tr style="background:#F3F4F6">
      <th style="border:1px solid #9CA3AF;padding:2px 4px;font-size:8px;width:22px">N.</th>
      <th style="border:1px solid #9CA3AF;padding:2px 4px;font-size:8px;width:100px;text-align:left">Cognome e nome</th>
      <th style="border:1px solid #9CA3AF;padding:2px;font-size:8px;width:16px"></th>
      ${headerCols}
      <th style="border:1px solid #9CA3AF;padding:1px 2px;font-size:7px;width:22px;text-align:center">TOT O</th>
      <th style="border:1px solid #9CA3AF;padding:1px 2px;font-size:7px;width:22px;text-align:center">TOT S</th>
      <th style="border:1px solid #9CA3AF;padding:1px 2px;font-size:7px;width:22px;text-align:center">TOT A</th>
    </tr>
  </thead>
  <tbody>${righe}</tbody>
</table>
<div style="margin-top:8px;font-size:7px;color:#6B7280;border-top:1px solid #E5E7EB;padding-top:5px">
  <strong>LEGENDA RIGHE:</strong> O=Ore Ordinarie &nbsp;|&nbsp; S=Ore Straordinarie &nbsp;|&nbsp; A=Altro (indicare giustificativo) &nbsp;&nbsp;
  <strong>CODICI:</strong> FE=Ferie &nbsp; ML=Malattia &nbsp; PE=Permessi &nbsp; MT=Maternità &nbsp; IN=Infortunio &nbsp; AN=Assenza non retribuita &nbsp; SC=Sciopero &nbsp; CG=CIG
</div>
</body></html>`;

    const w = window.open('', '_blank', 'width=1400,height=900');
    w.document.write(html);
    w.document.close();
    setTimeout(() => w.print(), 400);
  };

  const dowLabels = 'DLMMGVS';

  return (
    <div className="page">
      <div className="card mb4">
        <div className="card-body">
          <div className="flex fac gap2" style={{flexWrap:'wrap'}}>
            <div className="form-group mb0">
              <label className="form-label">Mese</label>
              <select className="form-select" value={mese} onChange={e=>setMese(Number(e.target.value))}>
                {nomiMesi.map((m,i)=><option key={i+1} value={i+1}>{m}</option>)}
              </select>
            </div>
            <div className="form-group mb0">
              <label className="form-label">Anno</label>
              <input type="number" className="form-input" style={{width:88}} value={anno}
                onChange={e=>setAnno(Number(e.target.value))} min="2024" max="2030"/>
            </div>
            <div style={{alignSelf:'flex-end'}}>
              <button className="btn btn-primary" onClick={stampa} disabled={loading||dati.length===0}>
                <I n="printer" s={13}/> Stampa PDF
              </button>
            </div>
            <div style={{alignSelf:'flex-end',marginLeft:'auto'}}>
              <span className="text-muted text-sm">{dati.length} operatori · {nomiMesi[mese-1]} {anno}</span>
            </div>
          </div>
        </div>
      </div>
      {loading ? (
        <div className="card"><div className="empty">Caricamento…</div></div>
      ) : dati.length === 0 ? (
        <div className="card"><div className="empty">Nessun operatore con presenze nel periodo selezionato.</div></div>
      ) : (
        <>
        <div className="foglio-mobile-note card" style={{display:'none',padding:'24px',textAlign:'center',color:'var(--slate)'}}>
          <div style={{fontSize:32,marginBottom:8}}>🖥️</div>
          <div style={{fontWeight:600,marginBottom:4}}>Foglio disponibile su desktop</div>
          <div style={{fontSize:13}}>Il foglio giornaliere ha troppe colonne per uno schermo piccolo. Aprilo da un computer o ruota il tablet in orizzontale.</div>
        </div>
        <div className="foglio-table-wrap card" style={{overflowX:'auto'}}>
          <table style={{borderCollapse:'collapse',fontSize:10,width:'100%'}}>
            <thead>
              <tr style={{background:'var(--mist)'}}>
                <th style={{border:'1px solid var(--border)',padding:'3px 6px',minWidth:28}}>N.</th>
                <th style={{border:'1px solid var(--border)',padding:'3px 6px',minWidth:130,textAlign:'left'}}>Cognome e nome</th>
                <th style={{border:'1px solid var(--border)',padding:'3px 5px',minWidth:20}}></th>
                {giorni.map(g=>{
                  const we = isWeG(g);
                  const dow = dowOfDay(g);
                  return (
                    <th key={g} style={{
                      border:'1px solid var(--border)',padding:'2px 1px',minWidth:24,
                      textAlign:'center',fontSize:9,
                      background:we?'var(--surface2)':'var(--mist)',
                      color:we?'var(--text3)':'inherit',
                    }}>
                      <div>{g}</div>
                      <div style={{fontSize:7,opacity:.7}}>{dowLabels[dow]}</div>
                    </th>
                  );
                })}
                <th style={{border:'1px solid var(--border)',padding:'2px 4px',fontSize:9,textAlign:'center',minWidth:38,whiteSpace:'nowrap'}}>TOT O</th>
              </tr>
            </thead>
            <tbody>
              {dati.map((op, idx) => [
                <tr key={`${op.id}-o`}>
                  <td rowSpan={3} style={{border:'1px solid var(--border)',textAlign:'center',verticalAlign:'middle',fontWeight:600}}>{idx+1}</td>
                  <td rowSpan={3} style={{border:'1px solid var(--border)',padding:'3px 6px',verticalAlign:'middle'}}>
                    <div style={{fontWeight:600,whiteSpace:'nowrap'}}>{op.cognome} {op.nome}</div>
                    <div style={{fontSize:9,color:'var(--text3)',textTransform:'capitalize'}}>{op.ruolo}</div>
                  </td>
                  <td style={{border:'1px solid var(--border)',textAlign:'center',fontWeight:700,fontSize:10,color:'var(--accent)',padding:'2px 4px'}}>O</td>
                  {giorni.map(g=>{
                    const key = giornoPad(g);
                    const ore = op.giorni[key];
                    const we = isWeG(g);
                    return (
                      <td key={g} style={{
                        border:'1px solid var(--border)',textAlign:'center',fontSize:9,padding:'1px',
                        background:we?'var(--surface2)':ore?'#F0FDF4':'inherit',
                        color:ore?'#166534':'inherit',fontWeight:ore?700:400,
                      }}>{ore||''}</td>
                    );
                  })}
                  <td rowSpan={3} style={{border:'1px solid var(--border)',textAlign:'center',fontWeight:700,background:'#DCFCE7',color:'#166534',fontSize:12,verticalAlign:'middle'}}>
                    {totaleOp(op)||'—'}
                  </td>
                </tr>,
                <tr key={`${op.id}-s`}>
                  <td style={{border:'1px solid var(--border)',textAlign:'center',fontWeight:700,fontSize:10,color:'var(--slate)',padding:'2px 4px'}}>S</td>
                  {giorni.map(g=>(
                    <td key={g} style={{border:'1px solid var(--border)',background:isWeG(g)?'var(--surface2)':'inherit',padding:'2px 1px'}}></td>
                  ))}
                </tr>,
                <tr key={`${op.id}-a`}>
                  <td style={{border:'1px solid var(--border)',textAlign:'center',fontWeight:700,fontSize:10,color:'var(--slate)',padding:'2px 4px'}}>A</td>
                  {giorni.map(g=>(
                    <td key={g} style={{border:'1px solid var(--border)',background:isWeG(g)?'var(--surface2)':'inherit',padding:'2px 1px'}}></td>
                  ))}
                </tr>,
              ])}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}

// ─── APPUNTAMENTI MAURIZIO ────────────────────────────────────────────────────
function MaurizioPage() {
  const oggi = new Date().toISOString().slice(0,10);
  const [dal, setDal] = useState(oggi);
  const [al,  setAl]  = useState(() => {
    const d = new Date(); d.setDate(d.getDate()+13);
    return d.toISOString().slice(0,10);
  });
  const [lista, setLista]     = useState([]);
  const [loading, setLoading] = useState(false);

  const carica = async () => {
    setLoading(true);
    const r = await apiFetch(`/api/appuntamenti?dal=${dal}&al=${al}&tecnico_presente=true`);
    if (r.ok) {
      const d = await r.json();
      setLista(d.filter(a => a.tecnico_presente && a.stato !== 'cancellato'));
    }
    setLoading(false);
  };

  useEffect(() => { carica(); }, [dal, al]);

  const fmtData = (s) => {
    if (!s) return '';
    const [y,m,g] = s.slice(0,10).split('-');
    const gg = ['Dom','Lun','Mar','Mer','Gio','Ven','Sab'];
    const dow = gg[new Date(s).getDay()];
    return `${dow} ${g}/${m}/${y}`;
  };

  const stampa = () => {
    const nomeStudio = 'Sardent Dental';
    const righe = lista.map(a => `
      <tr>
        <td>${fmtData(a.data)}</td>
        <td>${a.start_time?.slice(0,5)||''} – ${a.end_time?.slice(0,5)||''}</td>
        <td>${a.paziente_nome||''}</td>
        <td>${a.riunito||''}</td>
        <td>${a.tipo||''}</td>
        <td>${a.note||''}</td>
      </tr>`).join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/>
      <title>Appuntamenti Maurizio</title>
      <style>
        body{font-family:Arial,sans-serif;font-size:12px;margin:30px}
        h2{margin:0 0 4px;font-size:16px}
        p{margin:0 0 16px;color:#666;font-size:11px}
        table{width:100%;border-collapse:collapse}
        th{background:#f0f0f0;padding:6px 8px;text-align:left;border:1px solid #ccc;font-size:11px;text-transform:uppercase}
        td{padding:6px 8px;border:1px solid #ddd;vertical-align:top}
        tr:nth-child(even) td{background:#fafafa}
        .footer{margin-top:40px;font-size:10px;color:#aaa;text-align:center}
        @media print{body{margin:10mm} .no-print{display:none}}
      </style></head><body>
      <div class="no-print" style="margin-bottom:16px">
        <button onclick="window.print()" style="padding:8px 18px;background:#2C6B77;color:#fff;border:none;border-radius:6px;font-size:13px;cursor:pointer">🖨 Stampa</button>
      </div>
      <h2>🔬 Appuntamenti — presenza tecnico di laboratorio</h2>
      <p>${nomeStudio} — dal ${dal} al ${al} — Stampato il ${new Date().toLocaleDateString('it-IT')}</p>
      <table><thead><tr>
        <th>Data</th><th>Orario</th><th>Paziente</th><th>Riunito</th><th>Tipo</th><th>Note</th>
      </tr></thead><tbody>${righe}</tbody></table>
      <div class="footer">Lista generata dal gestionale Sardent</div>
      </body></html>`;
    const w = window.open('','_blank','width=900,height=700');
    w.document.write(html);
    w.document.close();
  };

  return (
    <div className="page">
      <div className="card" style={{marginBottom:16}}>
        <div className="card-header">
          <span className="card-title">🔬 Appuntamenti con tecnico di laboratorio</span>
          <button className="btn btn-secondary btn-sm" onClick={stampa} disabled={lista.length===0}>
            🖨 Stampa lista
          </button>
        </div>
        <div className="card-body">
          <div className="form-row mb3" style={{gap:12,flexWrap:'wrap',alignItems:'flex-end'}}>
            <div className="form-group" style={{minWidth:140}}>
              <label className="form-label">Dal</label>
              <input type="date" className="form-input" value={dal} onChange={e=>setDal(e.target.value)}/>
            </div>
            <div className="form-group" style={{minWidth:140}}>
              <label className="form-label">Al</label>
              <input type="date" className="form-input" value={al} onChange={e=>setAl(e.target.value)}/>
            </div>
            <button className="btn btn-primary btn-sm" onClick={carica} disabled={loading}>
              {loading ? 'Carico…' : 'Aggiorna'}
            </button>
          </div>
        </div>
      </div>

      {loading && <div className="empty">Caricamento…</div>}
      {!loading && lista.length === 0 && (
        <div className="empty">Nessun appuntamento con tecnico nel periodo selezionato.</div>
      )}
      {!loading && lista.length > 0 && (
        <div className="card">
          <div className="card-body" style={{padding:0}}>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Data</th><th>Orario</th><th>Paziente</th>
                    <th>Riunito</th><th>Tipo</th><th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {lista
                    .sort((a,b) => (a.data+a.start_time).localeCompare(b.data+b.start_time))
                    .map(a => (
                      <tr key={a.id}>
                        <td data-label="Data" className="font-bold text-sm">{fmtData(a.data)}</td>
                        <td data-label="Orario" className="text-sm" style={{whiteSpace:'nowrap'}}>
                          {a.start_time?.slice(0,5)} – {a.end_time?.slice(0,5)}
                        </td>
                        <td data-label="Paziente" className="font-bold">{a.paziente_nome}</td>
                        <td data-label="Riunito" className="text-sm">{a.riunito}</td>
                        <td data-label="Tipo">
                          <span style={{fontSize:11,fontWeight:600,padding:'2px 8px',borderRadius:20,background:'var(--mist)',color:'var(--slate)'}}>
                            {a.tipo}
                          </span>
                        </td>
                        <td data-label="Note" className="text-xs-muted">{a.note||'—'}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── REPORT ECONOMICO (admin) ─────────────────────────────────────────────────
function ReportPage() {
  const oggi      = new Date().toISOString().slice(0, 10);
  const primoMese = oggi.slice(0, 7) + "-01";

  const [dal,     setDal]     = useState(primoMese);
  const [al,      setAl]      = useState(oggi);
  const [dati,    setDati]    = useState([]);
  const [loading, setLoading] = useState(false);
  const [caricato, setCaricato] = useState(false);

  const carica = async () => {
    setLoading(true);
    try {
      const r = await apiFetch(`/api/prestazioni?dal=${dal}&al=${al}`);
      const data = await r.json();
      setDati(Array.isArray(data) ? data : []);
      setCaricato(true);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { carica(); }, []);

  // ── AGGREGAZIONI ──────────────────────────────────────────
  const incassoTot  = dati.reduce((s, p) => s + Number(p.incasso), 0);
  const matTot      = dati.reduce((s, p) => s + Number(p.costo_materiali), 0);
  const margineTot  = incassoTot - matTot;

  const byOp = {};
  dati.forEach(p => {
    if (!byOp[p.operatore_id]) byOp[p.operatore_id] = {
      nome: `${p.operatore_cognome} ${p.operatore_nome}`,
      n: 0, incasso: 0, materiali: 0,
    };
    byOp[p.operatore_id].n++;
    byOp[p.operatore_id].incasso    += Number(p.incasso);
    byOp[p.operatore_id].materiali  += Number(p.costo_materiali);
  });
  const opList = Object.values(byOp).sort((a, b) => b.incasso - a.incasso);

  const byPrest = {};
  dati.forEach(p => {
    const key = p.prestazione_nome || "—";
    if (!byPrest[key]) byPrest[key] = { n: 0, incasso: 0 };
    byPrest[key].n++;
    byPrest[key].incasso += Number(p.incasso);
  });
  const prestList = Object.entries(byPrest)
    .map(([nome, v]) => ({ nome, ...v }))
    .sort((a, b) => b.incasso - a.incasso)
    .slice(0, 8);

  return (
    <div className="page">
      {/* FILTRI */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body">
          <div className="flex fac gap3" style={{ flexWrap: "wrap" }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Dal</label>
              <input type="date" className="form-input" value={dal} onChange={e => setDal(e.target.value)} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Al</label>
              <input type="date" className="form-input" value={al} onChange={e => setAl(e.target.value)} />
            </div>
            <div style={{ paddingTop: 18 }}>
              <button className="btn btn-primary" onClick={carica} disabled={loading}>
                {loading ? "Caricamento…" : "Aggiorna"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* KPI */}
      <div className="stats-grid" style={{ marginBottom: 20 }}>
        <div className="stat c-green">
          <div className="stat-label">Incasso totale</div>
          <div className="stat-val">€{incassoTot.toLocaleString("it", { minimumFractionDigits: 2 })}</div>
          <div className="stat-sub">{dati.length} prestazioni</div>
        </div>
        <div className="stat c-warn">
          <div className="stat-label">Costo materiali</div>
          <div className="stat-val">€{matTot.toLocaleString("it", { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="stat c-blue">
          <div className="stat-label">Margine</div>
          <div className="stat-val">€{margineTot.toLocaleString("it", { minimumFractionDigits: 2 })}</div>
          <div className="stat-sub">
            {incassoTot > 0 ? `${Math.round((margineTot / incassoTot) * 100)}% sul fatturato` : "—"}
          </div>
        </div>
        <div className="stat c-purple">
          <div className="stat-label">Operatori</div>
          <div className="stat-val">{opList.length}</div>
          <div className="stat-sub">attivi nel periodo</div>
        </div>
      </div>

      {caricato && dati.length === 0 && (
        <div className="empty">Nessuna prestazione nel periodo selezionato.</div>
      )}

      {dati.length > 0 && (
        <>
          <div className="g2" style={{ marginBottom: 20 }}>
            {/* PER OPERATORE */}
            <div className="card">
              <div className="card-header"><span className="card-title">Per operatore</span></div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Operatore</th><th>N°</th><th>Incasso</th><th>Materiali</th><th>Margine</th></tr>
                  </thead>
                  <tbody>
                    {opList.map((op, i) => (
                      <tr key={i}>
                        <td><strong>{op.nome}</strong></td>
                        <td data-label="N°">{op.n}</td>
                        <td data-label="Incasso">€{op.incasso.toFixed(2)}</td>
                        <td className="text-muted" data-label="Materiali">€{op.materiali.toFixed(2)}</td>
                        <td data-label="Margine"><span className="badge bg-green">€{(op.incasso - op.materiali).toFixed(2)}</span></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr style={{ borderTop: "2px solid var(--border)" }}>
                      <td colSpan={2} style={{ padding: "10px 13px", fontWeight: 600 }}>Totale</td>
                      <td style={{ padding: "10px 13px", fontWeight: 600 }}>€{incassoTot.toFixed(2)}</td>
                      <td style={{ padding: "10px 13px", color: "var(--text2)" }}>€{matTot.toFixed(2)}</td>
                      <td style={{ padding: "10px 13px" }}><span className="badge bg-green">€{margineTot.toFixed(2)}</span></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* TOP PRESTAZIONI */}
            <div className="card">
              <div className="card-header"><span className="card-title">Top prestazioni</span></div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Prestazione</th><th>N°</th><th>Incasso</th></tr></thead>
                  <tbody>
                    {prestList.map((p, i) => (
                      <tr key={i}>
                        <td>{p.nome}</td>
                        <td data-label="N°">{p.n}</td>
                        <td data-label="Incasso"><strong>€{p.incasso.toFixed(2)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* DETTAGLIO */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Dettaglio prestazioni</span>
              <span className="badge bg-blue">{dati.length}</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Data</th><th>Operatore</th><th>Prestazione</th><th>Incasso</th><th>Materiali</th><th>Margine</th></tr>
                </thead>
                <tbody>
                  {dati.map(p => (
                    <tr key={p.id}>
                      <td className="text-xs-muted">{new Date(p.data).toLocaleDateString("it-IT")}</td>
                      <td className="text-sm" data-label="Operatore">{p.operatore_cognome} {p.operatore_nome}</td>
                      <td className="text-sm" data-label="Prestazione">{p.prestazione_nome || <span className="text-xs-muted">—</span>}</td>
                      <td data-label="Incasso"><strong>€{Number(p.incasso).toFixed(2)}</strong></td>
                      <td className="text-muted" data-label="Materiali">€{Number(p.costo_materiali).toFixed(2)}</td>
                      <td data-label="Margine"><span className="badge bg-green">€{(Number(p.incasso) - Number(p.costo_materiali)).toFixed(2)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─── REGISTRA PRESTAZIONE (riunito / admin) ───────────────────────────────────
function RegistraPage() {
  const oggi = new Date().toISOString().slice(0, 10);

  const [operatori, setOperatori] = useState([]);
  const [listino,   setListino]   = useState([]);
  const [storico,   setStorico]   = useState([]);
  const [saving,    setSaving]    = useState(false);
  const [feedback,  setFeedback]  = useState(null);

  const [form, setForm] = useState({
    operatore_id:    "",
    prestazione_id:  "",
    data:            oggi,
    incasso:         "",
    costo_materiali: "",
    note:            "",
  });

  const carica = () => {
    Promise.all([
      apiFetch("/api/operatori").then(r => r.json()),
      apiFetch("/api/prestazioni/listino").then(r => r.json()),
      apiFetch(`/api/prestazioni?dal=${oggi}&al=${oggi}`).then(r => r.json()),
    ]).then(([ops, lst, stor]) => {
      setOperatori(Array.isArray(ops) ? ops : []);
      setListino(Array.isArray(lst) ? lst : []);
      setStorico(Array.isArray(stor) ? stor : []);
    }).catch(() => {});
  };

  useEffect(() => { carica(); }, []);

  const selezionaPrestazione = (id) => {
    const voce = listino.find(v => v.id === parseInt(id));
    setForm(f => ({
      ...f,
      prestazione_id:  id,
      incasso:         voce ? String(voce.prezzo)                   : f.incasso,
      costo_materiali: voce ? String(voce.costo_materiali_default)  : f.costo_materiali,
    }));
  };

  const salva = async () => {
    if (!form.operatore_id) return;
    setSaving(true);
    setFeedback(null);
    try {
      const r = await apiFetch("/api/prestazioni", {
        method: "POST",
        body: JSON.stringify({
          operatore_id:    parseInt(form.operatore_id),
          prestazione_id:  form.prestazione_id ? parseInt(form.prestazione_id) : null,
          data:            form.data,
          incasso:         parseFloat(form.incasso)         || 0,
          costo_materiali: parseFloat(form.costo_materiali) || 0,
          note:            form.note || null,
        }),
      });
      const data = await r.json();
      if (!r.ok) {
        setFeedback({ ok: false, msg: data.error });
      } else {
        setFeedback({ ok: true, msg: "Prestazione registrata." });
        setForm(f => ({ ...f, prestazione_id: "", incasso: "", costo_materiali: "", note: "" }));
        carica();
        setTimeout(() => setFeedback(null), 3000);
      }
    } catch {
      setFeedback({ ok: false, msg: "Errore di connessione." });
    }
    setSaving(false);
  };

  const elimina = async (id, nome) => {
    if (!window.confirm(`Eliminare "${nome || 'questa prestazione'}"?\nL'azione è irreversibile.`)) return;
    const r = await apiFetch(`/api/prestazioni/${id}`, { method: "DELETE" });
    if (r.ok) carica();
  };

  const totaleOggi = storico.reduce((s, p) => s + Number(p.incasso), 0);
  const margineOggi = storico.reduce((s, p) => s + Number(p.incasso) - Number(p.costo_materiali), 0);

  return (
    <div className="page">
      {/* FORM */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header"><span className="card-title">Nuova prestazione</span></div>
        <div className="card-body">
          <div className="form-row mb3">
            <div className="form-group">
              <label className="form-label">Operatore *</label>
              <select className="form-select" value={form.operatore_id}
                onChange={e => setForm({ ...form, operatore_id: e.target.value })}>
                <option value="">— Seleziona —</option>
                {operatori.map(o => (
                  <option key={o.id} value={o.id}>{o.cognome} {o.nome}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Data</label>
              <input type="date" className="form-input" value={form.data}
                onChange={e => setForm({ ...form, data: e.target.value })} />
            </div>
          </div>

          <div className="form-group mb3">
            <label className="form-label">Prestazione (dal listino)</label>
            <select className="form-select" value={form.prestazione_id}
              onChange={e => selezionaPrestazione(e.target.value)}>
              <option value="">— Seleziona dal listino —</option>
              {listino.map(v => (
                <option key={v.id} value={v.id}>
                  {v.codice ? `[${v.codice}] ` : ""}{v.descrizione} — €{Number(v.prezzo).toFixed(2)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row mb3">
            <div className="form-group">
              <label className="form-label">Incasso (€)</label>
              <input type="number" min="0" step="0.01" className="form-input"
                value={form.incasso}
                onChange={e => setForm({ ...form, incasso: e.target.value })}
                placeholder="0.00" />
            </div>
            <div className="form-group">
              <label className="form-label">Costo materiali (€)</label>
              <input type="number" min="0" step="0.01" className="form-input"
                value={form.costo_materiali}
                onChange={e => setForm({ ...form, costo_materiali: e.target.value })}
                placeholder="0.00" />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 16 }}>
            <label className="form-label">Note</label>
            <input className="form-input" value={form.note}
              onChange={e => setForm({ ...form, note: e.target.value })}
              placeholder="Facoltativo…" />
          </div>

          {feedback && (
            <div className={`alert-banner${feedback.ok ? "" : " red"}`} style={{ marginBottom: 14 }}>
              {feedback.msg}
            </div>
          )}

          <button className="btn btn-primary" onClick={salva}
            disabled={saving || !form.operatore_id}>
            <I n="check" s={13} /> {saving ? "Salvataggio…" : "Registra"}
          </button>
        </div>
      </div>

      {/* RIEPILOGO OGGI */}
      {storico.length > 0 && (
        <>
          <div className="stats-grid" style={{ gridTemplateColumns: "repeat(3,1fr)", marginBottom: 16 }}>
            <div className="stat c-green">
              <div className="stat-label">Prestazioni oggi</div>
              <div className="stat-val">{storico.length}</div>
            </div>
            <div className="stat c-blue">
              <div className="stat-label">Incasso oggi</div>
              <div className="stat-val">€{totaleOggi.toLocaleString("it", { minimumFractionDigits: 2 })}</div>
            </div>
            <div className="stat c-purple">
              <div className="stat-label">Margine oggi</div>
              <div className="stat-val">€{margineOggi.toLocaleString("it", { minimumFractionDigits: 2 })}</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">Registrazioni di oggi</span>
              <span className="badge bg-blue">{storico.length}</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Operatore</th><th>Prestazione</th><th>Incasso</th><th>Mat.</th><th>Margine</th><th>Note</th><th></th></tr>
                </thead>
                <tbody>
                  {storico.map(p => (
                    <tr key={p.id}>
                      <td><strong>{p.operatore_cognome} {p.operatore_nome}</strong></td>
                      <td className="text-sm" data-label="Prestazione">{p.prestazione_nome || <span className="text-xs-muted">—</span>}</td>
                      <td data-label="Incasso"><strong>€{Number(p.incasso).toFixed(2)}</strong></td>
                      <td className="text-sm text-muted" data-label="Mat.">€{Number(p.costo_materiali).toFixed(2)}</td>
                      <td data-label="Margine"><span className="badge bg-green">€{(Number(p.incasso) - Number(p.costo_materiali)).toFixed(2)}</span></td>
                      <td className="text-xs-muted" data-label="Note">{p.note || "—"}</td>
                      <td>
                        <button className="btn btn-ghost btn-icon btn-sm"
                          title="Elimina (correzione)" style={{color:'#DC2626'}}
                          onClick={() => elimina(p.id, p.prestazione_nome)}>
                          <I n="trash" s={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─── GESTIONE OPERATORI (admin) ───────────────────────────────────────────────
function OperatoriAdminPage() {
  const [tab,       setTab]       = useState("operatori");
  const [operatori, setOperatori] = useState([]);
  const [riuniti,   setRiuniti]   = useState([]);
  const [listino,   setListino]   = useState([]);
  const [editOp,    setEditOp]    = useState(null);
  const [editAlboOp, setEditAlboOp] = useState(null);
  const [alboForm, setAlboForm] = useState({ n_iscrizione_albo:'', provincia_albo:'', cf_piva:'' });
  const [showAddOp,      setShowAddOp]      = useState(false);
  const [showAddListino, setShowAddListino] = useState(false);
  const [saving,    setSaving]    = useState(false);

  const [nuovoOpForm, setNuovoOpForm] = useState({ nome:"", cognome:"", ruolo:"medico" });
  const [compensoForm, setCompensoForm] = useState({
    tipo_compenso:"fisso", importo_mezza_giornata:"", percentuale:"", base_calcolo:"lordo",
  });
  const [listinoForm, setListinoForm] = useState({
    codice:"", descrizione:"", prezzo:"", costo_materiali_default:"", categoria:"",
  });

  const loadOperatori = () => apiFetch("/api/operatori?tutti=1").then(r => r.json()).then(setOperatori).catch(() => {});
  const loadRiuniti   = () => apiFetch("/api/riuniti?tutti=1").then(r => r.json()).then(setRiuniti).catch(() => {});
  const loadListino   = () => apiFetch("/api/prestazioni/listino?tutti=1").then(r => r.json()).then(setListino).catch(() => {});
  useEffect(() => { loadOperatori(); loadRiuniti(); loadListino(); }, []);

  const cambiaColoreOp = async (op, colore) => {
    await apiFetch(`/api/operatori/${op.id}/colore`, { method:"PATCH", body:JSON.stringify({ colore }) });
    setOperatori(prev => prev.map(o => o.id === op.id ? {...o, colore} : o));
  };

  const cambiaColoreRiunito = async (r, colore) => {
    await apiFetch(`/api/riuniti/${r.id}/colore`, { method:"PATCH", body:JSON.stringify({ colore }) });
    setRiuniti(prev => prev.map(x => x.id === r.id ? {...x, colore} : x));
  };

  const toggleAttivoRiunito = async (r) => {
    await apiFetch(`/api/riuniti/${r.id}/attivo`, { method:"PATCH" });
    loadRiuniti();
  };

  const salvaNuovoOp = async () => {
    if (!nuovoOpForm.nome || !nuovoOpForm.cognome) return;
    setSaving(true);
    await apiFetch("/api/operatori", { method:"POST", body: JSON.stringify(nuovoOpForm) });
    setSaving(false); setShowAddOp(false);
    setNuovoOpForm({ nome:"", cognome:"", ruolo:"medico" });
    loadOperatori();
  };

  const toggleAttivo = async (op) => {
    await apiFetch(`/api/operatori/${op.id}/attivo`, { method:"PATCH" });
    loadOperatori();
  };

  const apriEditAlbo = (op) => {
    setEditAlboOp(op);
    setAlboForm({
      n_iscrizione_albo: op.n_iscrizione_albo || '',
      provincia_albo:    op.provincia_albo    || '',
      cf_piva:           op.cf_piva           || '',
    });
  };

  const salvaAlbo = async () => {
    setSaving(true);
    await apiFetch(`/api/operatori/${editAlboOp.id}`, { method:'PUT', body:JSON.stringify(alboForm) });
    setSaving(false); setEditAlboOp(null); loadOperatori();
  };

  const apriEditOp = (op) => {
    setEditOp(op);
    setCompensoForm({
      tipo_compenso:          op.tipo_compenso || "fisso",
      importo_mezza_giornata: op.importo_mezza_giornata ?? "",
      percentuale:            op.percentuale ?? "",
      base_calcolo:           op.base_calcolo || "lordo",
    });
  };

  const salvaCompenso = async () => {
    setSaving(true);
    const body = { tipo_compenso: compensoForm.tipo_compenso };
    if (compensoForm.tipo_compenso === "fisso") {
      body.importo_mezza_giornata = parseFloat(compensoForm.importo_mezza_giornata) || 0;
    } else {
      body.percentuale  = parseFloat(compensoForm.percentuale) || 0;
      body.base_calcolo = compensoForm.base_calcolo;
    }
    await apiFetch(`/api/operatori/${editOp.id}/compenso`, { method:"PUT", body: JSON.stringify(body) });
    setSaving(false); setEditOp(null); loadOperatori();
  };

  const salvaListino = async () => {
    if (!listinoForm.descrizione) return;
    setSaving(true);
    await apiFetch("/api/prestazioni/listino", {
      method: "POST",
      body: JSON.stringify({
        ...listinoForm,
        prezzo:                  parseFloat(listinoForm.prezzo) || 0,
        costo_materiali_default: parseFloat(listinoForm.costo_materiali_default) || 0,
      }),
    });
    setSaving(false); setShowAddListino(false);
    setListinoForm({ codice:"", descrizione:"", prezzo:"", costo_materiali_default:"", categoria:"" });
    loadListino();
  };

  const roleBadge = { medico:"b-concluso", assistente:"b-da-eseguire", igienista:"b-in-corso" };
  const initials  = (o) => `${o.nome?.[0]||''}${o.cognome?.[0]||''}`.toUpperCase();

  return (
    <div className="page">
      <div className="tabs">
        {[["operatori","Operatori & Compensi"],["riuniti","Riuniti"],["listino","Listino Prestazioni"]].map(([id,l]) => (
          <div key={id} className={`tab${tab===id?" active":""}`} onClick={() => setTab(id)}>{l}</div>
        ))}
      </div>

      {/* ── TAB OPERATORI ── */}
      {tab === "operatori" && (
        <div>
          {/* TESSERE operatori */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))", gap:16, marginBottom:24 }}>
            {operatori.map(op => {
              const c = op.colore || '#2B7A85';
              return (
                <div key={op.id} style={{ background:"var(--white)", border:`2px solid ${c}25`, borderRadius:"var(--r-lg)", padding:"24px 18px 20px", textAlign:"center", boxShadow:"var(--sh-sm)", position:"relative" }}>
                  {/* COLOR PICKER */}
                  <label title="Cambia colore" style={{ position:"absolute", top:12, right:12, cursor:"pointer" }}>
                    <div style={{ width:20, height:20, borderRadius:"50%", background:c, border:"2px solid var(--white)", boxShadow:"0 0 0 1px var(--line)", cursor:"pointer" }}/>
                    <input type="color" value={c} style={{ position:"absolute", opacity:0, width:0, height:0, pointerEvents:"none" }}
                      onChange={e => cambiaColoreOp(op, e.target.value)} />
                  </label>
                  <div style={{ width:56, height:56, borderRadius:"50%", background:c, color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, fontWeight:800, margin:"0 auto 12px", boxShadow:`0 6px 18px ${c}44` }}>{initials(op)}</div>
                  <div style={{ fontWeight:700, fontSize:14, color:"var(--ink)", marginBottom:4 }}>{op.nome} {op.cognome}</div>
                  <span className={`badge ${roleBadge[op.ruolo]||"bg-gray"}`} style={{ marginBottom:10 }}>{op.ruolo}</span>
                  <div style={{ display:"flex", gap:6, justifyContent:"center", marginTop:10 }}>
                    <button className="btn btn-sm btn-ghost" style={{ fontSize:11, padding:"4px 10px" }} onClick={() => apriEditOp(op)}><I n="edit" s={11}/> Compenso</button>
                    <button className={`badge ${op.attivo?"bg-green":"bg-red"}`} style={{ cursor:"pointer", border:"none", fontFamily:"inherit", fontSize:11 }} onClick={() => toggleAttivo(op)}>{op.attivo?"Attivo":"Disattivo"}</button>
                  </div>
                </div>
              );
            })}
            {/* AGGIUNGI */}
            <div style={{ background:"var(--mist)", border:"2px dashed var(--line)", borderRadius:"var(--r-lg)", padding:"24px 18px 20px", textAlign:"center", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:8, color:"var(--slate)" }}
              onClick={() => setShowAddOp(true)}>
              <I n="plus" s={28}/>
              <div style={{ fontWeight:600, fontSize:13 }}>Nuovo operatore</div>
            </div>
          </div>

          {/* TABELLA compensi */}
          <div className="card">
            <div className="card-header"><span className="card-title">Schede compenso</span></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Operatore</th><th>Ruolo</th><th>Tipo compenso</th><th>Dettaglio</th><th>Stato</th><th></th></tr></thead>
                <tbody>
                  {operatori.map(op => (
                    <tr key={op.id}>
                      <td>
                        <div className="flex fac gap2">
                          <div style={{ width:28, height:28, borderRadius:"50%", background:op.colore||'#2B7A85', color:"#fff", display:"grid", placeItems:"center", fontSize:11, fontWeight:800, flexShrink:0 }}>{initials(op)}</div>
                          <strong>{op.cognome} {op.nome}</strong>
                        </div>
                      </td>
                      <td data-label="Ruolo"><span className={`badge ${roleBadge[op.ruolo] || "bg-gray"}`}>{op.ruolo}</span></td>
                      <td data-label="Tipo compenso">
                        {op.tipo_compenso === "fisso"       && "Fisso"}
                        {op.tipo_compenso === "percentuale" && "Percentuale"}
                        {!op.tipo_compenso                  && <span className="text-xs-muted">—</span>}
                      </td>
                      <td className="text-sm" data-label="Dettaglio">
                        {op.tipo_compenso === "fisso"       && `€${op.importo_mezza_giornata}/mezza giornata`}
                        {op.tipo_compenso === "percentuale" && `${op.percentuale}% su incasso ${op.base_calcolo}`}
                        {!op.tipo_compenso                  && <span className="text-xs-muted">Non configurato</span>}
                      </td>
                      <td data-label="Stato">
                        <button className={`badge ${op.attivo ? "bg-green" : "bg-red"}`} style={{ cursor:"pointer", border:"none", fontFamily:"inherit" }} onClick={() => toggleAttivo(op)}>
                          {op.attivo ? "● Attivo" : "● Inattivo"}
                        </button>
                      </td>
                      <td>
                        <div className="flex gap2">
                          <button className="btn btn-sm btn-secondary" onClick={() => apriEditOp(op)}><I n="edit" s={12}/> Compenso</button>
                          {op.ruolo === 'medico' && (
                            <button className="btn btn-sm btn-secondary" onClick={() => apriEditAlbo(op)}><I n="file" s={12}/> Albo</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {operatori.length === 0 && <tr><td colSpan={6} className="empty">Nessun operatore</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB RIUNITI ── */}
      {tab === "riuniti" && (
        <div>
          <p className="text-sm text-muted" style={{ marginBottom:20 }}>
            Clicca il pallino colorato su ogni tessera per scegliere il colore. Clicca "Attivo/Disattivo" per abilitare o escludere un riunito dalla timbratura.
          </p>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:16 }}>
            {riuniti.map((r, i) => {
              const c = r.colore || '#2B7A85';
              return (
                <div key={r.id} style={{ background:"var(--white)", border:`2px solid ${c}25`, borderRadius:"var(--r-lg)", padding:"32px 20px 24px", textAlign:"center", boxShadow:"var(--sh-sm)", position:"relative", opacity:r.attivo?1:0.55 }}>
                  {/* COLOR PICKER */}
                  <label title="Cambia colore" style={{ position:"absolute", top:12, right:12, cursor:"pointer" }}>
                    <div style={{ width:22, height:22, borderRadius:"50%", background:c, border:"2px solid var(--white)", boxShadow:"0 0 0 1px var(--line)", cursor:"pointer" }}/>
                    <input type="color" value={c} style={{ position:"absolute", opacity:0, width:0, height:0, pointerEvents:"none" }}
                      onChange={e => cambiaColoreRiunito(r, e.target.value)} />
                  </label>
                  <div style={{ width:64, height:64, borderRadius:"var(--r-lg)", background:c, color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:26, fontWeight:800, margin:"0 auto 16px", boxShadow:`0 8px 24px ${c}44` }}>{i + 1}</div>
                  <div style={{ fontWeight:700, fontSize:16, color:"var(--ink)", marginBottom:12 }}>{r.nome}</div>
                  <button className={`badge ${r.attivo?"bg-green":"bg-red"}`} style={{ cursor:"pointer", border:"none", fontFamily:"inherit" }} onClick={() => toggleAttivoRiunito(r)}>
                    {r.attivo ? "● Attivo" : "● Disattivo"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "listino" && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Listino prestazioni</span>
            <button className="btn btn-primary btn-sm" onClick={() => setShowAddListino(true)}><I n="plus" s={12}/> Aggiungi voce</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Codice</th><th>Descrizione</th><th>Categoria</th><th>Prezzo</th><th>Costo mat.</th></tr></thead>
              <tbody>
                {listino.map(v => (
                  <tr key={v.id}>
                    <td className="text-xs-muted">{v.codice || "—"}</td>
                    <td data-label="Descrizione"><strong>{v.descrizione}</strong></td>
                    <td className="text-sm" data-label="Categoria">{v.categoria || <span className="text-xs-muted">—</span>}</td>
                    <td data-label="Prezzo">€{Number(v.prezzo).toLocaleString("it")}</td>
                    <td data-label="Costo mat.">€{Number(v.costo_materiali_default).toLocaleString("it")}</td>
                  </tr>
                ))}
                {listino.length === 0 && <tr><td colSpan={5} className="empty">Listino vuoto — aggiungi la prima voce</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL — Nuovo operatore */}
      {showAddOp && (
        <div className="overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Nuovo operatore</div>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAddOp(false)}><I n="x"/></button>
            </div>
            <div className="modal-body">
              <div className="form-row mb3">
                <div className="form-group">
                  <label className="form-label">Nome *</label>
                  <input className="form-input" value={nuovoOpForm.nome}
                    onChange={e => setNuovoOpForm({...nuovoOpForm, nome: e.target.value})}
                    placeholder="es. Luca" autoFocus />
                </div>
                <div className="form-group">
                  <label className="form-label">Cognome *</label>
                  <input className="form-input" value={nuovoOpForm.cognome}
                    onChange={e => setNuovoOpForm({...nuovoOpForm, cognome: e.target.value})}
                    placeholder="es. Rossi" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Ruolo *</label>
                <select className="form-select" value={nuovoOpForm.ruolo}
                  onChange={e => setNuovoOpForm({...nuovoOpForm, ruolo: e.target.value})}>
                  <option value="medico">Medico</option>
                  <option value="assistente">Assistente</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddOp(false)}>Annulla</button>
              <button className="btn btn-primary" onClick={salvaNuovoOp}
                disabled={saving || !nuovoOpForm.nome || !nuovoOpForm.cognome}>
                <I n="check" s={13}/> {saving ? "Salvataggio…" : "Crea operatore"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL — Compenso */}
      {editOp && (
        <div className="overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Compenso — {editOp.cognome} {editOp.nome}</div>
              <button className="btn btn-ghost btn-icon" onClick={() => setEditOp(null)}><I n="x"/></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Tipo compenso</label>
                <select className="form-select" value={compensoForm.tipo_compenso}
                  onChange={e => setCompensoForm({...compensoForm, tipo_compenso: e.target.value})}>
                  <option value="fisso">Fisso (importo per mezza giornata)</option>
                  <option value="percentuale">Percentuale sull'incasso</option>
                </select>
              </div>
              {compensoForm.tipo_compenso === "fisso" && (
                <div className="form-group">
                  <label className="form-label">€ per mezza giornata</label>
                  <input type="number" min="0" className="form-input"
                    value={compensoForm.importo_mezza_giornata}
                    onChange={e => setCompensoForm({...compensoForm, importo_mezza_giornata: e.target.value})}
                    placeholder="es. 150" />
                </div>
              )}
              {compensoForm.tipo_compenso === "percentuale" && (
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Percentuale (%)</label>
                    <input type="number" min="0" max="100" className="form-input"
                      value={compensoForm.percentuale}
                      onChange={e => setCompensoForm({...compensoForm, percentuale: e.target.value})}
                      placeholder="es. 30" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Base calcolo</label>
                    <select className="form-select" value={compensoForm.base_calcolo}
                      onChange={e => setCompensoForm({...compensoForm, base_calcolo: e.target.value})}>
                      <option value="lordo">Lordo (su incasso)</option>
                      <option value="netto">Netto (incasso − materiali)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditOp(null)}>Annulla</button>
              <button className="btn btn-primary" onClick={salvaCompenso} disabled={saving}>
                <I n="check" s={13}/> {saving ? "Salvataggio…" : "Salva"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL — Dati albo (medici) */}
      {editAlboOp && (
        <div className="overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Dati albo — Dott. {editAlboOp.cognome} {editAlboOp.nome}</div>
              <button className="btn btn-ghost btn-icon" onClick={() => setEditAlboOp(null)}><I n="x"/></button>
            </div>
            <div className="modal-body">
              <div style={{fontSize:12,color:'var(--text3)',marginBottom:14}}>
                Questi dati compaiono sul modulo prescrizioni dispositivi medici (D.Lgs. 46/97).
              </div>
              <div className="form-row mb3">
                <div className="form-group">
                  <label className="form-label">N° iscrizione albo</label>
                  <input className="form-input" value={alboForm.n_iscrizione_albo}
                    onChange={e=>setAlboForm(f=>({...f,n_iscrizione_albo:e.target.value}))}
                    placeholder="es. 12345"/>
                </div>
                <div className="form-group">
                  <label className="form-label">Provincia albo</label>
                  <input className="form-input" value={alboForm.provincia_albo}
                    onChange={e=>setAlboForm(f=>({...f,provincia_albo:e.target.value}))}
                    placeholder="es. SS"/>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">C.F. / P.IVA medico</label>
                <input className="form-input" value={alboForm.cf_piva}
                  onChange={e=>setAlboForm(f=>({...f,cf_piva:e.target.value}))}
                  placeholder="Codice fiscale o partita IVA"/>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditAlboOp(null)}>Annulla</button>
              <button className="btn btn-primary" onClick={salvaAlbo} disabled={saving}>
                <I n="check" s={13}/> {saving ? "Salvataggio…" : "Salva"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL — Nuova voce listino */}
      {showAddListino && (
        <div className="overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Nuova voce listino</div>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAddListino(false)}><I n="x"/></button>
            </div>
            <div className="modal-body">
              <div className="form-row mb3">
                <div className="form-group">
                  <label className="form-label">Codice</label>
                  <input className="form-input" value={listinoForm.codice}
                    onChange={e => setListinoForm({...listinoForm, codice: e.target.value})}
                    placeholder="es. D0150" />
                </div>
                <div className="form-group">
                  <label className="form-label">Categoria</label>
                  <input className="form-input" value={listinoForm.categoria}
                    onChange={e => setListinoForm({...listinoForm, categoria: e.target.value})}
                    placeholder="es. Igiene, Chirurgia…" />
                </div>
              </div>
              <div className="form-group mb3">
                <label className="form-label">Descrizione *</label>
                <input className="form-input" value={listinoForm.descrizione}
                  onChange={e => setListinoForm({...listinoForm, descrizione: e.target.value})}
                  placeholder="es. Visita di controllo" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Prezzo (€)</label>
                  <input type="number" min="0" className="form-input" value={listinoForm.prezzo}
                    onChange={e => setListinoForm({...listinoForm, prezzo: e.target.value})}
                    placeholder="0.00" />
                </div>
                <div className="form-group">
                  <label className="form-label">Costo materiali (€)</label>
                  <input type="number" min="0" className="form-input" value={listinoForm.costo_materiali_default}
                    onChange={e => setListinoForm({...listinoForm, costo_materiali_default: e.target.value})}
                    placeholder="0.00" />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddListino(false)}>Annulla</button>
              <button className="btn btn-primary" onClick={salvaListino} disabled={saving || !listinoForm.descrizione}>
                <I n="check" s={13}/> {saving ? "Salvataggio…" : "Aggiungi"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── IMPOSTAZIONI PAGE ────────────────────────────────────────────────────────
function ImpostazioniPage() {
  const [form, setForm] = useState({ nome_studio:'', indirizzo:'', telefono:'', piva:'', direttore_sanitario:'' });
  const [logoPreview,   setLogoPreview]   = useState('');
  const [timbroPreview, setTimbroPreview] = useState('');
  const [firmaPreview,  setFirmaPreview]  = useState('');
  const [saving, setSaving] = useState(false);
  const [savingLogo,   setSavingLogo]   = useState(false);
  const [savingTimbro, setSavingTimbro] = useState(false);
  const [savingFirma,  setSavingFirma]  = useState(false);
  const [msg, setMsg] = useState('');
  const fileRef    = useRef(null);
  const timbroRef  = useRef(null);
  const firmaRef   = useRef(null);

  useEffect(() => {
    apiFetch('/api/settings').then(r=>r.json()).then(d => {
      if (!d || d.error) return;
      setForm({ nome_studio:d.nome_studio||'', indirizzo:d.indirizzo||'', telefono:d.telefono||'', piva:d.piva||'', direttore_sanitario:d.direttore_sanitario||'' });
      setLogoPreview(d.logo_base64||'');
      setTimbroPreview(d.timbro_base64||'');
      setFirmaPreview(d.firma_base64||'');
    });
  }, []);

  const salvaInfo = async () => {
    setSaving(true); setMsg('');
    const r = await apiFetch('/api/settings', { method:'PUT', body:JSON.stringify(form) });
    setSaving(false);
    setMsg(r.ok ? 'Salvato!' : 'Errore nel salvataggio');
    if (r.ok) setTimeout(() => setMsg(''), 3000);
  };

  const caricaLogo = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 500000) { setMsg('Logo troppo grande: max 500 KB'); return; }
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const b64 = ev.target.result;
      setLogoPreview(b64);
      setSavingLogo(true); setMsg('');
      const r = await apiFetch('/api/settings/logo', { method:'PUT', body:JSON.stringify({ logo_base64: b64 }) });
      setSavingLogo(false);
      setMsg(r.ok ? 'Logo caricato!' : 'Errore caricamento logo');
      if (r.ok) setTimeout(() => setMsg(''), 3000);
    };
    reader.readAsDataURL(file);
  };

  const rimuoviLogo = async () => {
    setSavingLogo(true);
    await apiFetch('/api/settings/logo', { method:'PUT', body:JSON.stringify({ logo_base64: '' }) });
    setSavingLogo(false);
    setLogoPreview('');
    setMsg('Logo rimosso');
    setTimeout(() => setMsg(''), 3000);
  };

  const caricaImgGen = (e, chiave, setSaving, setPreview, apiKey) => {
    const file = e.target.files[0]; if (!file) return;
    if (file.size > 800000) { setMsg('Immagine troppo grande: max 800 KB'); return; }
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const b64 = ev.target.result;
      setPreview(b64); setSaving(true); setMsg('');
      const body = {}; body[apiKey] = b64;
      const r = await apiFetch(`/api/settings/${chiave}`, { method:'PUT', body:JSON.stringify(body) });
      setSaving(false);
      setMsg(r.ok ? 'Immagine salvata!' : 'Errore salvataggio');
      if (r.ok) setTimeout(() => setMsg(''), 3000);
    };
    reader.readAsDataURL(file);
  };

  const rimuoviImg = async (chiave, apiKey, setSaving, setPreview) => {
    setSaving(true);
    const body = {}; body[apiKey] = '';
    await apiFetch(`/api/settings/${chiave}`, { method:'PUT', body:JSON.stringify(body) });
    setSaving(false); setPreview('');
    setMsg('Immagine rimossa'); setTimeout(() => setMsg(''), 3000);
  };

  return (
    <div className="page">
      {msg && <div className={`alert ${msg.startsWith('Errore')?'alert-error':'alert-success'}`} style={{marginBottom:16}}>{msg}</div>}

      <div className="g2">
        {/* DATI STUDIO */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Dati dello studio</span>
            <button className="btn btn-primary btn-sm" onClick={salvaInfo} disabled={saving}>
              <I n="check" s={12}/> {saving ? 'Salvo…' : 'Salva'}
            </button>
          </div>
          <div className="card-body">
            <div className="form-group">
              <label className="form-label">Nome studio</label>
              <input className="form-input" value={form.nome_studio} onChange={e=>setForm(f=>({...f,nome_studio:e.target.value}))} placeholder="es. Studio Dentistico Sardent"/>
            </div>
            <div className="form-group">
              <label className="form-label">Indirizzo</label>
              <input className="form-input" value={form.indirizzo} onChange={e=>setForm(f=>({...f,indirizzo:e.target.value}))} placeholder="es. Via Roma 1, Cagliari (CA)"/>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Telefono</label>
                <input className="form-input" value={form.telefono} onChange={e=>setForm(f=>({...f,telefono:e.target.value}))} placeholder="es. 070 123456"/>
              </div>
              <div className="form-group">
                <label className="form-label">Partita IVA</label>
                <input className="form-input" value={form.piva} onChange={e=>setForm(f=>({...f,piva:e.target.value}))} placeholder="es. IT01234567890"/>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Direttore Sanitario / Titolare</label>
              <input className="form-input" value={form.direttore_sanitario} onChange={e=>setForm(f=>({...f,direttore_sanitario:e.target.value}))} placeholder="es. Dr. Mario Sardent — Albo Odontoiatri CA n. 1234"/>
            </div>
            <div style={{marginTop:8,padding:'12px 14px',background:'var(--surface2)',borderRadius:8,fontSize:12,color:'var(--text3)'}}>
              Questi dati appaiono in intestazione su tutti i documenti stampati: preventivi, prescrizioni e consensi.
            </div>
          </div>
        </div>

        {/* LOGO */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Logo studio</span>
          </div>
          <div className="card-body">
            {logoPreview ? (
              <div style={{marginBottom:16,textAlign:'center'}}>
                <img src={logoPreview} alt="Logo" style={{maxHeight:100,maxWidth:'100%',objectFit:'contain',borderRadius:8,border:'1px solid var(--border)',padding:8}}/>
              </div>
            ) : (
              <div style={{marginBottom:16,padding:'32px 0',textAlign:'center',background:'var(--surface2)',borderRadius:8,color:'var(--text3)',fontSize:13}}>
                Nessun logo caricato
              </div>
            )}
            <input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" ref={fileRef} style={{display:'none'}} onChange={caricaLogo}/>
            <div className="flex gap2">
              <button className="btn btn-primary btn-sm" onClick={()=>fileRef.current?.click()} disabled={savingLogo}>
                <I n="plus" s={12}/> {savingLogo ? 'Carico…' : logoPreview ? 'Cambia logo' : 'Carica logo'}
              </button>
              {logoPreview && (
                <button className="btn btn-secondary btn-sm" onClick={rimuoviLogo} disabled={savingLogo}>
                  <I n="trash" s={12}/> Rimuovi
                </button>
              )}
            </div>
            <div style={{marginTop:10,fontSize:11,color:'var(--text3)'}}>
              Formato: PNG, JPG, SVG o WEBP — max 500 KB. Verrà scalato automaticamente nell'intestazione dei documenti.
            </div>
          </div>
        </div>
      </div>

      {/* TIMBRO E FIRMA */}
      <div className="g2" style={{marginTop:20}}>
        {/* TIMBRO */}
        <div className="card">
          <div className="card-header"><span className="card-title">Timbro studio</span></div>
          <div className="card-body">
            <div style={{fontSize:12,color:'var(--text3)',marginBottom:12}}>
              Appare in basso a sinistra sulle prescrizioni stampate. Carica una foto del timbro fisico o un'immagine vettoriale.
            </div>
            {timbroPreview ? (
              <div style={{marginBottom:12,textAlign:'center',background:'var(--surface2)',borderRadius:8,padding:'16px 8px'}}>
                <img src={timbroPreview} alt="Timbro" style={{maxHeight:100,maxWidth:'100%',objectFit:'contain'}}/>
              </div>
            ) : (
              <div style={{marginBottom:12,padding:'32px 0',textAlign:'center',background:'var(--surface2)',borderRadius:8,color:'var(--text3)',fontSize:13}}>
                Nessun timbro caricato
              </div>
            )}
            <input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" ref={timbroRef} style={{display:'none'}}
              onChange={e=>caricaImgGen(e,'timbro',setSavingTimbro,setTimbroPreview,'timbro_base64')}/>
            <div className="flex gap2">
              <button className="btn btn-primary btn-sm" onClick={()=>timbroRef.current?.click()} disabled={savingTimbro}>
                <I n="plus" s={12}/> {savingTimbro ? 'Carico…' : timbroPreview ? 'Cambia timbro' : 'Carica timbro'}
              </button>
              {timbroPreview && (
                <button className="btn btn-secondary btn-sm" onClick={()=>rimuoviImg('timbro','timbro_base64',setSavingTimbro,setTimbroPreview)} disabled={savingTimbro}>
                  <I n="trash" s={12}/> Rimuovi
                </button>
              )}
            </div>
            <div style={{marginTop:8,fontSize:11,color:'var(--text3)'}}>PNG/JPG con sfondo bianco o trasparente — max 800 KB.</div>
          </div>
        </div>

        {/* FIRMA */}
        <div className="card">
          <div className="card-header"><span className="card-title">Firma medico</span></div>
          <div className="card-body">
            <div style={{fontSize:12,color:'var(--text3)',marginBottom:12}}>
              Appare sopra il nome del medico sulle prescrizioni stampate. Carica una foto della firma su sfondo bianco o trasparente.
            </div>
            {firmaPreview ? (
              <div style={{marginBottom:12,textAlign:'center',background:'var(--surface2)',borderRadius:8,padding:'16px 8px'}}>
                <img src={firmaPreview} alt="Firma" style={{maxHeight:80,maxWidth:'100%',objectFit:'contain'}}/>
              </div>
            ) : (
              <div style={{marginBottom:12,padding:'32px 0',textAlign:'center',background:'var(--surface2)',borderRadius:8,color:'var(--text3)',fontSize:13}}>
                Nessuna firma caricata
              </div>
            )}
            <input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" ref={firmaRef} style={{display:'none'}}
              onChange={e=>caricaImgGen(e,'firma',setSavingFirma,setFirmaPreview,'firma_base64')}/>
            <div className="flex gap2">
              <button className="btn btn-primary btn-sm" onClick={()=>firmaRef.current?.click()} disabled={savingFirma}>
                <I n="plus" s={12}/> {savingFirma ? 'Carico…' : firmaPreview ? 'Cambia firma' : 'Carica firma'}
              </button>
              {firmaPreview && (
                <button className="btn btn-secondary btn-sm" onClick={()=>rimuoviImg('firma','firma_base64',setSavingFirma,setFirmaPreview)} disabled={savingFirma}>
                  <I n="trash" s={12}/> Rimuovi
                </button>
              )}
            </div>
            <div style={{marginTop:8,fontSize:11,color:'var(--text3)'}}>PNG con sfondo trasparente per il miglior risultato — max 800 KB.</div>
          </div>
        </div>

        {/* DATI LABORATORIO ODONTOTECNICO */}
        <LabSettingsCard />
      </div>
    </div>
  );
}

function LabSettingsCard() {
  const CAMPI_LAB = [
    { k:'lab_ragione_sociale', l:'Ragione sociale' },
    { k:'lab_indirizzo',       l:'Indirizzo' },
    { k:'lab_comune',          l:'Comune' },
    { k:'lab_cap',             l:'CAP' },
    { k:'lab_provincia',       l:'Provincia' },
    { k:'lab_telefono',        l:'Telefono' },
    { k:'lab_cf_piva',         l:'C.F. / P.IVA' },
    { k:'lab_reg_min_salute',  l:'N° registro Min. Salute' },
    { k:'lab_ri',              l:'R.I.' },
    { k:'lab_rea',             l:'REA' },
  ];
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiFetch('/api/settings').then(r=>r.json()).then(d=>{
      if (d && typeof d === 'object') {
        const f = {};
        CAMPI_LAB.forEach(c => { f[c.k] = d[c.k] || ''; });
        setForm(f);
      }
    });
  }, []);

  const salva = async () => {
    setSaving(true);
    await Promise.all(CAMPI_LAB.map(c =>
      apiFetch('/api/settings', { method:'POST', body:JSON.stringify({ chiave:c.k, valore:form[c.k]||'' }) })
    ));
    setSaving(false); setSaved(true);
    setTimeout(()=>setSaved(false), 2000);
  };

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Laboratorio odontotecnico</span>
        <span style={{fontSize:11,color:'var(--text3)'}}>Intestazione modulo prescrizioni D.Lgs. 46/97</span>
      </div>
      <div className="card-body">
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px 16px'}}>
          {CAMPI_LAB.map(c=>(
            <div className="form-group" key={c.k} style={{marginBottom:0}}>
              <label className="form-label">{c.l}</label>
              <input className="form-input" value={form[c.k]||''} onChange={e=>setForm(f=>({...f,[c.k]:e.target.value}))}/>
            </div>
          ))}
        </div>
        <div style={{marginTop:14,display:'flex',gap:8,alignItems:'center'}}>
          <button className="btn btn-primary btn-sm" onClick={salva} disabled={saving}>
            <I n="check" s={12}/> {saving?'Salvo…':'Salva dati laboratorio'}
          </button>
          {saved && <span style={{fontSize:12,color:'var(--success)'}}>Salvato ✓</span>}
        </div>
      </div>
    </div>
  );
}

// ─── PRESCRIZIONI LAB — STAMPA ───────────────────────────────────────────────
function stampaPrescrizione(p, lab) {
  const fmt = (d) => d ? new Date(d.slice ? d.slice(0,10)+'T12:00:00' : d).toLocaleDateString('it-IT') : '—';
  const fmtDt = (d) => d ? new Date(d).toLocaleString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
  const bool = (v) => v ? '☑ Sì' : '☐ No';
  const row = (label, val) => val ? `<tr><td class="lbl">${label}</td><td>${val}</td></tr>` : '';

  const html = `<!DOCTYPE html><html lang="it"><head><meta charset="UTF-8">
<title>Prescrizione ${p.numero_progressivo}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 11.5px; color: #111; padding: 18mm 18mm 14mm; }
  .lab-header { border-bottom: 2.5px solid #000; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-start; }
  .lab-name { font-size: 15px; font-weight: 800; margin-bottom: 3px; }
  .lab-sub { font-size: 10.5px; color: #444; line-height: 1.7; }
  .doc-id { text-align: right; }
  .doc-id .num { font-size: 18px; font-weight: 800; letter-spacing: 1px; }
  .doc-id .data { font-size: 11px; color: #555; margin-top: 3px; }
  .title-bar { background: #1a1a2e; color: white; text-align: center; padding: 6px 0; font-weight: 700; font-size: 12px; letter-spacing: 0.5px; margin-bottom: 14px; }
  .subtitle { text-align: center; font-size: 10px; color: #555; margin-top: -10px; margin-bottom: 14px; }
  .two-col { display: flex; gap: 0; border: 1px solid #bbb; margin-bottom: 14px; }
  .col { flex: 1; padding: 10px 12px; border-right: 1px solid #bbb; }
  .col:last-child { border-right: none; }
  .col-title { font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #555; margin-bottom: 7px; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
  .col p { font-size: 12px; font-weight: 700; margin-bottom: 2px; }
  .col small { font-size: 10.5px; color: #444; line-height: 1.8; display: block; }
  section { border: 1px solid #bbb; margin-bottom: 10px; }
  section + section { margin-top: -1px; }
  .sec-title { font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; background: #f5f5f5; padding: 4px 10px; border-bottom: 1px solid #bbb; color: #444; }
  table.fields { width: 100%; border-collapse: collapse; }
  table.fields td { padding: 4px 10px; vertical-align: top; font-size: 11.5px; border-bottom: 1px solid #eee; }
  table.fields td.lbl { width: 38%; color: #666; font-size: 10.5px; }
  table.fields tr:last-child td { border-bottom: none; }
  .flag-row { padding: 6px 10px; display: flex; gap: 24px; font-size: 11px; }
  .notes-box { padding: 8px 10px; min-height: 40px; font-size: 11.5px; white-space: pre-wrap; }
  .firma-area { display: flex; justify-content: flex-end; margin-top: 24px; padding-top: 10px; }
  .firma-box { width: 220px; text-align: center; }
  .firma-box .firma-img { height: 50px; margin-bottom: 6px; }
  .firma-box .firma-line { border-top: 1px solid #000; padding-top: 5px; font-size: 11px; }
  @media print { body { padding: 10mm; } }
</style></head><body>

<div class="lab-header">
  <div>
    <div class="lab-name">${lab.lab_ragione_sociale||'Laboratorio Odontotecnico'}</div>
    <div class="lab-sub">
      ${[lab.lab_indirizzo, [lab.lab_cap, lab.lab_comune].filter(Boolean).join(' '), lab.lab_provincia ? '('+lab.lab_provincia+')' : ''].filter(Boolean).join(' — ')}<br>
      ${lab.lab_telefono ? 'Tel: '+lab.lab_telefono+'  ' : ''}${lab.lab_cf_piva ? 'P.IVA/CF: '+lab.lab_cf_piva : ''}<br>
      ${lab.lab_reg_min_salute ? 'Reg. Min. Salute: '+lab.lab_reg_min_salute+'  ' : ''}${lab.lab_ri ? 'R.I.: '+lab.lab_ri+'  ' : ''}${lab.lab_rea ? 'REA: '+lab.lab_rea : ''}
    </div>
  </div>
  <div class="doc-id">
    <div class="num">N° ${p.numero_progressivo}</div>
    <div class="data">Data: ${fmt(p.data)}</div>
  </div>
</div>

<div class="title-bar">PRESCRIZIONE PER DISPOSITIVI MEDICI SU MISURA</div>
<div class="subtitle">D.Lgs. 46/97 — Allegato IX</div>

<div class="two-col">
  <div class="col">
    <div class="col-title">Medico prescrivente</div>
    <p>Dott. ${p.medico_cognome||''} ${p.medico_nome||''}</p>
    <small>Albo n° ${p.n_iscrizione_albo||'—'}${p.provincia_albo ? ' (Prov. '+p.provincia_albo+')' : ''}</small>
    <small>${p.medico_cf_piva ? 'CF/P.IVA: '+p.medico_cf_piva : ''}</small>
  </div>
  <div class="col">
    <div class="col-title">Paziente</div>
    <p>${p.paziente_cognome||''} ${p.paziente_nome||''}</p>
    <small>${p.paziente_cf ? 'CF: '+p.paziente_cf : ''}</small>
    <small>${p.paziente_data_nascita ? 'Nato/a il: '+fmt(p.paziente_data_nascita) : ''}</small>
    <small style="margin-top:4px">${bool(p.bruxista)} Bruxista</small>
  </div>
</div>

<section>
  <div class="sec-title">Tipo di lavoro</div>
  <table class="fields">
    ${row('Tipo', p.tipo_lavoro === 'Altro' ? (p.tipo_lavoro_altro||p.tipo_lavoro) : p.tipo_lavoro)}
    ${row('Elementi dentali', p.elementi_dentali)}
    ${row('Tipo lega / materiale', p.tipo_lega === 'Altro' ? (p.tipo_lega_altro||p.tipo_lega) : p.tipo_lega)}
    ${row('Colore', p.colore)}
    ${row('Campionario', p.campionario)}
    ${row('Caratterizzazioni', p.caratterizzazioni)}
    ${row('Morfologia viso', p.morfologia_viso)}
  </table>
</section>

<section>
  <div class="sec-title">Impronte</div>
  <table class="fields">
    ${row('Rilevate in', p.impronte_rilevate_in === 'Altro' ? (p.impronte_rilevate_in_altro||p.impronte_rilevate_in) : p.impronte_rilevate_in)}
    ${row('Data e ora rilevazione', fmtDt(p.data_ora_rilevazione))}
    ${row('Disinfettate con', p.impronte_disinfettate_con)}
    ${row('Registrazione occlusale', p.registrazione_occlusale === 'Altro' ? (p.registrazione_occlusale_altro||p.registrazione_occlusale) : p.registrazione_occlusale)}
  </table>
</section>

${(p.documenti_allegati||[]).length > 0 ? `<section>
  <div class="sec-title">Documenti allegati</div>
  <div class="notes-box">${[...(p.documenti_allegati||[])].join(' · ')+(p.documenti_altro?' · '+p.documenti_altro:'')}</div>
</section>` : ''}

${(p.descrizione||p.altri_dispositivi_presenti||p.precauzioni_fabbricazione) ? `<section>
  <div class="sec-title">Note cliniche</div>
  <table class="fields">
    ${row('Descrizione lavoro', p.descrizione)}
    ${row('Altri dispositivi presenti', p.altri_dispositivi_presenti)}
    ${row('Precauzioni di fabbricazione', p.precauzioni_fabbricazione)}
  </table>
</section>` : ''}

<section>
  <div class="sec-title">Opzioni e consegna</div>
  <div class="flag-row">
    ${bool(p.richiede_progetto_tecnico)} Richiede progetto tecnico &nbsp;&nbsp;
    ${bool(p.richiede_preventivo)} Richiede preventivo
  </div>
  <table class="fields">
    ${row('Data consegna prevista', fmt(p.data_consegna_prevista))}
    ${p.data_consegna_effettiva ? row('Data consegna effettiva', fmt(p.data_consegna_effettiva)) : ''}
  </table>
</section>

<div class="firma-area">
  <div class="firma-box">
    <div style="height:50px"></div>
    <div class="firma-line">Firma del medico prescrivente<br><small>Dott. ${p.medico_cognome||''} ${p.medico_nome||''}</small></div>
  </div>
</div>

<script>window.addEventListener('load',()=>{window.print();});</script>
</body></html>`;

  const w = window.open('', '_blank', 'width=820,height=1100');
  if (!w) { alert('Abilita i popup per stampare'); return; }
  w.document.write(html);
  w.document.close();
}

// helper: carica presc completa + settings e stampa
async function stampaPrescrId(id) {
  const [rp, rs] = await Promise.all([
    apiFetch(`/api/prescrizioni-odonto/${id}`).then(r=>r.json()),
    apiFetch('/api/settings').then(r=>r.json()),
  ]);
  stampaPrescrizione(rp, rs||{});
}

// ─── PRESCRIZIONI LAB — FORM MODALE ──────────────────────────────────────────
// pazienteId  → prescrizione nuova pre-associata a paziente
// prescrizioneId → apri esistente (view/edit)
function PrescrLabForm({ pazienteId, prescrizioneId, onClose, onSaved }) {
  const oggi = new Date().toISOString().slice(0,10);
  const isNew = !prescrizioneId;
  const FORM0 = {
    medico_id:'', paziente_id: pazienteId||'', data:oggi, bruxista:false,
    tipo_lavoro:'', tipo_lavoro_altro:'', elementi_dentali:'',
    tipo_lega:'', tipo_lega_altro:'',
    colore:'', campionario:'', caratterizzazioni:'',
    morfologia_viso:'',
    impronte_rilevate_in:'', impronte_rilevate_in_altro:'',
    data_ora_rilevazione:'', impronte_disinfettate_con:'',
    registrazione_occlusale:'', registrazione_occlusale_altro:'',
    documenti_allegati:[], documenti_altro:'',
    altri_dispositivi_presenti:'', precauzioni_fabbricazione:'', descrizione:'',
    richiede_progetto_tecnico:false, richiede_preventivo:false,
    data_consegna_prevista:'', laboratorio_id:'',
  };
  const [mode, setMode] = useState(isNew ? 'edit' : 'view');
  const [form, setForm] = useState(FORM0);
  const [fullData, setFullData] = useState(null);
  const [medici, setMedici] = useState([]);
  const [laboratori, setLaboratori] = useState([]);
  const [pazientiList, setPazientiList] = useState([]);
  const [pazSearch, setPazSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    apiFetch('/api/operatori').then(r=>r.json()).then(d=>setMedici(Array.isArray(d)?d.filter(o=>o.ruolo==='medico'):[]));
    apiFetch('/api/laboratori').then(r=>r.json()).then(d=>setLaboratori(Array.isArray(d)?d:[]));
    if (!pazienteId && isNew) {
      apiFetch('/api/pazienti').then(r=>r.json()).then(d=>setPazientiList(Array.isArray(d)?d:[]));
    }
    if (prescrizioneId) {
      apiFetch(`/api/prescrizioni-odonto/${prescrizioneId}`).then(r=>r.json()).then(d=>{
        setFullData(d);
        setForm({
          medico_id:    String(d.medico_id||''),
          paziente_id:  d.paziente_id,
          data:         d.data?.slice(0,10)||oggi,
          bruxista:     d.bruxista||false,
          tipo_lavoro:  d.tipo_lavoro||'', tipo_lavoro_altro: d.tipo_lavoro_altro||'',
          elementi_dentali: d.elementi_dentali||'',
          tipo_lega:    d.tipo_lega||'', tipo_lega_altro: d.tipo_lega_altro||'',
          colore:       d.colore||'', campionario: d.campionario||'', caratterizzazioni: d.caratterizzazioni||'',
          morfologia_viso: d.morfologia_viso||'',
          impronte_rilevate_in: d.impronte_rilevate_in||'', impronte_rilevate_in_altro: d.impronte_rilevate_in_altro||'',
          data_ora_rilevazione: d.data_ora_rilevazione ? d.data_ora_rilevazione.slice(0,16) : '',
          impronte_disinfettate_con: d.impronte_disinfettate_con||'',
          registrazione_occlusale: d.registrazione_occlusale||'', registrazione_occlusale_altro: d.registrazione_occlusale_altro||'',
          documenti_allegati: d.documenti_allegati||[], documenti_altro: d.documenti_altro||'',
          altri_dispositivi_presenti: d.altri_dispositivi_presenti||'',
          precauzioni_fabbricazione: d.precauzioni_fabbricazione||'',
          descrizione: d.descrizione||'',
          richiede_progetto_tecnico: d.richiede_progetto_tecnico||false,
          richiede_preventivo: d.richiede_preventivo||false,
          data_consegna_prevista: d.data_consegna_prevista?.slice(0,10)||'',
          laboratorio_id: d.laboratorio_id ? String(d.laboratorio_id) : '',
        });
      });
    }
  }, []);

  const toggleDoc = (doc) => setForm(f=>({
    ...f, documenti_allegati: f.documenti_allegati.includes(doc)
      ? f.documenti_allegati.filter(d=>d!==doc)
      : [...f.documenti_allegati, doc]
  }));

  const salva = async () => {
    if (!form.medico_id) { setErr('Seleziona il medico prescrivente'); return; }
    if (!form.tipo_lavoro) { setErr('Seleziona il tipo di lavoro'); return; }
    if (!form.paziente_id) { setErr('Seleziona il paziente'); return; }
    setSaving(true); setErr('');
    const url   = isNew ? '/api/prescrizioni-odonto' : `/api/prescrizioni-odonto/${prescrizioneId}`;
    const method = isNew ? 'POST' : 'PUT';
    const r = await apiFetch(url, { method, body:JSON.stringify(form) });
    if (r.ok) {
      const d = await r.json();
      onSaved && onSaved(d);
      if (!isNew) { setFullData({...fullData,...d}); setMode('view'); }
    } else {
      const d = await r.json().catch(()=>({}));
      setErr(d.error || 'Errore nel salvataggio');
      setSaving(false);
    }
  };

  const stampa = () => {
    if (fullData) {
      const labData = fullData.laboratorio_id ? {
        lab_ragione_sociale: fullData.laboratorio_nome,
        lab_indirizzo: fullData.laboratorio_indirizzo,
        lab_comune: fullData.laboratorio_comune,
        lab_cap: fullData.laboratorio_cap,
        lab_provincia: fullData.laboratorio_provincia,
        lab_telefono: fullData.laboratorio_telefono,
        lab_cf_piva: fullData.laboratorio_cf_piva,
        lab_reg_min_salute: fullData.laboratorio_reg_min_salute,
        lab_ri: fullData.laboratorio_ri,
        lab_rea: fullData.laboratorio_rea,
      } : {};
      stampaPrescrizione(fullData, labData);
      return;
    }
    stampaPrescrId(prescrizioneId||'');
  };

  const pazFiltrati = pazSearch.length > 1
    ? pazientiList.filter(p=>pazCorrisponde(p, pazSearch)).slice(0,8)
    : [];

  // ── MODALITÀ VIEW: riepilogo leggibile ─────────────────────────────────────
  if (mode === 'view') {
    const p = fullData;
    if (!p) return <div className="overlay"><div className="modal"><div className="modal-body" style={{textAlign:'center',padding:40}}>Caricamento…</div></div></div>;
    const s = STATI_ODONTO.find(x=>x.v===p.stato)||{l:p.stato,c:'#333',bg:'#eee'};
    const fmtD = d => d ? new Date(d.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT') : '—';
    const R = ({l,v}) => v ? <div style={{display:'flex',gap:8,padding:'4px 0',borderBottom:'1px solid #f0f0f0',fontSize:12}}><span style={{color:'var(--text3)',minWidth:200,flexShrink:0}}>{l}</span><span>{v}</span></div> : null;
    return (
      <div className="overlay">
        <div className="modal" style={{maxWidth:680,maxHeight:'92vh',overflowY:'auto',display:'flex',flexDirection:'column'}}>
          <div className="modal-header" style={{position:'sticky',top:0,background:'white',zIndex:10,flexShrink:0}}>
            <div>
              <div className="modal-title">Prescrizione {p.numero_progressivo}</div>
              <div style={{fontSize:11,color:'var(--text3)',marginTop:2}}>{fmtD(p.data)} · <span style={{padding:'1px 7px',borderRadius:20,fontSize:10,fontWeight:700,background:s.bg,color:s.c}}>{s.l}</span></div>
            </div>
            <button className="btn btn-ghost btn-icon" onClick={onClose}><I n="x"/></button>
          </div>
          <div className="modal-body" style={{overflowY:'auto',flex:1}}>
            <div style={{background:'var(--surface2)',borderRadius:8,padding:'10px 14px',marginBottom:14,display:'flex',gap:24,flexWrap:'wrap'}}>
              <div><div style={{fontSize:10,color:'var(--text3)',marginBottom:2}}>PAZIENTE</div><div style={{fontWeight:700}}>{p.paziente_cognome} {p.paziente_nome}</div>{p.paziente_cf&&<div style={{fontSize:11,color:'var(--text3)'}}>CF: {p.paziente_cf}</div>}</div>
              <div><div style={{fontSize:10,color:'var(--text3)',marginBottom:2}}>MEDICO</div><div style={{fontWeight:700}}>Dott. {p.medico_cognome} {p.medico_nome}</div>{p.n_iscrizione_albo&&<div style={{fontSize:11,color:'var(--text3)'}}>Albo n° {p.n_iscrizione_albo}{p.provincia_albo?' ('+p.provincia_albo+')':''}</div>}</div>
              {p.laboratorio_nome && <div><div style={{fontSize:10,color:'var(--text3)',marginBottom:2}}>LABORATORIO</div><div style={{fontWeight:700}}>{p.laboratorio_nome}</div>{p.laboratorio_comune&&<div style={{fontSize:11,color:'var(--text3)'}}>{p.laboratorio_comune}</div>}</div>}
            </div>
            <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:6}}>Tipo di lavoro</div>
            <div style={{background:'white',border:'1px solid var(--border)',borderRadius:6,padding:'8px 12px',marginBottom:14}}>
              <R l="Tipo" v={p.tipo_lavoro==='Altro'?(p.tipo_lavoro_altro||p.tipo_lavoro):p.tipo_lavoro}/>
              <R l="Elementi dentali" v={p.elementi_dentali}/>
              <R l="Morfologia viso" v={p.morfologia_viso}/>
            </div>
            <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:6}}>Materiali ed estetica</div>
            <div style={{background:'white',border:'1px solid var(--border)',borderRadius:6,padding:'8px 12px',marginBottom:14}}>
              <R l="Tipo lega / materiale" v={p.tipo_lega==='Altro'?(p.tipo_lega_altro||p.tipo_lega):p.tipo_lega}/>
              <R l="Colore" v={p.colore}/>
              <R l="Campionario" v={p.campionario}/>
              <R l="Caratterizzazioni" v={p.caratterizzazioni}/>
            </div>
            <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:6}}>Impronte e registrazione occlusale</div>
            <div style={{background:'white',border:'1px solid var(--border)',borderRadius:6,padding:'8px 12px',marginBottom:14}}>
              <R l="Rilevate in" v={p.impronte_rilevate_in==='Altro'?(p.impronte_rilevate_in_altro||p.impronte_rilevate_in):p.impronte_rilevate_in}/>
              <R l="Data e ora rilevazione" v={p.data_ora_rilevazione ? new Date(p.data_ora_rilevazione).toLocaleString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}) : null}/>
              <R l="Disinfettate con" v={p.impronte_disinfettate_con}/>
              <R l="Registrazione occlusale" v={p.registrazione_occlusale==='Altro'?(p.registrazione_occlusale_altro||p.registrazione_occlusale):p.registrazione_occlusale}/>
            </div>
            {(p.documenti_allegati||[]).length>0 && <>
              <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:6}}>Documenti allegati</div>
              <div style={{display:'flex',flexWrap:'wrap',gap:5,marginBottom:14}}>
                {p.documenti_allegati.map(d=><span key={d} style={{padding:'2px 10px',borderRadius:20,background:'var(--accent)',color:'white',fontSize:11}}>{d}</span>)}
                {p.documenti_altro && <span style={{fontSize:12,color:'var(--text3)',alignSelf:'center'}}>— {p.documenti_altro}</span>}
              </div>
            </>}
            {(p.descrizione||p.altri_dispositivi_presenti||p.precauzioni_fabbricazione) && <>
              <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:6}}>Note cliniche</div>
              <div style={{background:'white',border:'1px solid var(--border)',borderRadius:6,padding:'8px 12px',marginBottom:14}}>
                <R l="Descrizione" v={p.descrizione}/>
                <R l="Altri dispositivi presenti" v={p.altri_dispositivi_presenti}/>
                <R l="Precauzioni di fabbricazione" v={p.precauzioni_fabbricazione}/>
              </div>
            </>}
            <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:6}}>Opzioni e consegna</div>
            <div style={{background:'white',border:'1px solid var(--border)',borderRadius:6,padding:'8px 12px',marginBottom:14}}>
              <R l="Bruxista" v={p.bruxista?'Sì':null}/>
              <R l="Richiede progetto tecnico" v={p.richiede_progetto_tecnico?'Sì':null}/>
              <R l="Richiede preventivo" v={p.richiede_preventivo?'Sì':null}/>
              <R l="Consegna prevista" v={fmtD(p.data_consegna_prevista)}/>
              {p.data_consegna_effettiva && <R l="Consegna effettiva" v={fmtD(p.data_consegna_effettiva)}/>}
            </div>
          </div>
          <div className="modal-footer" style={{position:'sticky',bottom:0,background:'white',flexShrink:0}}>
            <button className="btn btn-secondary" onClick={onClose}>Chiudi</button>
            <button className="btn btn-secondary" onClick={stampa}><I n="printer" s={13}/> Stampa</button>
            <button className="btn btn-primary" onClick={()=>setMode('edit')}><I n="edit" s={13}/> Modifica</button>
          </div>
        </div>
      </div>
    );
  }

  // ── MODALITÀ EDIT / NEW ──────────────────────────────────────────────────────
  return (
    <div className="overlay">
      <div className="modal" style={{maxWidth:680,maxHeight:'92vh',overflowY:'auto',display:'flex',flexDirection:'column'}}>
        <div className="modal-header" style={{position:'sticky',top:0,background:'white',zIndex:10,flexShrink:0}}>
          <div className="modal-title">{isNew ? 'Nuova prescrizione dispositivo medico' : `Modifica prescrizione ${fullData?.numero_progressivo||''}`}</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><I n="x"/></button>
        </div>
        <div className="modal-body" style={{overflowY:'auto',flex:1}}>

          {/* PAZIENTE (solo se non pre-impostato) */}
          {!pazienteId && (
            <div className="form-group mb3">
              <label className="form-label">Paziente *</label>
              <div style={{position:'relative'}}>
                <input className="form-input" placeholder="Cerca paziente…" value={pazSearch}
                  onChange={e=>{ setPazSearch(e.target.value); setForm(f=>({...f,paziente_id:''})); }}/>
                {pazFiltrati.length > 0 && (
                  <div style={{position:'absolute',top:'100%',left:0,right:0,background:'white',border:'1px solid var(--border)',borderRadius:6,zIndex:20,boxShadow:'0 4px 12px rgba(0,0,0,.12)'}}>
                    {pazFiltrati.map(p=>(
                      <div key={p.id} style={{padding:'8px 12px',cursor:'pointer',fontSize:13,borderBottom:'1px solid var(--line-soft)'}}
                        onMouseDown={()=>{ setForm(f=>({...f,paziente_id:p.id,bruxista:p.bruxista||false})); setPazSearch(`${p.cognome} ${p.nome}`); }}>
                        {p.cognome} {p.nome}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* LABORATORIO */}
          <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:8}}>Laboratorio destinatario</div>
          <div className="form-row mb3">
            <div className="form-group" style={{flex:2}}>
              <label className="form-label">Laboratorio *</label>
              <select className="form-input" value={form.laboratorio_id} onChange={e=>setForm(f=>({...f,laboratorio_id:e.target.value}))}>
                <option value="">— Seleziona laboratorio —</option>
                {laboratori.map(l=><option key={l.id} value={l.id}>{l.ragione_sociale}{l.comune?' — '+l.comune:''}</option>)}
              </select>
              {laboratori.length === 0 && (
                <div style={{fontSize:11,color:'#D97706',marginTop:4}}>Nessun laboratorio in anagrafica. Vai in Laboratorio → Anagrafica laboratori per aggiungerne uno.</div>
              )}
            </div>
          </div>

          {/* MEDICO + DATA */}
          <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:8}}>Medico prescrivente</div>
          <div className="form-row mb3">
            <div className="form-group">
              <label className="form-label">Medico *</label>
              <select className="form-input" value={form.medico_id} onChange={e=>setForm(f=>({...f,medico_id:e.target.value}))}>
                <option value="">— Seleziona —</option>
                {medici.map(m=><option key={m.id} value={m.id}>Dott. {m.cognome} {m.nome}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Data</label>
              <input type="date" className="form-input" value={form.data} onChange={e=>setForm(f=>({...f,data:e.target.value}))}/>
            </div>
          </div>
          <div style={{display:'flex',gap:16,marginBottom:16,flexWrap:'wrap'}}>
            {[['bruxista','Paziente bruxista'],['richiede_progetto_tecnico','Richiede progetto tecnico'],['richiede_preventivo','Richiede preventivo']].map(([k,l])=>(
              <label key={k} style={{display:'flex',alignItems:'center',gap:6,cursor:'pointer',fontSize:13}}>
                <input type="checkbox" checked={form[k]} onChange={e=>setForm(f=>({...f,[k]:e.target.checked}))} style={{width:14,height:14}}/>
                {l}
              </label>
            ))}
          </div>

          {/* TIPO LAVORO */}
          <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:8}}>Tipo di lavoro</div>
          <div className="form-row mb2">
            <div className="form-group">
              <label className="form-label">Tipo *</label>
              <select className="form-input" value={form.tipo_lavoro} onChange={e=>setForm(f=>({...f,tipo_lavoro:e.target.value}))}>
                <option value="">— Seleziona —</option>
                {TIPI_LAVORO_ODONTO.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Elementi dentali (FDI)</label>
              <input className="form-input" value={form.elementi_dentali} onChange={e=>setForm(f=>({...f,elementi_dentali:e.target.value}))} placeholder="es. 14, 15, 16"/>
            </div>
          </div>
          {form.tipo_lavoro === 'Altro' && (
            <div className="form-group mb2">
              <input className="form-input" placeholder="Specificare tipo lavoro…" value={form.tipo_lavoro_altro} onChange={e=>setForm(f=>({...f,tipo_lavoro_altro:e.target.value}))}/>
            </div>
          )}
          <div className="form-group mb3">
            <label className="form-label">Morfologia viso</label>
            <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
              {['ovale','triangolare','quadrata'].map(m=>(
                <label key={m} style={{display:'flex',alignItems:'center',gap:4,fontSize:13,cursor:'pointer',
                  padding:'4px 12px',border:'1px solid var(--border)',borderRadius:20,
                  background:form.morfologia_viso===m?'var(--accent)':'white',
                  color:form.morfologia_viso===m?'white':'inherit',transition:'all .15s'}}>
                  <input type="radio" name="morfologia" checked={form.morfologia_viso===m} onChange={()=>setForm(f=>({...f,morfologia_viso:m}))} style={{display:'none'}}/>
                  {m.charAt(0).toUpperCase()+m.slice(1)}
                </label>
              ))}
              {form.morfologia_viso && (
                <button className="btn btn-ghost btn-sm" style={{fontSize:11}} onClick={()=>setForm(f=>({...f,morfologia_viso:''}))}>✕ rimuovi</button>
              )}
            </div>
          </div>

          {/* MATERIALI */}
          <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:8}}>Materiali ed estetica</div>
          <div className="form-row mb2">
            <div className="form-group">
              <label className="form-label">Tipo lega</label>
              <select className="form-input" value={form.tipo_lega} onChange={e=>setForm(f=>({...f,tipo_lega:e.target.value}))}>
                <option value="">— Seleziona —</option>
                {TIPI_LEGA_ODONTO.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Colore</label>
              <input className="form-input" value={form.colore} onChange={e=>setForm(f=>({...f,colore:e.target.value}))} placeholder="es. A2, B1, Vita Classic…"/>
            </div>
          </div>
          {form.tipo_lega === 'Altro' && (
            <div className="form-group mb2">
              <input className="form-input" placeholder="Specificare tipo lega…" value={form.tipo_lega_altro} onChange={e=>setForm(f=>({...f,tipo_lega_altro:e.target.value}))}/>
            </div>
          )}
          <div className="form-row mb3">
            <div className="form-group">
              <label className="form-label">Campionario</label>
              <input className="form-input" value={form.campionario} onChange={e=>setForm(f=>({...f,campionario:e.target.value}))}/>
            </div>
            <div className="form-group">
              <label className="form-label">Caratterizzazioni</label>
              <input className="form-input" value={form.caratterizzazioni} onChange={e=>setForm(f=>({...f,caratterizzazioni:e.target.value}))}/>
            </div>
          </div>

          {/* IMPRONTE */}
          <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:8}}>Impronte</div>
          <div className="form-row mb2">
            <div className="form-group">
              <label className="form-label">Rilevate in</label>
              <select className="form-input" value={form.impronte_rilevate_in} onChange={e=>setForm(f=>({...f,impronte_rilevate_in:e.target.value}))}>
                <option value="">— Seleziona —</option>
                {IMPRONTE_TIPO_ODONTO.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Disinfettate con</label>
              <input className="form-input" value={form.impronte_disinfettate_con} onChange={e=>setForm(f=>({...f,impronte_disinfettate_con:e.target.value}))}/>
            </div>
          </div>
          {form.impronte_rilevate_in === 'Altro' && (
            <div className="form-group mb2">
              <input className="form-input" placeholder="Specificare…" value={form.impronte_rilevate_in_altro} onChange={e=>setForm(f=>({...f,impronte_rilevate_in_altro:e.target.value}))}/>
            </div>
          )}
          <div className="form-group mb3">
            <label className="form-label">Data e ora rilevazione</label>
            <input type="datetime-local" className="form-input" style={{maxWidth:240}} value={form.data_ora_rilevazione} onChange={e=>setForm(f=>({...f,data_ora_rilevazione:e.target.value}))}/>
          </div>

          {/* REGISTRAZIONE OCCLUSALE */}
          <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:8}}>Registrazione occlusale</div>
          <div className="form-row mb3">
            <div className="form-group">
              <label className="form-label">Metodo</label>
              <select className="form-input" value={form.registrazione_occlusale} onChange={e=>setForm(f=>({...f,registrazione_occlusale:e.target.value}))}>
                <option value="">— Seleziona —</option>
                {REGISTR_OCCLUSALE_ODONTO.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            {form.registrazione_occlusale === 'Altro' && (
              <div className="form-group">
                <label className="form-label">Specificare</label>
                <input className="form-input" value={form.registrazione_occlusale_altro} onChange={e=>setForm(f=>({...f,registrazione_occlusale_altro:e.target.value}))}/>
              </div>
            )}
          </div>

          {/* DOCUMENTI ALLEGATI */}
          <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:8}}>Documenti allegati</div>
          <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:form.documenti_allegati.includes('Altro')?8:16}}>
            {DOCUMENTI_ODONTO.map(doc=>(
              <label key={doc} style={{display:'flex',alignItems:'center',gap:4,fontSize:12,cursor:'pointer',
                padding:'3px 10px',border:'1px solid var(--border)',borderRadius:20,
                background:form.documenti_allegati.includes(doc)?'var(--accent)':'white',
                color:form.documenti_allegati.includes(doc)?'white':'inherit',transition:'all .15s'}}>
                <input type="checkbox" checked={form.documenti_allegati.includes(doc)} onChange={()=>toggleDoc(doc)} style={{display:'none'}}/>
                {doc}
              </label>
            ))}
          </div>
          {form.documenti_allegati.includes('Altro') && (
            <div className="form-group mb3">
              <input className="form-input" placeholder="Descrivere altri documenti…" value={form.documenti_altro} onChange={e=>setForm(f=>({...f,documenti_altro:e.target.value}))}/>
            </div>
          )}

          {/* NOTE CLINICHE */}
          <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:8}}>Note cliniche</div>
          <div className="form-group mb2">
            <label className="form-label">Descrizione lavoro</label>
            <textarea className="form-textarea" rows={3} value={form.descrizione} onChange={e=>setForm(f=>({...f,descrizione:e.target.value}))} placeholder="Descrizione dettagliata del lavoro richiesto…"/>
          </div>
          <div className="form-row mb3">
            <div className="form-group">
              <label className="form-label">Altri dispositivi presenti</label>
              <textarea className="form-textarea" rows={2} value={form.altri_dispositivi_presenti} onChange={e=>setForm(f=>({...f,altri_dispositivi_presenti:e.target.value}))}/>
            </div>
            <div className="form-group">
              <label className="form-label">Precauzioni di fabbricazione</label>
              <textarea className="form-textarea" rows={2} value={form.precauzioni_fabbricazione} onChange={e=>setForm(f=>({...f,precauzioni_fabbricazione:e.target.value}))}/>
            </div>
          </div>

          {/* CONSEGNA */}
          <div style={{fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:8}}>Consegna</div>
          <div className="form-group mb2">
            <label className="form-label">Data consegna prevista</label>
            <input type="date" className="form-input" style={{maxWidth:200}} value={form.data_consegna_prevista} onChange={e=>setForm(f=>({...f,data_consegna_prevista:e.target.value}))}/>
          </div>

          {err && <div style={{color:'#DC2626',fontSize:12,fontWeight:600,marginTop:8,padding:'8px 10px',background:'#FEF2F2',borderRadius:6}}>{err}</div>}
        </div>
        <div className="modal-footer" style={{position:'sticky',bottom:0,background:'white',flexShrink:0}}>
          <button className="btn btn-secondary" onClick={isNew ? onClose : ()=>setMode('view')}>
            {isNew ? 'Annulla' : 'Annulla modifiche'}
          </button>
          {!isNew && <button className="btn btn-secondary" onClick={stampa}><I n="printer" s={13}/> Stampa</button>}
          <button className="btn btn-primary" onClick={salva} disabled={saving}>
            <I n="check" s={13}/> {saving ? 'Salvo…' : isNew ? 'Salva prescrizione' : 'Salva modifiche'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── PRESCRIZIONI LAB — PAGINA CODA ──────────────────────────────────────────
function PrescrizioniLabPage() {
  const oggi = new Date().toISOString().slice(0,10);
  const [lista, setLista] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroStato, setFiltroStato] = useState('');
  const [filtroPaz, setFiltroPaz] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedPrescId, setSelectedPrescId] = useState(null);

  const carica = async () => {
    setLoading(true);
    let url = '/api/prescrizioni-odonto';
    if (filtroStato) url += `?stato=${encodeURIComponent(filtroStato)}`;
    const r = await apiFetch(url);
    const d = await r.json();
    setLista(Array.isArray(d)?d:[]);
    setLoading(false);
  };

  useEffect(() => { carica(); }, [filtroStato]);

  const cambiaStato = async (id, nuovoStato) => {
    await apiFetch(`/api/prescrizioni-odonto/${id}/stato`, { method:'PATCH', body:JSON.stringify({stato:nuovoStato}) });
    setLista(prev=>prev.map(p=>p.id===id?{...p,stato:nuovoStato}:p));
  };

  const statoBadge = (stato) => {
    const s = STATI_ODONTO.find(x=>x.v===stato)||{l:stato,c:'#333',bg:'#eee'};
    return <span style={{padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:600,background:s.bg,color:s.c}}>{s.l}</span>;
  };

  const listaFiltrata = filtroPaz
    ? lista.filter(p=>`${p.paziente_cognome} ${p.paziente_nome}`.toLowerCase().includes(filtroPaz.toLowerCase()))
    : lista;

  return (
    <div className="page">
      {/* FILTRI */}
      <div className="card" style={{marginBottom:16}}>
        <div className="card-body" style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'flex-end'}}>
          <div className="form-group" style={{minWidth:160,marginBottom:0}}>
            <label className="form-label">Stato</label>
            <select className="form-input" value={filtroStato} onChange={e=>setFiltroStato(e.target.value)}>
              <option value="">Tutti (attivi)</option>
              {STATI_ODONTO.filter(s=>s.v!=='consegnato').map(s=><option key={s.v} value={s.v}>{s.l}</option>)}
              <option value="consegnato">Consegnato</option>
            </select>
          </div>
          <div className="form-group" style={{flex:1,minWidth:180,marginBottom:0}}>
            <label className="form-label">Cerca paziente</label>
            <input className="form-input" placeholder="Nome o cognome…" value={filtroPaz} onChange={e=>setFiltroPaz(e.target.value)}/>
          </div>
          <button className="btn btn-primary" style={{flexShrink:0}} onClick={()=>setShowForm(true)}>
            <I n="plus" s={13}/> Nuova prescrizione
          </button>
        </div>
      </div>

      {/* TABELLA CODA */}
      {loading ? (
        <div className="card"><div className="empty">Caricamento…</div></div>
      ) : listaFiltrata.length === 0 ? (
        <div className="card"><div className="empty">Nessuna prescrizione trovata</div></div>
      ) : (
        <div className="card">
          <div className="card-body" style={{padding:0}}>
            <div className="table-wrap">
            <table>
              <thead><tr>
                <th>N°</th><th>Paziente</th><th>Medico</th><th>Laboratorio</th><th>Lavoro</th>
                <th>Consegna prev.</th><th>Stato</th><th>Avanza</th><th></th>
              </tr></thead>
              <tbody>
                {listaFiltrata.map(p=>{
                  const inRitardo = p.data_consegna_prevista && p.stato!=='consegnato' && p.data_consegna_prevista<oggi;
                  const next = STATI_ODONTO_NEXT[p.stato];
                  const nextLabel = next ? STATI_ODONTO.find(s=>s.v===next)?.l : null;
                  return (
                    <tr key={p.id} className="clickable" onClick={()=>setSelectedPrescId(p.id)}>
                      <td style={{fontWeight:700,fontSize:12,whiteSpace:'nowrap'}}>{p.numero_progressivo}</td>
                      <td data-label="Paziente">{p.paziente_cognome} {p.paziente_nome}</td>
                      <td style={{fontSize:12}} data-label="Medico">Dott. {p.medico_cognome} {p.medico_nome}</td>
                      <td style={{fontSize:12,color:p.laboratorio_nome?'inherit':'var(--text3)'}} data-label="Laboratorio">{p.laboratorio_nome||'—'}</td>
                      <td style={{fontSize:12}} data-label="Lavoro">
                        {p.tipo_lavoro}
                        {p.elementi_dentali && <span style={{color:'var(--text3)',marginLeft:4}}>({p.elementi_dentali})</span>}
                      </td>
                      <td style={{whiteSpace:'nowrap'}} data-label="Consegna prev.">
                        {p.data_consegna_prevista ? (
                          <span style={{fontWeight:inRitardo?700:400,color:inRitardo?'#DC2626':'inherit',fontSize:12}}>
                            {new Date(p.data_consegna_prevista.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT')}
                            {inRitardo && ' ⚠'}
                          </span>
                        ) : <span style={{color:'var(--text3)'}}>—</span>}
                      </td>
                      <td data-label="Stato">{statoBadge(p.stato)}</td>
                      <td onClick={e=>e.stopPropagation()} data-label="Avanza">
                        {next && (
                          <button className="btn btn-sm btn-primary" style={{fontSize:11,padding:'2px 8px'}}
                            onClick={()=>cambiaStato(p.id,next)}>
                            → {nextLabel}
                          </button>
                        )}
                      </td>
                      <td onClick={e=>e.stopPropagation()}>
                        <button className="btn btn-sm btn-secondary" title="Stampa" style={{padding:'2px 7px'}}
                          onClick={()=>stampaPrescrId(p.id)}>
                          <I n="printer" s={12}/>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <PrescrLabForm
          pazienteId={null}
          onClose={()=>setShowForm(false)}
          onSaved={()=>{ setShowForm(false); carica(); }}
        />
      )}
      {selectedPrescId && (
        <PrescrLabForm
          prescrizioneId={selectedPrescId}
          onClose={()=>setSelectedPrescId(null)}
          onSaved={()=>{ carica(); }}
        />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// CARTELLA PARODONTALE — costanti e componenti
// ═══════════════════════════════════════════════════════════════════════════════
const ARCATA_SUP = [18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28];
const ARCATA_INF = [48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38];
const TUTTI_DENTI = [...ARCATA_SUP, ...ARCATA_INF];
const PARO_SITES = ['v','pl','m','d'];

const paroDepthBg = (v, bop) => {
  if (v === null || v === undefined || v === '') return bop ? '#FCA5A5' : '#fff';
  const n = parseInt(v);
  if (bop) return '#FCA5A5';
  if (n >= 6) return '#FECACA';
  if (n >= 4) return '#FEF08A';
  return '#fff';
};

const paroDentInit = () => ({ assente:false, sondaggio_v:null, sondaggio_pl:null, sondaggio_m:null, sondaggio_d:null, bop_v:false, bop_pl:false, bop_m:false, bop_d:false, mobilita:null });

const paroRils2denti = (rilevazioni) => {
  const d = {};
  TUTTI_DENTI.forEach(n => { d[n] = paroDentInit(); });
  (rilevazioni||[]).forEach(r => { d[r.dente] = { ...paroDentInit(), ...r }; });
  return d;
};

const paroDenti2rils = (denti) => TUTTI_DENTI.map(n => ({
  dente: n,
  assente: denti[n]?.assente||false,
  sondaggio_v:  denti[n]?.assente ? null : (denti[n]?.sondaggio_v  ?? null),
  sondaggio_pl: denti[n]?.assente ? null : (denti[n]?.sondaggio_pl ?? null),
  sondaggio_m:  denti[n]?.assente ? null : (denti[n]?.sondaggio_m  ?? null),
  sondaggio_d:  denti[n]?.assente ? null : (denti[n]?.sondaggio_d  ?? null),
  bop_v:  denti[n]?.assente ? false : (denti[n]?.bop_v  || false),
  bop_pl: denti[n]?.assente ? false : (denti[n]?.bop_pl || false),
  bop_m:  denti[n]?.assente ? false : (denti[n]?.bop_m  || false),
  bop_d:  denti[n]?.assente ? false : (denti[n]?.bop_d  || false),
  mobilita: denti[n]?.assente ? null : (denti[n]?.mobilita ?? null),
}));

const paroStats = (denti) => {
  const presenti = TUTTI_DENTI.map(n=>denti[n]).filter(d=>d&&!d.assente);
  const sondaggi = presenti.flatMap(d=>[d.sondaggio_v,d.sondaggio_pl,d.sondaggio_m,d.sondaggio_d].filter(v=>v!=null));
  const bops     = presenti.flatMap(d=>[d.bop_v,d.bop_pl,d.bop_m,d.bop_d]);
  const bopPos   = bops.filter(Boolean).length;
  return {
    bopPct:  bops.length ? Math.round(bopPos/bops.length*100) : 0,
    tasche4: sondaggi.filter(v=>v>=4).length,
    tasche6: sondaggi.filter(v=>v>=6).length,
    mob2:    presenti.filter(d=>d.mobilita!=null&&d.mobilita>=2).length,
    media:   sondaggi.length ? (sondaggi.reduce((a,b)=>a+b,0)/sondaggi.length).toFixed(1) : null,
    nDenti:  presenti.length,
  };
};

// ─── SINGOLA ARCATA (riusabile per sup e inf) ─────────────────────────────────
function ParoArch({ arcata, isSuperiore, denti, dentiPrev, onChange, showCompare }) {
  const readOnly = !onChange;
  const lbl = isSuperiore ? {v:'V',pl:'P',m:'M',d:'D'} : {v:'V',pl:'L',m:'M',d:'D'};

  const get = (dente, field) => {
    const d = denti[dente];
    return d ? (d[field] ?? (field.startsWith('bop_') ? false : null)) : (field.startsWith('bop_') ? false : null);
  };

  const handleKey = (e, dente, site) => {
    if (!['Tab','Enter','ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const si = PARO_SITES.indexOf(site);
    const di = arcata.indexOf(dente);
    let nd = dente, ns = site;

    if ((e.key==='Tab'&&!e.shiftKey)||e.key==='Enter') {
      if (si<PARO_SITES.length-1) ns=PARO_SITES[si+1];
      else if (di<arcata.length-1) { nd=arcata[di+1]; ns=PARO_SITES[0]; }
    } else if (e.key==='Tab'&&e.shiftKey) {
      if (si>0) ns=PARO_SITES[si-1];
      else if (di>0) { nd=arcata[di-1]; ns=PARO_SITES[PARO_SITES.length-1]; }
    } else if (e.key==='ArrowRight') { if (di<arcata.length-1) nd=arcata[di+1]; }
    else if (e.key==='ArrowLeft')  { if (di>0) nd=arcata[di-1]; }
    else if (e.key==='ArrowDown')  { if (si<PARO_SITES.length-1) ns=PARO_SITES[si+1]; }
    else if (e.key==='ArrowUp')    { if (si>0) ns=PARO_SITES[si-1]; }

    // salta i denti assenti
    let attempts = 0;
    while (denti[nd]?.assente && attempts++ < arcata.length) {
      const ni = arcata.indexOf(nd) + (['ArrowLeft','ArrowUp'].includes(e.key)||(e.key==='Tab'&&e.shiftKey)?-1:1);
      if (ni<0||ni>=arcata.length) break;
      nd = arcata[ni];
    }
    const el = document.getElementById(`paro-${nd}-${ns}`);
    if (el) { el.focus(); el.select(); }
  };

  const thStyle = (d) => {
    const assente = denti[d]?.assente;
    return { width:40, padding:'3px 2px', textAlign:'center', fontSize:11, fontWeight:700,
      background: assente?'#f3f4f6':'#f8fafc', color: assente?'#bbb':'#334155',
      border:'1px solid #e2e8f0', textDecoration: assente?'line-through':undefined };
  };
  const tdLabel = { padding:'2px 4px', fontWeight:700, fontSize:10, color:'#64748b',
    background:'#f8fafc', border:'1px solid #e2e8f0', textAlign:'center', whiteSpace:'nowrap' };

  return (
    <div style={{overflowX:'auto',WebkitOverflowScrolling:'touch',marginBottom:8}}>
      <table style={{borderCollapse:'collapse',fontSize:11,tableLayout:'fixed',minWidth:680}}>
        <thead>
          <tr>
            <th style={{...tdLabel,width:26}}></th>
            {arcata.map(d=><th key={d} style={thStyle(d)}>{d}</th>)}
          </tr>
        </thead>
        <tbody>
          {PARO_SITES.map(site=>(
            <tr key={site}>
              <td style={tdLabel}>{lbl[site]}</td>
              {arcata.map(d=>{
                const assente = denti[d]?.assente;
                const val = get(d, `sondaggio_${site}`);
                const bop = get(d, `bop_${site}`);
                const prevVal = (showCompare && dentiPrev) ? (dentiPrev[d]?.[`sondaggio_${site}`]??null) : null;
                const delta   = (prevVal!==null && val!==null) ? parseInt(val)-parseInt(prevVal) : null;

                if (assente) return <td key={d} style={{background:'#f1f5f9',border:'1px solid #e2e8f0'}}/>;

                if (readOnly) return (
                  <td key={d} style={{padding:'1px',border:'1px solid #e2e8f0',textAlign:'center',
                    background:paroDepthBg(val,bop)}}>
                    <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',minHeight:22,gap:1}}>
                      <span style={{fontSize:12,fontWeight:bop||val>=6?700:400,
                        color:bop?'#7f1d1d':val>=6?'#991b1b':val>=4?'#713f12':'#1e293b'}}>
                        {val!==null?val:''}
                      </span>
                      {showCompare && delta!==null && (
                        <span style={{fontSize:9,lineHeight:1,fontWeight:700,
                          color:delta>0?'#DC2626':delta<0?'#16a34a':'#94a3b8'}}>
                          {delta>0?'+'+delta:delta<0?delta:'='}
                        </span>
                      )}
                    </div>
                  </td>
                );

                return (
                  <td key={d} style={{padding:'1px',border:'1px solid #e2e8f0'}}>
                    <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:1}}>
                      <input id={`paro-${d}-${site}`} type="number" min="0" max="15"
                        style={{width:26,height:22,textAlign:'center',fontSize:11,fontWeight:600,
                          background:paroDepthBg(val,bop),border:'none',outline:'none',
                          borderRadius:2,padding:0,cursor:'text'}}
                        value={val??''} onFocus={e=>e.target.select()}
                        onChange={e=>onChange(d,`sondaggio_${site}`,e.target.value===''?null:parseInt(e.target.value))}
                        onKeyDown={e=>handleKey(e,d,site)}/>
                      <button type="button" title={`BOP ${lbl[site]}`}
                        style={{width:10,height:10,borderRadius:'50%',border:'none',cursor:'pointer',
                          flexShrink:0,padding:0,background:bop?'#DC2626':'#CBD5E1',transition:'background .1s'}}
                        onClick={()=>onChange(d,`bop_${site}`,!bop)}/>
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}

          {/* MOBILITÀ */}
          <tr>
            <td style={{...tdLabel,fontSize:9}}>Mob</td>
            {arcata.map(d=>{
              const assente = denti[d]?.assente;
              const mob = get(d,'mobilita');
              if (assente) return <td key={d} style={{background:'#f1f5f9',border:'1px solid #e2e8f0'}}/>;
              if (readOnly) return (
                <td key={d} style={{padding:'1px',border:'1px solid #e2e8f0',textAlign:'center',
                  background:mob>=2?'#FEF08A':'#fff'}}>
                  <span style={{fontSize:11,fontWeight:mob>=2?700:400,color:mob>=2?'#713f12':'#1e293b'}}>
                    {mob!==null?mob:''}
                  </span>
                </td>
              );
              return (
                <td key={d} style={{padding:'1px',border:'1px solid #e2e8f0'}}>
                  <input id={`paro-${d}-mob`} type="number" min="0" max="3"
                    style={{width:38,height:20,textAlign:'center',fontSize:11,
                      background:mob>=2?'#FEF08A':'#fff',border:'none',outline:'none',
                      borderRadius:2,padding:0}}
                    value={mob??''} onFocus={e=>e.target.select()}
                    onChange={e=>onChange(d,'mobilita',e.target.value===''?null:parseInt(e.target.value))}/>
                </td>
              );
            })}
          </tr>

          {/* ASSENTE (solo edit) */}
          {!readOnly && (
            <tr>
              <td style={{...tdLabel,fontSize:9}}>Ass.</td>
              {arcata.map(d=>(
                <td key={d} style={{padding:'2px',border:'1px solid #e2e8f0',textAlign:'center'}}>
                  <input type="checkbox" checked={!!denti[d]?.assente}
                    onChange={e=>onChange(d,'assente',e.target.checked)}
                    style={{width:13,height:13,cursor:'pointer'}}/>
                </td>
              ))}
            </tr>
          )}
          {/* Etichetta ASS in read-only */}
          {readOnly && arcata.some(d=>denti[d]?.assente) && (
            <tr>
              <td style={{...tdLabel,fontSize:9}}>—</td>
              {arcata.map(d=>(
                <td key={d} style={{padding:'1px',border:'1px solid #e2e8f0',textAlign:'center',
                  background:denti[d]?.assente?'#f1f5f9':'transparent'}}>
                  {denti[d]?.assente&&<span style={{fontSize:9,color:'#94a3b8'}}>ASS</span>}
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ─── RIEPILOGO STATISTICO ─────────────────────────────────────────────────────
function ParoRiepilogo({ denti, prevDenti, showCompare }) {
  const st  = paroStats(denti);
  const stp = (showCompare && prevDenti) ? paroStats(prevDenti) : null;
  const delta = (a,b) => { if(!stp||b===null||a===null) return null; const d=parseInt(a)-parseInt(b); return d; };
  const DeltaBadge = ({d,reverse}) => {
    if(d===null||d===undefined) return null;
    const better = reverse ? d<0 : d>0;
    return <span style={{fontSize:11,fontWeight:700,marginLeft:5,color:better?'#DC2626':'#16a34a'}}>{d>0?'+'+d:d}</span>;
  };

  return (
    <div style={{display:'flex',gap:10,flexWrap:'wrap',marginBottom:14}}>
      {[
        { label:'BOP positivo', val:`${st.bopPct}%`, d:delta(st.bopPct,stp?.bopPct), reverse:false, bad:st.bopPct>=30 },
        { label:'Tasche ≥ 4 mm', val:st.tasche4, d:delta(st.tasche4,stp?.tasche4), reverse:false, bad:st.tasche4>0 },
        { label:'Tasche ≥ 6 mm', val:st.tasche6, d:delta(st.tasche6,stp?.tasche6), reverse:false, bad:st.tasche6>0 },
        { label:'Mob ≥ 2', val:st.mob2, d:delta(st.mob2,stp?.mob2), reverse:false, bad:st.mob2>0 },
        { label:'Media sondaggio', val:st.media ? st.media+' mm' : '—', d:null, bad:false },
      ].map(item=>(
        <div key={item.label} style={{
          background:item.bad?'#FEF2F2':'var(--surface2)',
          border:`1px solid ${item.bad?'#FECACA':'var(--border)'}`,
          borderRadius:8, padding:'8px 14px', minWidth:110, textAlign:'center'}}>
          <div style={{fontSize:18,fontWeight:800,color:item.bad?'#DC2626':'var(--ink)'}}>
            {item.val}
            <DeltaBadge d={item.d} reverse={item.reverse}/>
          </div>
          <div style={{fontSize:10,color:'var(--text3)',marginTop:2}}>{item.label}</div>
        </div>
      ))}
    </div>
  );
}

// ─── STAMPA CARTELLA PARODONTALE ──────────────────────────────────────────────
function stampaCartellaParo(cartella, paz) {
  const d = paroRils2denti(cartella.rilevazioni);
  const st = paroStats(d);
  const fmt = (v) => v ? new Date(v.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT') : '—';

  const archHtml = (arcata, isSuperiore) => {
    const lbl = isSuperiore ? {v:'V',pl:'P',m:'M',d:'D'} : {v:'V',pl:'L',m:'M',d:'D'};
    const bg  = (v,bop) => { if(v==null||v==='') return bop?'#fca5a5':'#fff'; const n=parseInt(v); if(bop) return '#fca5a5'; if(n>=6) return '#fecaca'; if(n>=4) return '#fef08a'; return '#fff'; };
    const th = arcata.map(n=>`<th style="width:38px;text-align:center;padding:3px 1px;font-size:10px;background:#f8fafc;border:1px solid #cbd5e1;${d[n]?.assente?'color:#bbb;text-decoration:line-through':''}">${n}</th>`).join('');
    const rows = PARO_SITES.map(site => {
      const tds = arcata.map(n=>{
        if(d[n]?.assente) return `<td style="background:#f1f5f9;border:1px solid #e2e8f0;width:38px"></td>`;
        const v=d[n]?.[`sondaggio_${site}`]; const bop=d[n]?.[`bop_${site}`];
        return `<td style="background:${bg(v,bop)};border:1px solid #e2e8f0;text-align:center;font-size:11px;font-weight:${bop||v>=6?700:400};width:38px">${v!=null?v:''}</td>`;
      }).join('');
      return `<tr><td style="font-size:9px;font-weight:700;color:#64748b;background:#f8fafc;border:1px solid #e2e8f0;padding:2px 4px;white-space:nowrap">${lbl[site]}</td>${tds}</tr>`;
    }).join('');
    const mobRow = arcata.map(n=>{
      if(d[n]?.assente) return `<td style="background:#f1f5f9;border:1px solid #e2e8f0"></td>`;
      const mob=d[n]?.mobilita;
      return `<td style="background:${mob>=2?'#fef08a':'#fff'};border:1px solid #e2e8f0;text-align:center;font-size:11px;font-weight:${mob>=2?700:400}">${mob!=null?mob:''}</td>`;
    }).join('');
    return `<div style="overflow-x:auto;margin-bottom:12px"><table style="border-collapse:collapse;font-size:11px"><thead><tr><th style="width:26px;background:#f8fafc;border:1px solid #cbd5e1"></th>${th}</tr></thead><tbody>${rows}<tr><td style="font-size:9px;font-weight:700;color:#64748b;background:#f8fafc;border:1px solid #e2e8f0;padding:2px 4px">Mob</td>${mobRow}</tr></tbody></table></div>`;
  };

  const html = `<!DOCTYPE html><html lang="it"><head><meta charset="UTF-8">
<title>Cartella Parodontale — ${paz.cognome} ${paz.nome}</title>
<style>body{font-family:Arial,Helvetica,sans-serif;font-size:11px;margin:12mm 14mm;color:#111}
.header{display:flex;justify-content:space-between;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:12px}
.title{font-size:14px;font-weight:800;margin-bottom:2px}
.sub{font-size:10px;color:#555}
.stats{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.stat{background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:5px 10px;text-align:center;min-width:90px}
.stat .v{font-size:15px;font-weight:800}.stat .l{font-size:9px;color:#64748b}
.arch-title{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#475569;margin:8px 0 4px}
.legend{margin-top:14px;font-size:9px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:8px}
@media print{body{margin:8mm}}</style></head><body>
<div class="header">
<div><div class="title">Cartella Parodontale — Sondaggio a 4 Siti</div>
<div class="sub">Paziente: <b>${paz.cognome} ${paz.nome}</b>${paz.cf?' · CF: '+paz.cf:''} · Data nascita: ${paz.data_nascita?new Date(paz.data_nascita).toLocaleDateString('it-IT'):'—'}</div></div>
<div style="text-align:right"><div style="font-size:12px;font-weight:700">Data visita: ${fmt(cartella.data_visita)}</div>
<div class="sub">${cartella.operatore_cognome?'Operatore: Dott. '+cartella.operatore_cognome+' '+cartella.operatore_nome:''}</div></div></div>
<div class="stats">
<div class="stat"><div class="v">${st.bopPct}%</div><div class="l">BOP positivo</div></div>
<div class="stat"><div class="v">${st.tasche4}</div><div class="l">Tasche ≥ 4 mm</div></div>
<div class="stat"><div class="v">${st.tasche6}</div><div class="l">Tasche ≥ 6 mm</div></div>
<div class="stat"><div class="v">${st.mob2}</div><div class="l">Mob ≥ 2</div></div>
${st.media?`<div class="stat"><div class="v">${st.media} mm</div><div class="l">Media sondaggio</div></div>`:''}
</div>
<div class="arch-title">Arcata superiore (18→11 | 21→28)</div>
${archHtml(ARCATA_SUP,true)}
<div class="arch-title">Arcata inferiore (48→41 | 31→38)</div>
${archHtml(ARCATA_INF,false)}
${cartella.note?`<div style="margin-top:10px;font-size:10px"><b>Note:</b> ${cartella.note}</div>`:''}
<div class="legend">Legenda sondaggio: bianco ≤ 3 mm · giallo 4-5 mm · rosso ≥ 6 mm · rosso scuro = BOP positivo &nbsp;|&nbsp; Mob: mobilità dentale (0-3) · giallo ≥ 2</div>
<script>window.addEventListener('load',()=>{window.print();})</script>
</body></html>`;

  const w = window.open('','_blank','width=960,height=1100');
  if (!w) { alert('Abilita i popup per stampare'); return; }
  w.document.write(html);
  w.document.close();
}

// ─── SEZIONE PRINCIPALE: CartellaParodontaleSection ───────────────────────────
function CartellaParodontaleSection({ pazienteId, paz }) {
  const oggi = new Date().toISOString().slice(0,10);
  const [cartelle, setCartelle]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [mode, setMode]               = useState('list');   // list|view|new|edit
  const [current, setCurrent]         = useState(null);     // oggetto completo cartella aperta
  const [prevDenti, setPrevDenti]     = useState(null);     // denti della cartella precedente
  const [showCompare, setShowCompare] = useState(false);
  const [denti, setDenti]             = useState({});       // stato edit
  const [headerForm, setHeaderForm]   = useState({ operatore_id:'', data_visita:oggi, note:'' });
  const [medici, setMedici]           = useState([]);
  const [saving, setSaving]           = useState(false);

  useEffect(() => {
    carica();
    apiFetch('/api/operatori').then(r=>r.json()).then(d=>setMedici(Array.isArray(d)?d:[]));
  }, []);

  const carica = async () => {
    setLoading(true);
    const r = await apiFetch(`/api/parodontale?paziente_id=${pazienteId}`);
    const d = await r.json();
    setCartelle(Array.isArray(d)?d:[]);
    setLoading(false);
  };

  const apriCartella = async (id) => {
    const r = await apiFetch(`/api/parodontale/${id}`);
    const d = await r.json();
    setCurrent(d);
    setMode('view');
    setShowCompare(false);
    // Carica la precedente per il confronto
    const idx = cartelle.findIndex(c=>c.id===id);
    if (idx < cartelle.length-1) {
      const prev = await apiFetch(`/api/parodontale/${cartelle[idx+1].id}`).then(r=>r.json());
      setPrevDenti(paroRils2denti(prev.rilevazioni));
    } else {
      setPrevDenti(null);
    }
  };

  const avviaNuova = () => {
    setHeaderForm({ operatore_id:'', data_visita:oggi, note:'' });
    setDenti(paroRils2denti([]));
    setCurrent(null);
    setMode('new');
  };

  const avviaModifica = () => {
    setHeaderForm({ operatore_id: current.operatore_id||'', data_visita: current.data_visita?.slice(0,10)||oggi, note: current.note||'' });
    setDenti(paroRils2denti(current.rilevazioni));
    setMode('edit');
  };

  const salva = async () => {
    setSaving(true);
    const body = { paziente_id:pazienteId, ...headerForm, rilevazioni: paroDenti2rils(denti) };
    const url   = mode==='new' ? '/api/parodontale' : `/api/parodontale/${current.id}`;
    const method = mode==='new' ? 'POST' : 'PUT';
    const r = await apiFetch(url, { method, body:JSON.stringify(body) });
    if (r.ok) {
      const saved = await r.json();
      await carica();
      await apriCartella(saved.id);
    }
    setSaving(false);
  };

  const elimina = async (id) => {
    if (!window.confirm('Archiviare questa cartella? Il record sarà nascosto ma conservato.')) return;
    await apiFetch(`/api/parodontale/${id}`, { method:'DELETE' });
    await carica();
    if (mode!=='list') setMode('list');
  };

  const updateDente = (dente, field, value) => {
    setDenti(prev => ({ ...prev, [dente]: { ...(prev[dente]||paroDentInit()), [field]:value } }));
  };

  const viewDenti = current ? paroRils2denti(current.rilevazioni) : {};

  // ── LISTA ─────────────────────────────────────────────────────────────────
  if (mode === 'list') {
    return (
      <div>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Cartella parodontale</span>
            <button className="btn btn-sm btn-primary" onClick={avviaNuova}>
              <I n="plus" s={12}/> Nuova rilevazione
            </button>
          </div>
          <div className="card-body" style={{padding:0}}>
            {loading ? <div className="empty">Caricamento…</div>
            : cartelle.length===0 ? <div className="empty">Nessuna rilevazione registrata</div>
            : (
              <div className="table-wrap">
              <table>
                <thead><tr>
                  <th>Data</th><th>Operatore</th><th style={{textAlign:'center'}}>BOP%</th>
                  <th style={{textAlign:'center'}}>Tasche ≥4</th><th style={{textAlign:'center'}}>Tasche ≥6</th>
                  <th style={{textAlign:'center'}}>Mob ≥2</th><th></th>
                </tr></thead>
                <tbody>
                  {cartelle.map(c=>(
                    <tr key={c.id} className="clickable" onClick={()=>apriCartella(c.id)}>
                      <td style={{fontWeight:700}}>{c.data_visita ? new Date(c.data_visita.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT') : '—'}</td>
                      <td style={{fontSize:12}} data-label="Operatore">{c.operatore_cognome ? `Dott. ${c.operatore_cognome} ${c.operatore_nome}` : <span style={{color:'var(--text3)'}}>—</span>}</td>
                      <td style={{textAlign:'center'}} data-label="BOP%">
                        <span style={{fontWeight:700,color:c.bop_percent>=30?'#DC2626':'inherit'}}>{c.bop_percent!=null?c.bop_percent+'%':'—'}</span>
                      </td>
                      <td style={{textAlign:'center',color:c.tasche4>0?'#D97706':'inherit'}} data-label="Tasche ≥4">{c.tasche4||0}</td>
                      <td style={{textAlign:'center',color:c.tasche6>0?'#DC2626':'inherit',fontWeight:c.tasche6>0?700:400}} data-label="Tasche ≥6">{c.tasche6||0}</td>
                      <td style={{textAlign:'center',color:c.mob2>0?'#D97706':'inherit'}} data-label="Mob ≥2">{c.mob2||0}</td>
                      <td onClick={e=>e.stopPropagation()}>
                        <div className="flex gap2">
                          <button className="btn btn-sm btn-secondary" style={{padding:'2px 7px'}} title="Stampa"
                            onClick={async ()=>{ const d=await apiFetch(`/api/parodontale/${c.id}`).then(r=>r.json()); stampaCartellaParo(d,paz); }}>
                            <I n="printer" s={12}/>
                          </button>
                          <button className="btn btn-sm btn-secondary" style={{padding:'2px 7px',color:'#DC2626'}} title="Archivia"
                            onClick={()=>elimina(c.id)}>
                            <I n="trash" s={12}/>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── FORM NUOVO / MODIFICA ─────────────────────────────────────────────────
  if (mode==='new' || mode==='edit') {
    const st = paroStats(denti);
    return (
      <div>
        {/* Testata form */}
        <div className="card" style={{marginBottom:12}}>
          <div className="card-header">
            <span className="card-title">{mode==='new' ? 'Nuova rilevazione parodontale' : `Modifica rilevazione — ${current?.data_visita ? new Date(current.data_visita.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT') : ''}`}</span>
            <div className="flex gap2">
              <button className="btn btn-sm btn-secondary" onClick={()=>mode==='new'?setMode('list'):setMode('view')}>Annulla</button>
              <button className="btn btn-sm btn-primary" onClick={salva} disabled={saving}>
                <I n="check" s={12}/> {saving?'Salvo…':'Salva rilevazione'}
              </button>
            </div>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Data visita</label>
                <input type="date" className="form-input" style={{maxWidth:180}} value={headerForm.data_visita}
                  onChange={e=>setHeaderForm(f=>({...f,data_visita:e.target.value}))}/>
              </div>
              <div className="form-group">
                <label className="form-label">Operatore</label>
                <select className="form-input" value={headerForm.operatore_id}
                  onChange={e=>setHeaderForm(f=>({...f,operatore_id:e.target.value}))}>
                  <option value="">— Non specificato —</option>
                  {medici.map(m=><option key={m.id} value={m.id}>Dott. {m.cognome} {m.nome}</option>)}
                </select>
              </div>
              <div className="form-group" style={{flex:2}}>
                <label className="form-label">Note</label>
                <input className="form-input" value={headerForm.note}
                  onChange={e=>setHeaderForm(f=>({...f,note:e.target.value}))} placeholder="Note cliniche…"/>
              </div>
            </div>
          </div>
        </div>

        {/* Riepilogo in tempo reale */}
        <ParoRiepilogo denti={denti}/>

        {/* Legenda */}
        <div style={{display:'flex',gap:10,flexWrap:'wrap',marginBottom:10,fontSize:11,alignItems:'center'}}>
          <span style={{fontWeight:700,color:'var(--text3)'}}>Legenda:</span>
          {[['#FEF08A','≥ 4 mm'],['#FECACA','≥ 6 mm'],['#FCA5A5','BOP+'],['#FEF08A','Mob ≥ 2 (riga mob)']].map(([c,l])=>(
            <span key={l} style={{display:'flex',alignItems:'center',gap:4}}>
              <span style={{width:14,height:14,borderRadius:3,background:c,border:'1px solid #ccc',display:'inline-block'}}/>
              <span>{l}</span>
            </span>
          ))}
          <span style={{color:'var(--text3)',marginLeft:4}}>• Pallino rosso = toggling BOP · Tab/↵ avanza di cella</span>
        </div>

        <div className="card" style={{marginBottom:8}}>
          <div className="card-header" style={{paddingBottom:6}}>
            <span style={{fontSize:12,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1}}>Arcata Superiore</span>
          </div>
          <div className="card-body">
            <ParoArch arcata={ARCATA_SUP} isSuperiore={true} denti={denti} onChange={updateDente}/>
          </div>
        </div>
        <div className="card">
          <div className="card-header" style={{paddingBottom:6}}>
            <span style={{fontSize:12,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1}}>Arcata Inferiore</span>
          </div>
          <div className="card-body">
            <ParoArch arcata={ARCATA_INF} isSuperiore={false} denti={denti} onChange={updateDente}/>
          </div>
        </div>
      </div>
    );
  }

  // ── VIEW ──────────────────────────────────────────────────────────────────
  if (mode==='view' && current) {
    const fmtD = d => d ? new Date(d.slice(0,10)+'T12:00:00').toLocaleDateString('it-IT') : '—';
    return (
      <div>
        <div className="card" style={{marginBottom:12}}>
          <div className="card-header">
            <div>
              <span className="card-title">Rilevazione del {fmtD(current.data_visita)}</span>
              {current.operatore_cognome && (
                <div style={{fontSize:11,color:'var(--text3)',marginTop:2}}>Dott. {current.operatore_cognome} {current.operatore_nome}</div>
              )}
            </div>
            <div className="flex gap2" style={{flexWrap:'wrap'}}>
              <button className="btn btn-sm btn-secondary" onClick={()=>setMode('list')}>← Lista</button>
              {prevDenti && (
                <button className="btn btn-sm btn-secondary"
                  style={{background:showCompare?'#EDE9FE':'',color:showCompare?'#7C3AED':''}}
                  onClick={()=>setShowCompare(v=>!v)}>
                  {showCompare ? '◼ Nascondi confronto' : '◻ Confronta con precedente'}
                </button>
              )}
              <button className="btn btn-sm btn-secondary" onClick={()=>stampaCartellaParo(current,paz)}>
                <I n="printer" s={12}/> Stampa
              </button>
              <button className="btn btn-sm btn-primary" onClick={avviaModifica}>
                <I n="edit" s={12}/> Modifica
              </button>
            </div>
          </div>
          {current.note && (
            <div style={{padding:'6px 16px 10px',fontSize:12,color:'var(--text3)'}}>Note: {current.note}</div>
          )}
        </div>

        {showCompare && (
          <div style={{padding:'6px 12px',background:'#EDE9FE',borderRadius:8,marginBottom:12,fontSize:12,color:'#5B21B6'}}>
            <strong>Confronto attivo:</strong> Verde ↓ = migliorato · Rosso ↑ = peggiorato rispetto alla rilevazione precedente
          </div>
        )}

        <ParoRiepilogo denti={viewDenti} prevDenti={prevDenti} showCompare={showCompare}/>

        <div style={{display:'flex',gap:10,flexWrap:'wrap',marginBottom:10,fontSize:11,alignItems:'center'}}>
          {[['#FEF08A','≥ 4 mm'],['#FECACA','≥ 6 mm'],['#FCA5A5','BOP+']].map(([c,l])=>(
            <span key={l} style={{display:'flex',alignItems:'center',gap:4}}>
              <span style={{width:14,height:14,borderRadius:3,background:c,border:'1px solid #ccc',display:'inline-block'}}/>
              {l}
            </span>
          ))}
        </div>

        <div className="card" style={{marginBottom:8}}>
          <div className="card-header" style={{paddingBottom:6}}>
            <span style={{fontSize:12,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1}}>Arcata Superiore</span>
          </div>
          <div className="card-body">
            <ParoArch arcata={ARCATA_SUP} isSuperiore={true} denti={viewDenti} dentiPrev={prevDenti} showCompare={showCompare}/>
          </div>
        </div>
        <div className="card">
          <div className="card-header" style={{paddingBottom:6}}>
            <span style={{fontSize:12,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1}}>Arcata Inferiore</span>
          </div>
          <div className="card-body">
            <ParoArch arcata={ARCATA_INF} isSuperiore={false} denti={viewDenti} dentiPrev={prevDenti} showCompare={showCompare}/>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ANAGRAFICA LABORATORI
// ═══════════════════════════════════════════════════════════════════════════════
const LAB_CAMPI = [
  { k:'ragione_sociale', l:'Ragione sociale *', required:true },
  { k:'indirizzo',       l:'Indirizzo' },
  { k:'comune',          l:'Comune' },
  { k:'cap',             l:'CAP',        small:true },
  { k:'provincia',       l:'Prov.',       small:true },
  { k:'telefono',        l:'Telefono' },
  { k:'cf_piva',         l:'C.F. / P.IVA' },
  { k:'reg_min_salute',  l:'N° Reg. Min. Salute' },
  { k:'ri',              l:'R.I.' },
  { k:'rea',             l:'REA' },
  { k:'note',            l:'Note', textarea:true },
];
const LAB_FORM0 = { ragione_sociale:'', indirizzo:'', comune:'', cap:'', provincia:'', telefono:'', cf_piva:'', reg_min_salute:'', ri:'', rea:'', note:'' };

function LaboratoriAdminPage() {
  const [lista, setLista]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showForm, setShowForm]   = useState(false);
  const [editId, setEditId]       = useState(null);
  const [form, setForm]           = useState(LAB_FORM0);
  const [saving, setSaving]       = useState(false);
  const [err, setErr]             = useState('');
  const [mostraInattivi, setMostraInattivi] = useState(false);

  const carica = async () => {
    setLoading(true);
    const r = await apiFetch('/api/laboratori?tutti=1');
    const d = await r.json();
    setLista(Array.isArray(d) ? d : []);
    setLoading(false);
  };

  useEffect(() => { carica(); }, []);

  const apriNuovo = () => {
    setEditId(null); setForm(LAB_FORM0); setErr(''); setShowForm(true);
  };

  const apriModifica = (lab) => {
    setEditId(lab.id);
    setForm({ ragione_sociale:lab.ragione_sociale||'', indirizzo:lab.indirizzo||'', comune:lab.comune||'', cap:lab.cap||'', provincia:lab.provincia||'', telefono:lab.telefono||'', cf_piva:lab.cf_piva||'', reg_min_salute:lab.reg_min_salute||'', ri:lab.ri||'', rea:lab.rea||'', note:lab.note||'' });
    setErr(''); setShowForm(true);
  };

  const salva = async () => {
    if (!form.ragione_sociale.trim()) { setErr('Ragione sociale obbligatoria'); return; }
    setSaving(true); setErr('');
    const url    = editId ? `/api/laboratori/${editId}` : '/api/laboratori';
    const method = editId ? 'PUT' : 'POST';
    const r = await apiFetch(url, { method, body: JSON.stringify(form) });
    if (r.ok) { setShowForm(false); carica(); }
    else { const d = await r.json().catch(()=>({})); setErr(d.error||'Errore'); }
    setSaving(false);
  };

  const disattiva = async (lab) => {
    if (!window.confirm(`Disattivare "${lab.ragione_sociale}"?\nNon apparirà più nel selettore delle prescrizioni, ma le prescrizioni esistenti restano collegate.`)) return;
    await apiFetch(`/api/laboratori/${lab.id}`, { method:'DELETE' });
    carica();
  };

  const riattiva = async (lab) => {
    await apiFetch(`/api/laboratori/${lab.id}`, { method:'PUT', body:JSON.stringify({...lab, attivo:true}) });
    carica();
  };

  const visibili = mostraInattivi ? lista : lista.filter(l=>l.attivo);

  return (
    <div className="page">
      <div className="flex fac gap2 mb4" style={{justifyContent:'space-between'}}>
        <div className="flex fac gap2">
          <label style={{display:'flex',alignItems:'center',gap:6,fontSize:13,cursor:'pointer'}}>
            <input type="checkbox" checked={mostraInattivi} onChange={e=>setMostraInattivi(e.target.checked)}/>
            Mostra anche disattivati
          </label>
        </div>
        <button className="btn btn-primary" onClick={apriNuovo}><I n="plus" s={13}/> Nuovo laboratorio</button>
      </div>

      {loading ? (
        <div className="card"><div className="empty">Caricamento…</div></div>
      ) : visibili.length === 0 ? (
        <div className="card"><div className="empty">Nessun laboratorio. Clicca "Nuovo laboratorio" per aggiungerne uno.</div></div>
      ) : (
        <div className="card">
          <div className="card-body" style={{padding:0}}>
            <div className="table-wrap">
            <table>
              <thead><tr>
                <th>Ragione sociale</th><th>Comune</th><th>Telefono</th>
                <th>C.F. / P.IVA</th><th>Reg. Min. Salute</th><th>Stato</th><th></th>
              </tr></thead>
              <tbody>
                {visibili.map(lab=>(
                  <tr key={lab.id} style={{opacity:lab.attivo?1:.5}}>
                    <td style={{fontWeight:700}}>{lab.ragione_sociale}</td>
                    <td style={{fontSize:12}} data-label="Comune">{[lab.comune, lab.provincia?'('+lab.provincia+')':null].filter(Boolean).join(' ')||'—'}</td>
                    <td style={{fontSize:12}} data-label="Telefono">{lab.telefono||'—'}</td>
                    <td style={{fontSize:12}} data-label="C.F. / P.IVA">{lab.cf_piva||'—'}</td>
                    <td style={{fontSize:12}} data-label="Reg. Min. Salute">{lab.reg_min_salute||'—'}</td>
                    <td data-label="Stato">
                      {lab.attivo
                        ? <span className="badge bg-green">Attivo</span>
                        : <span className="badge" style={{background:'#F1F5F9',color:'#64748B'}}>Disattivo</span>}
                    </td>
                    <td>
                      <div className="flex gap2">
                        <button className="btn btn-sm btn-secondary" onClick={()=>apriModifica(lab)}><I n="edit" s={12}/></button>
                        {lab.attivo
                          ? <button className="btn btn-sm btn-secondary" style={{color:'#DC2626'}} title="Disattiva" onClick={()=>disattiva(lab)}><I n="trash" s={12}/></button>
                          : <button className="btn btn-sm btn-secondary" style={{color:'#16a34a'}} title="Riattiva" onClick={()=>riattiva(lab)}>↺</button>
                        }
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL FORM */}
      {showForm && (
        <div className="overlay">
          <div className="modal" style={{maxWidth:560}}>
            <div className="modal-header">
              <div className="modal-title">{editId ? 'Modifica laboratorio' : 'Nuovo laboratorio'}</div>
              <button className="btn btn-ghost btn-icon" onClick={()=>setShowForm(false)}><I n="x"/></button>
            </div>
            <div className="modal-body">
              <div className="form-row mb3">
                <div className="form-group" style={{flex:2}}>
                  <label className="form-label">Ragione sociale *</label>
                  <input className="form-input" value={form.ragione_sociale} onChange={e=>setForm(f=>({...f,ragione_sociale:e.target.value}))} placeholder="es. Lab. Odontotecnico Rossi"/>
                </div>
              </div>
              <div className="form-row mb3">
                <div className="form-group" style={{flex:3}}>
                  <label className="form-label">Indirizzo</label>
                  <input className="form-input" value={form.indirizzo} onChange={e=>setForm(f=>({...f,indirizzo:e.target.value}))}/>
                </div>
              </div>
              <div className="form-row mb3">
                <div className="form-group" style={{flex:3}}>
                  <label className="form-label">Comune</label>
                  <input className="form-input" value={form.comune} onChange={e=>setForm(f=>({...f,comune:e.target.value}))}/>
                </div>
                <div className="form-group" style={{flex:1}}>
                  <label className="form-label">CAP</label>
                  <input className="form-input" value={form.cap} onChange={e=>setForm(f=>({...f,cap:e.target.value}))} maxLength={5}/>
                </div>
                <div className="form-group" style={{flex:1}}>
                  <label className="form-label">Prov.</label>
                  <input className="form-input" value={form.provincia} onChange={e=>setForm(f=>({...f,provincia:e.target.value.toUpperCase()}))} maxLength={2}/>
                </div>
              </div>
              <div className="form-row mb3">
                <div className="form-group">
                  <label className="form-label">Telefono</label>
                  <input className="form-input" value={form.telefono} onChange={e=>setForm(f=>({...f,telefono:e.target.value}))}/>
                </div>
                <div className="form-group">
                  <label className="form-label">C.F. / P.IVA</label>
                  <input className="form-input" value={form.cf_piva} onChange={e=>setForm(f=>({...f,cf_piva:e.target.value}))}/>
                </div>
              </div>
              <div className="form-row mb3">
                <div className="form-group">
                  <label className="form-label">N° Reg. Min. Salute</label>
                  <input className="form-input" value={form.reg_min_salute} onChange={e=>setForm(f=>({...f,reg_min_salute:e.target.value}))} placeholder="obbligatorio per D.Lgs. 46/97"/>
                </div>
                <div className="form-group">
                  <label className="form-label">R.I.</label>
                  <input className="form-input" value={form.ri} onChange={e=>setForm(f=>({...f,ri:e.target.value}))}/>
                </div>
                <div className="form-group">
                  <label className="form-label">REA</label>
                  <input className="form-input" value={form.rea} onChange={e=>setForm(f=>({...f,rea:e.target.value}))}/>
                </div>
              </div>
              <div className="form-group mb2">
                <label className="form-label">Note</label>
                <textarea className="form-input" rows={2} value={form.note} onChange={e=>setForm(f=>({...f,note:e.target.value}))} placeholder="Referente, specializzazioni, orari…"/>
              </div>
              {err && <div className="alert alert-error">{err}</div>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={()=>setShowForm(false)}>Annulla</button>
              <button className="btn btn-primary" onClick={salva} disabled={saving}>
                {saving ? 'Salvo…' : (editId ? 'Salva modifiche' : 'Crea laboratorio')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
