require('dotenv').config();
const path = require('node:path');
const express = require('express');
const cors = require('cors');

const { initSchema, dbPath } = require('./config/db');
const { runSeed } = require('./scripts/seed');
const authRoutes = require('./routes/auth');
const complaintRoutes = require('./routes/complaints');
const resourceRoutes = require('./routes/resources');

// Initialize schema and seed realistic sample records on first run
initSchema();
runSeed({ forceLog: false });

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3000;

// Basic security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

// API Routes
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'CivicFix API', database: path.basename(dbPath) });
});

app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/resources', resourceRoutes);

// 404 handler for unknown API endpoints
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Static frontend hosting
app.use(express.static(path.join(__dirname, 'public')));

// Friendly clean routes for HTML pages
const pages = ['login', 'register', 'submit', 'dashboard', 'resources'];
for (const page of pages) {
  app.get(`/${page}`, (_req, res) => {
    res.sendFile(path.join(__dirname, 'public', `${page}.html`));
  });
}

// Fallback to homepage for unknown browser routes
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err.message);
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

app.listen(PORT, () => {
  console.log(`CivicFix server running at http://localhost:${PORT}`);
});

