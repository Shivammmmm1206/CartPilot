/* ============================================================
 * routes/chat.js — POST /api/chat
 * Receives the user's natural-language message, will eventually:
 *   1. Call Groq LLM to parse purchase intent
 *   2. Search the product catalog for a match
 *   3. Create a Razorpay test-mode order (or suggest alternative)
 *   4. Return reply + audit trail to the frontend
 * ============================================================ */

'use strict';

const express = require('express');
const router  = express.Router();
const path    = require('path');
const catalog = require(path.join(__dirname, '../data/catalog.json'));

/* ── POST /api/chat ────────────────────────────────────────────────────── */
router.post('/', async (req, res) => {
  const { message } = req.body;

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'message is required' });
  }

  const audit = []; // Steps logged for the audit trail

  try {

    // ──────────────────────────────────────────────────────────────────────
    // TODO STEP 1 — Parse Intent with Groq LLM
    //
    // Send `message` to the Groq API (llama-3.3-70b-versatile or similar).
    // Ask it to return a structured JSON object with fields like:
    //   { color, size, maxPrice, category, keywords }
    //
    // Example prompt system message:
    //   "You are a shopping intent parser. Extract purchase intent from the
    //    user's message and return ONLY valid JSON with keys: color, size,
    //    maxPrice (number, INR), category, keywords (array of strings)."
    //
    // const Groq  = require('groq-sdk');
    // const groq  = new Groq({ apiKey: process.env.GROQ_API_KEY });
    // const chat  = await groq.chat.completions.create({ ... });
    // const intent = JSON.parse(chat.choices[0].message.content);
    // ──────────────────────────────────────────────────────────────────────

    audit.push('Step 1: (TODO) Intent parsed by Groq LLM');

    // ──────────────────────────────────────────────────────────────────────
    // TODO STEP 2 — Search Product Catalog
    //
    // Filter `catalog` using the parsed intent fields.
    // Score / rank results and pick the best match (or top-3 alternatives).
    //
    // const matches = catalog.filter(item =>
    //   (!intent.color    || item.color === intent.color) &&
    //   (!intent.size     || item.size.includes(intent.size)) &&
    //   (!intent.maxPrice || item.price <= intent.maxPrice)
    // );
    // const bestMatch = matches[0] ?? null;
    // ──────────────────────────────────────────────────────────────────────

    audit.push('Step 2: (TODO) Product catalog searched');
    audit.push(`Catalog has ${catalog.length} items available`);

    // ──────────────────────────────────────────────────────────────────────
    // TODO STEP 3 — Create Razorpay Order (test mode)
    //
    // If a bestMatch exists, create a Razorpay order:
    //
    // const Razorpay = require('razorpay');
    // const rzp = new Razorpay({
    //   key_id:     process.env.RAZORPAY_KEY_ID,
    //   key_secret: process.env.RAZORPAY_KEY_SECRET,
    // });
    // const order = await rzp.orders.create({
    //   amount:   bestMatch.price * 100,  // paise
    //   currency: 'INR',
    //   receipt:  `order_${bestMatch.id}_${Date.now()}`,
    // });
    //
    // If no match: return an alternative suggestion instead.
    // ──────────────────────────────────────────────────────────────────────

    audit.push('Step 3: (TODO) Razorpay order creation');

    // ── Scaffold placeholder reply ─────────────────────────────────────── //
    const reply =
      `I received your request: "${message.trim()}"\n\n` +
      `I can see ${catalog.length} products in the catalog. ` +
      `LLM intent parsing and Razorpay order creation are coming soon — ` +
      `check the audit trail below for the planned steps.`;

    return res.json({ reply, audit });

  } catch (err) {
    console.error('[/api/chat] Error:', err);
    return res.status(500).json({
      error: 'Internal server error',
      audit,
    });
  }
});

module.exports = router;
