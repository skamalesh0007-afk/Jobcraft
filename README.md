# JobCraft 🎯
> AI-powered job application assistant built for the Anakin Build-a-Thon 2026

Paste any job listing URL → get a tailored cover letter, 8 interview Q&As, key skills to highlight, and company culture insights — all in under 30 seconds.

**Powered by:**
- 🔗 [Anakin Wire](https://anakin.io/holocron) — scrapes job pages (no blocks, clean JSON)
- 🤖 Smart AI generation — powered by Anakin Wire

---

## Quick Start

### 1. Clone & install
```bash
git clone https://github.com/YOUR_USERNAME/jobcraft
cd jobcraft
npm install
```

### 2. Set up API keys
Copy `.env.example` to `.env.local` and fill in your keys:
```bash
cp .env.example .env.local
```

Edit `.env.local`:
```
ANAKIN_API_KEY=ak-...      # from anakin.io → Dashboard → API Keys
OPENAI_API_KEY=sk-...      # from platform.openai.com
```

### 3. Run locally
```bash
npm run dev
```
Open http://localhost:3000

---

## How It Works

```
User pastes job URL
      ↓
Anakin Wire API scrapes the page (1-3 credits)
      ↓
Clean markdown text extracted
      ↓
GPT-4o mini generates:
  - Tailored cover letter
  - 8 interview questions + ideal answers
  - 5 key skills to highlight
  - Company culture insights
  - Estimated salary range
      ↓
Results displayed instantly
```

## Deploy to Vercel (free)

1. Push this repo to GitHub (make sure `.env.local` is in `.gitignore`)
2. Go to [vercel.com](https://vercel.com) → Import your repo
3. Add environment variables in Vercel dashboard:
   - `ANAKIN_API_KEY`
   - `OPENAI_API_KEY`
4. Click Deploy → get your live URL ✅

---

## Anakin Credits Usage

| Action | Credits used |
|--------|-------------|
| Scrape one job page | 1–3 credits |
| 500 free on signup | ~167–500 analyses |
| +250 from form | ~83–250 more |

**Tip:** The `onlyMainContent: true` option in the API call reduces credits by skipping navbars/footers.

---

## Built for
Anakin Build-a-Thon 2026 · May 29–31 · [anakin.io](https://anakin.io)
