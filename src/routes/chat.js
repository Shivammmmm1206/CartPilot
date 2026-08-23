'use strict';

const express = require('express');
const router  = express.Router();
const path    = require('path');
const catalog = require(path.join(__dirname, '../data/catalog.json'));

// POST /api/chat
router.post('/', async (req, res) => {
  const { message } = req.body;

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'message is required' });
  }

  const audit = [];

  try {

    // TODO Step 1 — Parse intent with Groq LLM
    audit.push('Step 1: (TODO) Intent parsed by Groq LLM');

    // TODO Step 2 — Search product catalog
    audit.push('Step 2: (TODO) Product catalog searched');
    audit.push(`Catalog has ${catalog.length} items available`);

    // TODO Step 3 — Create Razorpay order (test mode)
    audit.push('Step 3: (TODO) Razorpay order creation');

    const reply =
      `I received your request: "${message.trim()}"\n\n` +
      `I can see ${catalog.length} products in the catalog. ` +
      `LLM intent parsing and Razorpay order creation are coming soon — ` +
      `check the audit trail below for the planned steps.`;

    return res.json({ reply, audit });

  } catch (err) {
    console.error('[/api/chat] Error:', err);
    return res.status(500).json({ error: 'Internal server error', audit });
  }
});

module.exports = router;
