'use strict';

const express = require('express');
const router = express.Router();
const path = require('path');
const catalog = require(path.join(__dirname, '../data/catalog.json'));

router.post('/', async (req, res) => {
  const { message } = req.body;

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'message is required' });
  }

  const audit = [];
  let intent = null;

  try {

    // Step 1 — Parse intent with Groq LLM
    const systemPrompt = `You are an intent-extraction engine for a shopping assistant.
Extract structured shopping intent from the user's message.

Return ONLY a valid JSON object in exactly this shape, with no extra text,
no markdown formatting, no explanation:

{
  "item": string or null,
  "color": string or null,
  "size": string or null,
  "max_price": number or null
}

Rules:
- If a field is not mentioned in the message, use null for it. Do not guess.
- "size" should be normalized to one of: "S", "M", "L", "XL" if mentioned.
- "max_price" should be a plain number (no currency symbols).
- Output raw JSON only.`;

    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message.trim() }
        ],
        temperature: 0
      })
    });

    const groqData = await groqResponse.json();

    // Guard: Groq returns { error: {...} } when the request fails
    if (!groqResponse.ok || groqData.error || !groqData.choices) {
      const reason = groqData.error?.message ?? `HTTP ${groqResponse.status}`;
      console.error('[/api/chat] Groq API error:', reason, groqData);
      audit.push(`Step 1: Groq API error — ${reason}`);
      return res.status(502).json({ error: `Groq API error: ${reason}`, audit });
    }

    const rawContent = groqData.choices[0].message.content;

    try {
      intent = JSON.parse(rawContent);
    } catch (parseErr) {
      console.error('[/api/chat] Failed to parse LLM response:', rawContent);
      audit.push('Step 1: Intent parsing FAILED — LLM response was not valid JSON');
      return res.status(500).json({ error: 'Could not parse intent', raw: rawContent, audit });
    }

    audit.push(`Step 1: Intent parsed by Groq LLM — ${JSON.stringify(intent)}`);

    // ── Step 2 — Search product catalog ─────────────────────────────────
    const { item, color, size, max_price } = intent;

    // Helper: true if a catalog item passes all non-null intent filters
    function matchesIntent(p, opts = {}) {
      const ignoreColor    = opts.ignoreColor    ?? false;
      const ignoreSize     = opts.ignoreSize     ?? false;
      const ignoreMaxPrice = opts.ignoreMaxPrice ?? false;

      if (item) {
        const needle = item.toLowerCase();
        const inName     = p.name.toLowerCase().includes(needle);
        const inCategory = p.category.toLowerCase().includes(needle);
        if (!inName && !inCategory) return false;
      }
      if (!ignoreColor    && color     && p.color.toLowerCase() !== color.toLowerCase())  return false;
      if (!ignoreSize     && size      && !p.size.includes(size.toUpperCase()))            return false;
      if (!ignoreMaxPrice && max_price && p.price > max_price)                            return false;
      return true;
    }

    const filterDesc = JSON.stringify({ item, color, size, max_price });

    // Full-filter pass — split into available vs out-of-stock
    const allMatches  = catalog.filter(p => matchesIntent(p));
    const available   = allMatches.filter(p => p.stock > 0);
    const outOfStock  = allMatches.filter(p => p.stock === 0);

    let matchedProduct  = null;  // in-stock exact match
    let altProduct      = null;  // fallback suggestion
    let searchOutcome   = '';

    if (available.length > 0) {
      // ── Happy path: found an in-stock match ──────────────────────────
      matchedProduct = available[0];
      searchOutcome  = `found ${available.length} available match(es): ` +
                       `${matchedProduct.name} (${matchedProduct.color}, ₹${matchedProduct.price})`;

    } else {
      // ── No in-stock exact match ──────────────────────────────────────
      if (outOfStock.length > 0) {
        searchOutcome = `exact match "${outOfStock[0].name}" is out of stock — searching for alternative`;
      } else {
        searchOutcome = `no match for filters ${filterDesc} — searching for alternative`;
      }

      // Try relaxing one constraint at a time to find the closest alternative
      const relaxations = [
        { ignoreMaxPrice: true },
        { ignoreSize: true },
        { ignoreColor: true },
        { ignoreSize: true, ignoreMaxPrice: true },
        { ignoreColor: true, ignoreMaxPrice: true },
        { ignoreColor: true, ignoreSize: true },
        { ignoreColor: true, ignoreSize: true, ignoreMaxPrice: true },
      ];

      for (const opts of relaxations) {
        const candidates = catalog.filter(p => p.stock > 0 && matchesIntent(p, opts));
        if (candidates.length > 0) {
          altProduct = candidates[0];
          break;
        }
      }

      if (altProduct) {
        searchOutcome += ` → closest alternative: ${altProduct.name} (${altProduct.color}, ₹${altProduct.price})`;
      } else {
        searchOutcome += ' → no alternative found in catalog';
      }
    }

    audit.push(`Step 2: Searched catalog with filters ${filterDesc} — ${searchOutcome}`);

    // ── Build reply based on search outcome ──────────────────────────────
    let reply;
    if (matchedProduct) {
      reply =
        `✅ Great news! I found a match:\n\n` +
        `**${matchedProduct.name}**\n` +
        `Color: ${matchedProduct.color} | Size options: ${matchedProduct.size.join(', ')}\n` +
        `Price: ₹${matchedProduct.price} | Stock: ${matchedProduct.stock} units\n\n` +
        `Creating your Razorpay order now… (Step 3 coming soon)`;
    } else if (altProduct) {
      reply =
        `❌ No exact match for your request, but here's the closest available option:\n\n` +
        `**${altProduct.name}**\n` +
        `Color: ${altProduct.color} | Size options: ${altProduct.size.join(', ')}\n` +
        `Price: ₹${altProduct.price} | Stock: ${altProduct.stock} units\n\n` +
        `Would you like to go ahead with this instead?`;
    } else {
      reply =
        `😔 Sorry, I couldn't find any product matching your request, ` +
        `and there's no close alternative in stock right now. ` +
        `Try adjusting the color, size, or budget.`;
    }

    // TODO Step 3 — Create Razorpay order (test mode)
    // Use `matchedProduct` (exact match) or `altProduct` (if user confirms alternative).
    // If matchedProduct exists: create order via Razorpay SDK, return order ID + payment link.
    // If altProduct only: ask for confirmation before creating order.
    audit.push('Step 3: (TODO) Razorpay order creation — will use matchedProduct or altProduct from Step 2');

    return res.json({ reply, intent, matchedProduct, altProduct, audit });

  } catch (err) {
    console.error('[/api/chat] Error:', err);
    return res.status(500).json({ error: 'Internal server error', audit });
  }
});

module.exports = router;