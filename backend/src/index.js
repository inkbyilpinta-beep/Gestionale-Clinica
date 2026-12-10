const _dotenvResult = require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
if (_dotenvResult.error) {
  console.error('[STARTUP] ✗ .env non trovato:', _dotenvResult.error.message);
} else {
  const _missing = ['DB_PASSWORD','DB_USER','DB_NAME','DB_HOST','JWT_SECRET'].filter(k => !process.env[k]);
  if (_missing.length) console.error('[STARTUP] ✗ Variabili mancanti nel .env:', _missing.join(', '));
}
const express   = require('express');
const cors      = require('cors');
const helmet    = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { WebSocketServer } = require('ws');
const http      = require('http');

const { pool }  = require('./db');
const { setupCronJobs } = require('./cron/jobs');
const { registerWsClient, removeWsClient } = require('./services/notify');

// Routes
const authRoutes          = require('./routes/auth');
const pazientiRoutes      = require('./routes/pazienti');
const pianiRoutes         = require('./routes/piani');
const preventiviRoutes    = require('./routes/preventivi');
const pacchettiRoutes     = require('./routes/pacchetti');
const appuntamentiRoutes  = require('./routes/appuntamenti');
const recallRoutes        = require('./routes/recall');
const operatoriRoutes     = require('./routes/operatori');
const presenzeRoutes      = require('./routes/presenze');
const prestazioniRoutes   = require('./routes/prestazioni');
const riunitiRoutes        = require('./routes/riuniti');
const odontogrammaRoutes   = require('./routes/odontogramma');
const settingsRoutes       = require('./routes/settings');
const ricetteRoutes        = require('./routes/ricette');
const prescTemplateRoutes  = require('./routes/prescrizioni_template');
const pianiStepRoutes      = require('./routes/piani_step');
const listinoSeduteRoutes  = require('./routes/listino_sedute');
const prescrizioniOdontoRoutes = require('./routes/prescrizioni_odonto');
const parodontaleRoutes    = require('./routes/parodontale');
const laboratoriRoutes     = require('./routes/laboratori');
const webhookRoutes        = require('./routes/webhook');
const comunicazioniRoutes  = require('./routes/comunicazioni');
const consensiTemplateRoutes = require('./routes/consensi_template');
const consensiEmessiRoutes   = require('./routes/consensi_emessi');
const listaAttesaRoutes      = require('./routes/lista_attesa');
const internoRoutes          = require('./routes/interno');
const segreteriaRoutes       = require('./routes/segreteria');

const app = express();
const server = http.createServer(app);

// Nginx è il proxy davanti — Express legge il vero IP da X-Forwarded-For
app.set('trust proxy', 1);

// ── MIDDLEWARE ─────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression());
app.use(cors({
  origin: process.env.DOMAIN || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({
  limit: '10mb',
  verify: (req, res, buf) => { req.rawBody = buf; }, // serve alla verifica firma HMAC del webhook OpenWA
}));

// Rate limiting — 1000 req/15 min per IP reale (non per proxy)
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 1000, message: { error: 'Troppe richieste' } });
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: { error: 'Troppi tentativi di login' } });
app.use('/api/', limiter);
app.use('/api/auth/login', loginLimiter);

// ── ROUTES ─────────────────────────────────────────────────
app.use('/api/auth',         authRoutes);
app.use('/api/pazienti',     pazientiRoutes);
app.use('/api/piani',        pianiRoutes);
app.use('/api/preventivi',   preventiviRoutes);
app.use('/api/pacchetti',    pacchettiRoutes);
app.use('/api/appuntamenti', appuntamentiRoutes);
app.use('/api/recall',       recallRoutes);
app.use('/api/operatori',    operatoriRoutes);
app.use('/api/presenze',     presenzeRoutes);
app.use('/api/prestazioni',  prestazioniRoutes);
app.use('/api/riuniti',       riunitiRoutes);
app.use('/api/odontogramma', odontogrammaRoutes);
app.use('/api/settings',              settingsRoutes);
app.use('/api/ricette',               ricetteRoutes);
app.use('/api/prescrizioni-template', prescTemplateRoutes);
app.use('/api/piani-step',           pianiStepRoutes);
app.use('/api/listino-sedute',       listinoSeduteRoutes);
app.use('/api/prescrizioni-odonto',  prescrizioniOdontoRoutes);
app.use('/api/parodontale',          parodontaleRoutes);
app.use('/api/laboratori',           laboratoriRoutes);
app.use('/api/webhook', webhookRoutes);
app.use('/api/comunicazioni', comunicazioniRoutes);
app.use('/api/consensi-template', consensiTemplateRoutes);
app.use('/api/consensi-emessi',   consensiEmessiRoutes);
app.use('/api/lista-attesa',      listaAttesaRoutes);
app.use('/api/interno',           internoRoutes);
app.use('/api/segreteria',        segreteriaRoutes); // solo da 127.0.0.1 + SEGRETERIA_TOKEN (chat segretario via sardent)

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// 404
app.use((req, res) => res.status(404).json({ error: 'Endpoint non trovato' }));

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Errore interno del server' });
});

// ── WEBSOCKET (L2 notifiche real-time) ─────────────────────
const wss = new WebSocketServer({ server, path: '/ws' });
const jwt = require('jsonwebtoken');

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const token = url.searchParams.get('token');
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    registerWsClient(decoded.id, ws);
    ws.on('close', () => removeWsClient(decoded.id));
    ws.send(JSON.stringify({ tipo: 'connected', messaggio: 'WebSocket connesso' }));
  } catch { ws.close(1008, 'Token non valido'); }
});

// ── AVVIO ──────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;
server.listen(PORT, async () => {
  console.log(`\n🦷 Gestionale Clinica — Backend avviato su porta ${PORT}`);
  console.log(`   Ambiente: ${process.env.NODE_ENV || 'development'}`);
  try {
    await pool.query('SELECT 1');
    console.log('   PostgreSQL: ✓ connesso');
  } catch (err) {
    console.error('   PostgreSQL: ✗ errore connessione', err.message);
  }
  setupCronJobs();
  console.log('   Cron jobs: ✓ attivi\n');
});

module.exports = { app, server };
