/* ============================================================
 * chat.js — CartPilot frontend chat logic
 * Handles:
 *   - Rendering user / bot messages
 *   - Calling the backend POST /api/chat endpoint
 *   - Displaying the audit trail returned by the backend
 * ============================================================ */

'use strict';

const chatWindow = document.getElementById('chatWindow');
const userInput  = document.getElementById('userInput');
const sendBtn    = document.getElementById('sendBtn');

/* ── Auto-resize textarea ──────────────────────────────────────────────── */
userInput.addEventListener('input', () => {
  userInput.style.height = 'auto';
  userInput.style.height = Math.min(userInput.scrollHeight, 140) + 'px';
});

/* ── Send on Enter (Shift+Enter = newline) ──────────────────────────────── */
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
});

sendBtn.addEventListener('click', handleSend);

/* ── Main send handler ──────────────────────────────────────────────────── */
async function handleSend() {
  const text = userInput.value.trim();
  if (!text) return;

  // Render user bubble
  appendMessage('user', text);
  userInput.value       = '';
  userInput.style.height = 'auto';
  setDisabled(true);

  // Show typing indicator
  const typingEl = appendTyping();

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text }),
    });

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    const data = await response.json();
    typingEl.remove();

    // Render bot reply
    appendMessage('bot', data.reply);

    // Render audit trail if present
    if (data.audit && data.audit.length > 0) {
      appendAudit(data.audit);
    }

  } catch (err) {
    typingEl.remove();
    appendMessage('bot', `⚠️ Something went wrong: ${err.message}`);
  } finally {
    setDisabled(false);
    userInput.focus();
  }
}

/* ── Render a chat message bubble ───────────────────────────────────────── */
function appendMessage(role, text) {
  const row    = document.createElement('div');
  row.className = `message ${role}`;
  row.setAttribute('role', 'article');

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.setAttribute('aria-label', role === 'user' ? 'You' : 'CartPilot bot');
  avatar.textContent = role === 'user' ? 'You' : 'CP';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  // Preserve newlines
  bubble.innerHTML = escapeHtml(text).replace(/\n/g, '<br>');

  row.appendChild(avatar);
  row.appendChild(bubble);
  chatWindow.appendChild(row);
  scrollToBottom();
  return row;
}

/* ── Typing indicator ───────────────────────────────────────────────────── */
function appendTyping() {
  const row    = document.createElement('div');
  row.className = 'message bot typing';

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.textContent = 'CP';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.innerHTML = `
    <div class="dot-flashing" aria-label="CartPilot is thinking">
      <span></span><span></span><span></span>
    </div>`;

  row.appendChild(avatar);
  row.appendChild(bubble);
  chatWindow.appendChild(row);
  scrollToBottom();
  return row;
}

/* ── Audit trail card ───────────────────────────────────────────────────── */
function appendAudit(steps) {
  const card = document.createElement('div');
  card.className = 'audit-card';

  const heading = document.createElement('h3');
  heading.innerHTML = '🔍 Decision Audit Trail';
  card.appendChild(heading);

  const list = document.createElement('ul');
  steps.forEach(step => {
    const li   = document.createElement('li');
    li.textContent = step;
    list.appendChild(li);
  });
  card.appendChild(list);

  chatWindow.appendChild(card);
  scrollToBottom();
}

/* ── Helpers ────────────────────────────────────────────────────────────── */
function scrollToBottom() {
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function setDisabled(disabled) {
  sendBtn.disabled    = disabled;
  userInput.disabled  = disabled;
}

function escapeHtml(str) {
  return str
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#39;');
}
