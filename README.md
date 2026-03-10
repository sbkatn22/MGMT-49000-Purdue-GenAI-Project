# 📡 MarketPulse AI
### Market News Summarizer & Signal Detector

> An AI-powered web app for college students that turns complex financial news into clear, actionable market signals — in seconds.

---

## What Is MarketPulse AI?

MarketPulse AI is a browser-based tool that lets you paste any financial news article and instantly receive an AI-generated breakdown. Instead of wading through dense financial jargon, the app delivers:

- **Plain-English summaries** — the 3 most important facts from any article
- **Market signal tags** — color-coded labels like 🐂 Bullish, 🐻 Bearish, 🚀 Catalyst, and ⚖️ Neutral
- **Urgency score** — a 1–10 rating of how much this news should matter to investors
- **Student takeaway** — a friendly, jargon-free explanation of what the news means for you
- **Session history** — a running sidebar of every article you've analyzed

The app is powered by **Purdue GenAI Studio** (LLaMA 3.3 70B), Purdue University's on-premise AI platform, ensuring your data stays within Purdue's infrastructure.

---

## Features

| Feature | Description |
|---------|-------------|
| 🧠 AI Summary | 3-bullet digest of the article's key facts |
| 📊 Signal Detection | Automatically tagged market signals with color coding |
| 🌡️ Urgency Meter | Animated 1–10 rating bar with color-coded severity |
| 💬 Student Takeaway | Plain-English explanation written for college investors |
| ⚡ Signal History | Sidebar log of all analyses in the current session |
| 📋 Sample Articles | 3 pre-loaded news examples (NVDA, AAPL, JPM) to try instantly |
| 🔒 Secure Key Handling | API key stored only in browser session memory — never persisted |

---

## Requirements

| Requirement | Details |
|-------------|---------|
| **Web browser** | Google Chrome or Microsoft Edge (recommended) |
| **Internet connection** | Required to reach the Purdue GenAI API |
| **Purdue GenAI API key** | Obtain from [genai.rcac.purdue.edu](https://genai.rcac.purdue.edu) → Settings → Account → API Keys |
| **Purdue network access** | Must be on the Purdue network or connected via **Purdue VPN** |

> ⚠️ The Purdue GenAI API is only accessible from the Purdue network. If you are off-campus, connect to [Purdue VPN](https://www.itap.purdue.edu/services/vpn/) before using the app.

No installation, no package manager, no build tools required.

---

## How to Launch the App

### Option 1 — Open Directly (Simplest)

1. Open **File Explorer** and navigate to the project folder:
   
   Example:
   ```
   c:\Users\username\...\LLM_Dev\
   ```
2. Double-click **`index.html`** — it will open in your default browser.

### Option 2 — Open via Browser

1. Open Chrome or Edge
2. Press `Ctrl + O` (Open File)
3. Navigate to the project folder and select `index.html`

---

## How to Use the App

1. **Save your API key**
   - Paste your Purdue GenAI API key into the key field at the top of the page
   - Click **Save Key** — you should see a green ✅ confirmation
   - The key is stored in your browser tab's session only (clears when you close the tab)
   - IMPORTANT NOTE: You're key is only temporarily stored in your browser tab's session. You will need to re-enter your API key every time you close and reopen the browser tab.

2. **Enter a news article**
   - Paste any financial news article, earnings report, or press release into the text area
   - Optionally enter a **ticker symbol** (e.g., `NVDA`) in the field above for better context
   - Or click **📋 Load Sample** to try one of three pre-loaded examples

3. **Run the analysis**
   - Click **🚀 Analyze Signal**
   - Wait ~10–20 seconds while the AI processes the article

4. **Read your results**
   - Review the **AI Summary**, **Signal Tags**, **Urgency Rating**, and **Student Takeaway**
   - The analyzed article will appear in the **Signal History** sidebar on the right

---

## Project Files

```
LLM_Dev/
├── index.html      # Main app UI (all panels and layout)
├── style.css       # Dark glassmorphism theme and animations
├── app.js          # Purdue GenAI API logic and DOM rendering
├── .env            # API key (git-ignored, do not commit)
├── .gitignore      # Excludes .env from version control
└── README.md       # This file
```

---

## API Details

| Setting | Value |
|---------|-------|
| **Endpoint** | `https://genai.rcac.purdue.edu/api/chat/completions` |
| **Model** | `llama3.3:70b` |
| **Auth** | `Authorization: Bearer <your-api-key>` |
| **Format** | OpenAI-compatible Chat Completions API |

---

## Disclaimer

MarketPulse AI is built for **educational purposes** as part of **MGMT 49000** at Purdue University. It does not constitute financial advice. Always do your own research before making any investment decisions.
