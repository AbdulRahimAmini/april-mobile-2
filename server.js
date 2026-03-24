const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ── Data file path (persistent on Render disk, or local) ──
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'db.json');
const LOGO_FILE = process.env.LOGO_FILE || path.join(__dirname, 'logo.b64');

// In-memory cache for speed
let dbCache = null;
let logoCache = null;
let lastSaved = null;

function loadFromFile() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      dbCache = JSON.parse(raw);
    }
  } catch (e) { console.error('Load error:', e.message); }
  try {
    if (fs.existsSync(LOGO_FILE)) {
      logoCache = fs.readFileSync(LOGO_FILE, 'utf8');
    }
  } catch (e) {}
}
loadFromFile();

// ── API: GET database ──
app.get('/api/db', (req, res) => {
  res.json({ ok: true, data: dbCache, lastSaved });
});

// ── API: POST (save) database ──
app.post('/api/db', (req, res) => {
  try {
    dbCache = req.body.data;
    lastSaved = new Date().toISOString();
    // Write to file asynchronously
    fs.writeFile(DATA_FILE, JSON.stringify(dbCache), 'utf8', err => {
      if (err) console.error('Write error:', err.message);
    });
    res.json({ ok: true, lastSaved });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// ── API: GET logo ──
app.get('/api/logo', (req, res) => {
  res.json({ ok: true, logo: logoCache || '' });
});

// ── API: POST logo ──
app.post('/api/logo', (req, res) => {
  try {
    logoCache = req.body.logo || '';
    fs.writeFile(LOGO_FILE, logoCache, 'utf8', () => {});
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// ── API: Health check ──
app.get('/api/health', (req, res) => {
  res.json({ ok: true, lastSaved, records: dbCache ? Object.keys(dbCache).length : 0 });
});

// All other routes serve the app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Orphan Prosperity running on port ${PORT}`);
  console.log(`Data file: ${DATA_FILE}`);
});
