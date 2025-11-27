require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
// Initialize i18n (if available)
try { require('./i18n'); } catch (err) { /* ignore if i18n is not installed/available */ }

const DATA_FILE = path.join(__dirname, 'data.json');

function readData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to read data.json', err);
    return null;
  }
}

function writeData(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write data.json', err);
  }
}

const app = express();
const port = process.env.PORT || 3000;
app.use(cors());
app.use(express.json());

// --- Simple user store (demo) ---
// In a real app, use a DB + hashed passwords + salt
const demoUsers = [
  // password: "password"
  { username: 'demo', passwordHash: bcrypt.hashSync('password', 8) }
];

const JWT_SECRET = process.env.JWT_SECRET || 'dev-jwt-secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function jwtMiddleware(req, res, next) {
  const auth = req.get('authorization') || '';
  const [scheme, token] = auth.split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// API endpoints
app.get('/api/overview', (req, res) => {
  const data = readData();
  if (!data) return res.status(500).json({ error: 'Data unavailable' });
  res.json(data.overview);
});

app.get('/api/sensor/latest', (req, res) => {
  const data = readData();
  if (!data) return res.status(500).json({ error: 'Data unavailable' });
  res.json(data.sensor.latest);
});

// NOTE: protected /api/sensor/simulate implemented below with jwtMiddleware

// protect device commands and sensor simulate with JWT middleware
app.post('/api/sensor/simulate', jwtMiddleware, (req, res) => {
  const { mode, value } = req.body || {};
  const data = readData();
  if (!data) return res.status(500).json({ error: 'Data unavailable' });

  // Update latest sensor value
  data.sensor.latest.value = value;
  data.overview.latestSensorValue = `${value} °C`;
  data.overview.currentMode = mode === 'real' ? 'Real Sensor' : 'Simulation';
  data.overview.currentModeTh = mode === 'real' ? 'จริง' : 'โหมดจำลอง';

  // Simple automation rules: if value > 30 -> Device A ON; if < 25 -> Device A & B OFF
  if (value > 30) {
    data.devices = data.devices.map((d) => d.id === 'A' ? { ...d, status: 'ON' } : d);
    data.logs.push({ id: data.logs.length + 1, time: new Date().toISOString(), device: 'A', command: 'ON', user: 'system' });
  } else if (value < 25) {
    data.devices = data.devices.map((d) => {
      if (d.id === 'A' || d.id === 'B') return { ...d, status: 'OFF' };
      return d;
    });
    data.logs.push({ id: data.logs.length + 1, time: new Date().toISOString(), device: 'A', command: 'OFF', user: 'system' });
    data.logs.push({ id: data.logs.length + 1, time: new Date().toISOString(), device: 'B', command: 'OFF', user: 'system' });
  }

  // Save and return updated overview
  writeData(data);
  res.json({ ok: true, overview: data.overview, devices: data.devices });
});

app.post('/api/device/:id/command', jwtMiddleware, (req, res) => {
  const { id } = req.params;
  const { command, user = 'api_user' } = req.body || {};
  const data = readData();
  if (!data) return res.status(500).json({ error: 'Data unavailable' });

  const exists = data.devices.find((d) => d.id === id);
  if (!exists) return res.status(404).json({ error: 'Device not found' });

  const newStatus = command === 'on' ? 'ON' : 'OFF';
  data.devices = data.devices.map((d) => d.id === id ? { ...d, status: newStatus } : d);
  data.logs.push({ id: data.logs.length + 1, time: new Date().toISOString(), device: `Device ${id}`, command: newStatus, user });
  writeData(data);
  res.json({ ok: true, devices: data.devices });
});

// --- Authentication endpoints ---
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'username and password required' });
  const user = demoUsers.find(u => u.username === username);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const ok = bcrypt.compareSync(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
  const token = generateToken({ sub: username });
  res.json({ token, expiresIn: JWT_EXPIRES_IN });
});

app.get('/api/logs', (req, res) => {
  const data = readData();
  if (!data) return res.status(500).json({ error: 'Data unavailable' });
  res.json(data.logs);
});

app.get('/api/devices', (req, res) => {
  const data = readData();
  if (!data) return res.status(500).json({ error: 'Data unavailable' });
  res.json(data.devices);
});

app.listen(port, () => console.log(`Backend listening at http://localhost:${port}`));
