/* ============================================================
 * server.js — CartPilot Express server
 * ============================================================ */

'use strict';

require('dotenv').config();

const express = require('express');
const path    = require('path');

const chatRouter = require('./routes/chat');

const app  = express();
const PORT = process.env.PORT || 3000;

/* ── Middleware ─────────────────────────────────────────────────────────── */
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

/* ── Static assets ──────────────────────────────────────────────────────── */
app.use(express.static(path.join(__dirname, '../public')));

/* ── API routes ─────────────────────────────────────────────────────────── */
app.use('/api/chat', chatRouter);

/* ── Fallback: serve index.html for any unmatched GET ───────────────────── */
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

/* ── Start ──────────────────────────────────────────────────────────────── */
app.listen(PORT, () => {
  console.log(`\n  🛒  CartPilot running at http://localhost:${PORT}\n`);
});
