# CartPilot 🛒

CartPilot is a conversational checkout agent built for the **Razorpay AI Buildathon — Track 01: AI Growth & Agentic Commerce**. It solves the problem of friction-heavy, form-first shopping by letting users describe what they want in plain language ("I need a blue t-shirt in size M under ₹700"). The backend parses their intent using an LLM (Groq API), matches it against a product catalog, and automatically creates a Razorpay test-mode payment order — all within a single chat turn. If no exact match exists, CartPilot surfaces the closest alternative and explains why. Every decision step (intent parsing, catalog search, order creation) is logged to an audit trail visible in the chat UI, giving users full transparency into how the agent reached its answer.

## Quick start

```bash
cp .env.example .env          # fill in your API keys
npm install
node src/server.js            # http://localhost:3000
```
