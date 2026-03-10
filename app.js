/* =============================================================
   MarketPulse AI — app.js
   Purdue GenAI API · Market News Summarizer & Signal Detector
   ============================================================= */

'use strict';

/* ── Config ── */
const API_ENDPOINT = 'https://genai.rcac.purdue.edu/api/chat/completions';
const MODEL        = 'llama3.3:70b';
const SESSION_KEY  = 'mp_api_key';
const HISTORY_KEY  = 'mp_history';

/* ── Sample News Articles ── */
const SAMPLES = [
  {
    ticker: 'NVDA',
    text: `NVIDIA Corporation reported record quarterly revenue of $35.1 billion, surpassing Wall Street expectations by nearly 8%. The company's data center revenue jumped 427% year-over-year, driven by insatiable demand for its H100 and H200 AI accelerator chips. CEO Jensen Huang announced the upcoming Blackwell GPU architecture is on track for mass production in Q4. The company also raised forward guidance above analyst consensus, citing multi-year AI infrastructure buildout cycles from cloud hyperscalers including Microsoft, Google, and Amazon. Gross margins expanded to 73.5%, a record high. NVIDIA's stock rose 8% in after-hours trading following the earnings release.`
  },
  {
    ticker: 'AAPL',
    text: `Apple Inc. is facing increasing antitrust scrutiny in Europe after the European Commission issued a preliminary finding that Apple violated the Digital Markets Act (DMA) relating to its App Store practices. Regulators allege that Apple's new fee structure for third-party app stores still discriminates unfairly against competitors. The potential fine could reach up to 10% of Apple's global annual revenue. Separately, Apple's Vision Pro mixed-reality headset sales have reportedly disappointed, with analysts estimating fewer than 500,000 units sold since launch against a 1-million unit target. The company is expected to announce a lower-cost Vision model in 2025.`
  },
  {
    ticker: 'JPM',
    text: `JPMorgan Chase CEO Jamie Dimon warned in his annual shareholder letter that persistent inflation, geopolitical instability, and elevated government debt levels pose significant risks to the global economy. Dimon noted that while the U.S. economy remains resilient, the probability of a "soft landing" is narrowing. The bank reported record full-year net income of $49.6 billion, with investment banking fees surging 34% as deal activity rebounded. JPMorgan continued expanding its retail branch network, opening 100 new locations across the Sun Belt. The bank also announced a $30 billion stock buyback program and raised its quarterly dividend by 10%.`
  }
];

/* ── State ── */
let isLoading = false;
let history = JSON.parse(sessionStorage.getItem(HISTORY_KEY) || '[]');

/* ── DOM References ── */
const elApiInput   = document.getElementById('api-key-input');
const elApiStatus  = document.getElementById('api-status');
const elSaveKey    = document.getElementById('btn-save-key');
const elTickerInput = document.getElementById('ticker-input');
const elNewsInput  = document.getElementById('news-input');
const elAnalyzeBtn = document.getElementById('btn-analyze');
const elSampleBtn  = document.getElementById('btn-sample');
const elClearBtn   = document.getElementById('btn-clear');
const elTyping     = document.getElementById('typing-indicator');
const elTypingText = document.getElementById('typing-text');
const elResults    = document.getElementById('results-panel');
const elSummaryList = document.getElementById('summary-list');
const elSignalsRow = document.getElementById('signals-row');
const elUrgencyScore = document.getElementById('urgency-score');
const elUrgencyDesc  = document.getElementById('urgency-desc');
const elUrgencyBar   = document.getElementById('urgency-bar');
const elTakeaway   = document.getElementById('takeaway-text');
const elHistoryList = document.getElementById('history-list');
const elToast      = document.getElementById('toast');
const elClock      = document.getElementById('live-clock');
const elApiPanel   = document.getElementById('api-panel');

/* ── Urgency Helpers ── */
const URGENCY_COLORS = {
  low:    { bar: 'linear-gradient(90deg,#00ff88,#00cc66)', text: 'var(--neon-green)', label: 'Low — Monitor only' },
  medium: { bar: 'linear-gradient(90deg,#ffc300,#ff8c00)', text: 'var(--neon-yellow)', label: 'Medium — Worth watching' },
  high:   { bar: 'linear-gradient(90deg,#ff4d6d,#cc0033)', text: 'var(--neon-red)',   label: 'High — Potential action needed' },
};

function urgencyLevel(score) {
  if (score <= 4) return 'low';
  if (score <= 7) return 'medium';
  return 'high';
}

/* ── Clock ── */
function updateClock() {
  const now = new Date();
  elClock.innerHTML = `<span class="live-dot"></span>${now.toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit', second:'2-digit', hour12: true })} ET`;
}
updateClock();
setInterval(updateClock, 1000);

/* ── API Key Management ── */
function loadStoredKey() {
  const stored = sessionStorage.getItem(SESSION_KEY);
  if (stored) {
    elApiInput.value = stored;
    setApiStatus('ok');
  }
}

