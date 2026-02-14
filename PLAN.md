# BTC Sentinel — Bitcoin On-Chain Alert Dashboard

## Stack
- **Wasp 0.20** (React + Node.js + Prisma + SQLite)
- **Recharts** for dashboard visualizations
- **BGeometrics API** (free) for on-chain data
- **Wasp emailSender** (Dummy provider for dev)

---

## Metric Alerts — What to Track & Why

### 1. Price × 200-Day Moving Average (200 DMA)
- **API**: `/v1/sma?days=200` or compute from `/v1/price`
- **Alerts**:
  - Price crosses **above** 200 DMA → bullish trend confirmation
  - Price crosses **below** 200 DMA → bearish signal
  - Mayer Multiple (Price / 200 DMA) > **2.4** → historically overheated
  - Mayer Multiple < **0.8** → deep value zone

### 2. MVRV Z-Score
- **API**: `/v1/mvrv-zscore`
- **Alerts**:
  - Z-Score > **7** → extreme overvaluation (cycle top zone)
  - Z-Score > **5** → elevated risk / euphoria
  - Z-Score < **0** → undervaluation (accumulation zone)
  - Z-Score < **-0.5** → deep value / capitulation

### 3. MVRV Ratio (Total)
- **API**: `/v1/mvrv`
- **Alerts**:
  - MVRV > **3.5** → market significantly overvalued vs realized
  - MVRV < **1.0** → market underwater (historically = bear bottom)
  - MVRV crosses **1.0** from below → recovery signal

### 4. STH-MVRV (Short-Term Holder MVRV) — via STH Realized Price
- **API**: BGeometrics has STH Position Change; for STH realized price, may need to derive from `/v1/realized-price` segments or check if available
- **Alerts**:
  - STH-MVRV < **1.0** → short-term holders at a loss (local bottom signal)
  - STH-MVRV crosses **1.0** from below → recovery / breakout confirmation
  - STH-MVRV > **1.4** → short-term holders in significant profit (potential distribution)

### 5. NUPL (Net Unrealized Profit/Loss)
- **API**: `/v1/nupl`
- **Alerts**:
  - NUPL > **0.75** → "Euphoria/Greed" → cycle top danger
  - NUPL **0.5–0.75** → "Belief/Denial"
  - NUPL **0.25–0.5** → "Optimism/Anxiety"
  - NUPL < **0** → "Capitulation" → accumulation zone

### 6. SOPR (Spent Output Profit Ratio)
- **API**: `/v1/sopr`
- **Alerts**:
  - SOPR < **1.0** (sustained) → sellers at a loss, bear market
  - SOPR crosses **1.0** from below → profit-taking resumes (bullish)
  - SOPR > **1.05** → elevated profit-taking

### 7. Puell Multiple
- **API**: `/v1/puell-multiple`
- **Alerts**:
  - Puell > **4** → miners earning way above normal (cycle top zone)
  - Puell < **0.5** → miner capitulation (historically = bottom)

### 8. Price Thresholds (Custom)
- **API**: `/v1/price`
- **Alerts**: User-defined (e.g., "alert me if BTC > $150,000" or "BTC < $40,000")

---

## Architecture

### Data Models (Prisma)

```prisma
model User {
  id             Int      @id @default(autoincrement())
  email          String   @unique
  alerts         Alert[]
}

model Alert {
  id             Int      @id @default(autoincrement())
  user           User     @relation(fields: [userId], references: [id])
  userId         Int
  metric         String   // "mvrv", "mvrv_zscore", "nupl", "sopr", "puell", "200dma", "price"
  condition      String   // "crosses_above", "crosses_below", "greater_than", "less_than"
  threshold      Float    // e.g., 3.5
  enabled        Boolean  @default(true)
  lastTriggered  DateTime?
  cooldownHours  Int      @default(24) // don't spam — min hours between re-alerts
  createdAt      DateTime @default(now())
}

model MetricSnapshot {
  id        Int      @id @default(autoincrement())
  metric    String
  value     Float
  date      String   // "2024-02-14"
  fetchedAt DateTime @default(now())
  @@unique([metric, date])
}
```

### Wasp Jobs (Cron)

1. **fetchMetrics** — Runs every 15 min
   - Pulls latest values from BGeometrics for all tracked metrics
   - Stores in MetricSnapshot table
   
2. **checkAlerts** — Runs every 15 min (after fetch)
   - Compares latest values against user Alert thresholds
   - Detects crossings (compares current vs previous value)
   - Sends email via Wasp emailSender for triggered alerts
   - Respects cooldown period

### Pages

1. **Dashboard** `/` 
   - Multi-panel Recharts layout:
     - BTC Price + 200 DMA overlay (line chart)
     - MVRV Z-Score (area chart with colored zones)
     - NUPL (area chart with sentiment bands)
     - SOPR (line chart with 1.0 reference line)
     - Puell Multiple (area chart with top/bottom bands)
   - Current values displayed as cards with color-coded status
   
2. **Alerts** `/alerts`
   - Create/edit/delete alerts
   - Preset templates: "Cycle Top Warning", "Accumulation Zone", "Trend Change"
   - Alert history log

3. **Auth** — Wasp built-in (email/password)

### Email Setup (Dev)

```wasp
app btcSentinel {
  emailSender: {
    provider: Dummy,
    defaultFrom: {
      name: "BTC Sentinel",
      email: "alerts@btcsentinel.app"
    }
  }
}
```

Dummy provider logs emails to console in dev — no SMTP needed.

---

## Phases

### Phase 1 — Core (MVP)
- [ ] Wasp project setup with auth
- [ ] BGeometrics API service (fetch + cache metrics)
- [ ] MetricSnapshot storage + cron job
- [ ] Dashboard with 3 charts: Price+200DMA, MVRV Z-Score, NUPL
- [ ] Basic alert CRUD (create threshold alerts)
- [ ] Alert checker cron + dummy email notifications

### Phase 2 — Polish
- [ ] All 7 metric charts on dashboard
- [ ] Crossing detection logic (not just threshold, but directional crosses)
- [ ] Alert presets / templates
- [ ] Alert history page
- [ ] Color-coded dashboard cards (green/yellow/red zones)

### Phase 3 — Nice to Have
- [ ] Telegram bot notifications (alternative to email)
- [ ] Multi-timeframe charts (1Y, 4Y cycle, all-time)
- [ ] Composite "cycle risk" score combining multiple metrics
- [ ] Mobile-responsive layout
- [ ] CSV export of metric data

---

## BGeometrics API Endpoints Confirmed

| Metric | Endpoint | Confirmed |
|--------|----------|-----------|
| MVRV | `/v1/mvrv` | ✅ |
| MVRV Z-Score | `/v1/mvrv-zscore` | needs test |
| Price | `/v1/price` | needs test |
| NUPL | `/v1/nupl` | needs test |
| SOPR | `/v1/sopr` | needs test |
| Puell Multiple | `/v1/puell-multiple` | needs test |
| SMA | `/v1/sma?days=200` | needs test |
| Realized Price | `/v1/realized-price` | needs test |

Base URL: `https://bitcoin-data.com/api`