function setApiStatus(state) {
  elApiStatus.className = 'api-status show ' + state;
  elApiPanel.classList.toggle('connected', state === 'ok');
  if (state === 'ok') {
    elApiStatus.innerHTML = '✅ Key saved for this session';
    elAnalyzeBtn.disabled = false;
  } else {
    elApiStatus.innerHTML = '❌ Invalid or missing key';
    elAnalyzeBtn.disabled = true;
  }
}

elSaveKey.addEventListener('click', () => {
  const key = elApiInput.value.trim();
  if (!key || key.length < 8) { setApiStatus('err'); return; }
  sessionStorage.setItem(SESSION_KEY, key);
  setApiStatus('ok');
  showToast('🔑 API key saved for this session!', 'success');
});

elApiInput.addEventListener('keydown', e => { if (e.key === 'Enter') elSaveKey.click(); });

/* ── Sample / Clear ── */
let sampleIdx = 0;
elSampleBtn.addEventListener('click', () => {
  const s = SAMPLES[sampleIdx % SAMPLES.length];
  sampleIdx++;
  elTickerInput.value = s.ticker;
  elNewsInput.value   = s.text;
  showToast(`📰 Sample loaded: $${s.ticker}`, 'info');
});

elClearBtn.addEventListener('click', () => {
  elTickerInput.value = '';
  elNewsInput.value   = '';
  hideResults();
});

/* ── Prompt Building ── */
function buildPrompt(ticker, article) {
  return `You are a sharp financial analyst assistant for college students learning to invest.

Analyze the following financial news article ${ticker ? `about $${ticker.toUpperCase()}` : ''} and respond ONLY with a valid JSON object — no markdown, no explanation, no code fences.

JSON schema:
{
  "summary": ["bullet 1 (max 25 words)", "bullet 2 (max 25 words)", "bullet 3 (max 25 words)"],
  "signals": [
    {"label": "Signal name e.g. Bullish / Bearish / Earnings Beat / Regulatory Risk / Catalyst / Downgrade / Buyback", "type": "positive|negative|neutral|catalyst"}
  ],
  "urgency": <integer 1–10, where 1=noise, 10=act immediately>,
  "takeaway": "2–3 sentence plain-English explanation of what this means for a college student investor, including whether to pay attention and why."
}

Rules:
- summary: exactly 3 concise bullet points capturing the most important facts
- signals: 2–5 relevant signal tags only
- urgency: honest integer rating based on materiality to investors
- takeaway: friendly, jargon-free, educational tone
- Return ONLY the JSON object, nothing else

Article:
"""
${article}
"""`;
}

/* ── API Call ── */
async function callPurdueAI(prompt) {
  const key = sessionStorage.getItem(SESSION_KEY);
  if (!key) throw new Error('No API key stored. Please save your key first.');

  const response = await fetch(API_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: 'You are a precise financial analyst. Always respond with valid JSON only.' },
        { role: 'user',   content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 800,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`API error ${response.status}: ${err.slice(0,120)}`);
  }

  const data = await response.json();
  const raw = data?.choices?.[0]?.message?.content;
  if (!raw) throw new Error('Empty response from model.');
  return raw;
}

/* ── JSON Parsing (robust) ── */
function parseAIResponse(raw) {
  // Strip markdown fences if model adds them
  let clean = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  // Find first { to last }
  const start = clean.indexOf('{');
  const end   = clean.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON object found in response.');
  clean = clean.slice(start, end + 1);
  return JSON.parse(clean);
}

/* ── Analyze Handler ── */
elAnalyzeBtn.addEventListener('click', analyzeArticle);

async function analyzeArticle() {
  const ticker  = elTickerInput.value.trim();
  const article = elNewsInput.value.trim();

  if (!article || article.length < 50) {
    showToast('⚠️ Please paste a news article first (or use Load Sample).', 'error');
    return;
  }

  if (isLoading) return;
  isLoading = true;
  elAnalyzeBtn.disabled = true;

  hideResults();
  showTyping('Sending to Purdue AI engine…');

  try {
    const prompt  = buildPrompt(ticker, article);

    // Step messages for fun UX
    const steps = [
      'Parsing article context…',
      'Detecting market signals…',
      'Calculating urgency score…',
      'Generating student takeaway…',
    ];
    let stepIdx = 0;
    const stepTimer = setInterval(() => {
      stepIdx = (stepIdx + 1) % steps.length;
      setTypingText(steps[stepIdx]);
    }, 2200);

    const raw     = await callPurdueAI(prompt);
    clearInterval(stepTimer);

    const result  = parseAIResponse(raw);
    validateResult(result);

    hideTyping();
    renderResults(ticker, article, result);
    saveToHistory(ticker, article, result);

  } catch (err) {
    hideTyping();
    console.error('MarketPulse error:', err);
    showToast(`❌ ${err.message}`, 'error');
  } finally {
    isLoading = false;
    elAnalyzeBtn.disabled = false;
  }
}

function validateResult(r) {
  if (!Array.isArray(r.summary) || r.summary.length < 1) throw new Error('Malformed AI response: missing summary.');
  if (!Array.isArray(r.signals))  throw new Error('Malformed AI response: missing signals.');
  if (typeof r.urgency !== 'number') throw new Error('Malformed AI response: missing urgency score.');
  if (typeof r.takeaway !== 'string') throw new Error('Malformed AI response: missing takeaway.');
}

/* ── Render Results ── */
function renderResults(ticker, article, result) {
  const { summary, signals, urgency, takeaway } = result;
  const score = Math.max(1, Math.min(10, Math.round(urgency)));
  const level = urgencyLevel(score);
  const colors = URGENCY_COLORS[level];

  // Summary
  elSummaryList.innerHTML = summary.map((b, i) => `
    <li style="animation-delay:${i * 0.1}s">
      <span class="bullet-icon">${['📌','📍','🔍'][i] || '•'}</span>
      <span>${escHtml(b)}</span>
    </li>`).join('');

  // Signals
  elSignalsRow.innerHTML = signals.map((s, i) => {
    const cls = `tag-${s.type || 'neutral'}`;
    const icon = signalIcon(s.type);
    return `<span class="signal-tag ${cls}" style="animation-delay:${0.05 + i * 0.07}s">${icon} ${escHtml(s.label)}</span>`;
  }).join('');

  // Urgency
  elUrgencyScore.textContent = score;
  elUrgencyScore.style.color = colors.text;
  elUrgencyDesc.textContent  = colors.label;
  elUrgencyBar.style.background = colors.bar;
  // Animate bar fill
  requestAnimationFrame(() => {
    setTimeout(() => { elUrgencyBar.style.width = `${(score / 10) * 100}%`; }, 50);
  });

  // Takeaway
  elTakeaway.textContent = takeaway;

  elResults.classList.add('show');
  elResults.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  showToast(`✅ Analysis complete for $${ticker || 'article'}`, 'success');
}

function signalIcon(type) {
  const map = { positive:'🐂', negative:'🐻', neutral:'⚖️', catalyst:'🚀' };
  return map[type] || '📊';
}

/* ── History ── */
function saveToHistory(ticker, article, result) {
  const entry = {
    id:       Date.now(),
    ticker:   ticker.toUpperCase() || 'N/A',
    time:     new Date().toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' }),
    snippet:  article.slice(0, 100) + '…',
    urgency:  Math.round(result.urgency),
    summary:  result.summary,
    signals:  result.signals,
    takeaway: result.takeaway,
  };
  history.unshift(entry);
  if (history.length > 20) history.pop();
  sessionStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  if (!history.length) {
    elHistoryList.innerHTML = `<div class="history-empty">📭 No analyses yet.<br>Paste an article and hit Analyze!</div>`;
    return;
  }

  elHistoryList.innerHTML = history.map(h => {
    const level  = urgencyLevel(h.urgency);
    const colors = { low: '#00ff88', medium: '#ffc300', high: '#ff4d6d' };
    const bg     = {
      low: 'rgba(0,255,136,0.12)',
      medium: 'rgba(255,195,0,0.12)',
      high: 'rgba(255,77,109,0.12)'
    };
    return `
    <div class="history-card" data-id="${h.id}" onclick="loadHistoryEntry(${h.id})">
      <div class="hc-top">
        <span class="hc-ticker">$${escHtml(h.ticker)}</span>
        <span class="hc-urgency" style="background:${bg[level]};color:${colors[level]};border:1px solid ${colors[level]}44">
          ⚡ ${h.urgency}/10
        </span>
      </div>
      <div class="hc-time">${h.time}</div>
      <div class="hc-snippet">${escHtml(h.snippet)}</div>
    </div>`;
  }).join('');
}

window.loadHistoryEntry = function(id) {
  const entry = history.find(h => h.id === id);
  if (!entry) return;
  elTickerInput.value = entry.ticker === 'N/A' ? '' : entry.ticker;
  renderResults(entry.ticker, '', { summary: entry.summary, signals: entry.signals, urgency: entry.urgency, takeaway: entry.takeaway });
};

/* ── Typing Indicator ── */
function showTyping(msg) {
  elTypingText.textContent = msg || 'Analyzing with Purdue AI…';
  elTyping.classList.add('show');
}

function setTypingText(msg) {
  elTypingText.textContent = msg;
}

function hideTyping() {
  elTyping.classList.remove('show');
}

/* ── Hide Results ── */
function hideResults() {
  elResults.classList.remove('show');
  elUrgencyBar.style.width = '0%';
}

/* ── Toast ── */
let toastTimer;
function showToast(msg, type = 'info') {
  elToast.textContent = msg;
  elToast.className = `show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { elToast.className = type; }, 4000);
}

/* ── Escape HTML ── */
function escHtml(str) {
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

/* ── Init ── */
function init() {
  loadStoredKey();
  renderHistory();
  // Disable analyze button until we know key is set
  if (!sessionStorage.getItem(SESSION_KEY)) {
    elAnalyzeBtn.disabled = true;
  }
}

init();
