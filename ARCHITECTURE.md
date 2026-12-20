# Owo Back — Architecture

Owo Back reads a Nigerian bank statement, checks every charge against the CBN Guide to Charges that was in force on that date, and shows how much the bank may owe you — with the evidence and a ready-to-send complaint.

**Privacy by design:** the app is fully static. The statement is parsed and audited in the browser and never leaves the device. There is no backend, no database and no secrets.

## Data flow

```mermaid
flowchart LR
    F[Statement file<br/>PDF / XLSX / CSV / HTML .xls] --> D{detectFormat}
    D -->|PDF, password if locked| P[pdf.js<br/>text items → rows]
    D -->|XLSX| X[parseXlsx]
    D -->|CSV| C[parseCsv]
    D -->|HTML or XML .xls| H[parseMarkupTable]
    P & X & C & H --> T[RawTable]
    T --> G[guessColumns]
    G --> M[Column mapping<br/>user confirms]
    M --> N[normalize<br/>→ Transaction]
    N --> CL[classify<br/>fee kind by narration]
    SMS[Pasted bank alerts<br/>SMS or email] --> PA[parseAlerts<br/>→ Transaction per alert]
    PA --> CL
    CL --> L[linkFees<br/>fee → parent transaction]
    L --> RV[matchReversals<br/>drop fees the bank refunded]
    RV --> A[runAudit<br/>rule set by date]
    A --> R[AuditReport]
    R --> UI1[Audit screen<br/>timeline + owed counter]
    R --> UI2[Claim screen<br/>letter PDF · evidence CSV · reminder .ics]
    R --> UI3[Share card PNG<br/>no personal data]
    R --> RC[buildRecap<br/>year in charges]
    RC --> UI4[Story slides<br/>9:16 image for WhatsApp status]
    A --> JA[judgeAlerts<br/>verdict per pasted alert]
```

Pasted alerts take the same path as a statement after parsing: the same classifier, fee linking, reversal matching and rule set. `judgeAlerts` then gives each alert its own verdict: may be owed, within the limit, ask your bank, or what is missing to check it.

The build ends with `scripts/writeServiceWorker.ts`, which lists every built file into `dist/sw.js`. After the first visit the whole app, the PDF reader and the sample statement are cached, so it works with no connection.

## Layers and dependency rules

```
features  ──▶  domain
   │             ▲
   └──▶ parsing ─┘
   └──▶ ui
app ──▶ features
```

| Layer | Responsibility | May import |
|---|---|---|
| `domain/` | Money, transactions, classification, CBN rules, audit, claim builders. Pure TypeScript. | nothing outside `domain/` |
| `parsing/` | Turns files into `RawTable`, then into `Transaction[]`. | `domain/` |
| `features/` | Screens and their state. | `domain/`, `parsing/`, `ui/` |
| `ui/` | Design system: primitives, theme, motion. | nothing outside `ui/` |
| `app/` | Entry, step routing, step bar, footer, offline. | `features/`, `ui/`, `domain/` constants |

Dependencies go one way. `domain/` never imports React, the DOM or any parser.

## Project tree

```
owo-back/
├── .github/workflows/deploy.yml       test, build and publish to GitHub Pages
├── ARCHITECTURE.md                     this document
├── README.md                           problem, demo, how to run, credits
├── LICENSE                             MIT
├── index.html                          app shell
├── package.json                        scripts and dependencies
├── tsconfig.json                       strict TypeScript
├── vite.config.ts                      Vite + React + worker config
├── docs/screens/                       screenshots used in the README
├── public/
│   ├── favicon.svg                     app icon
│   ├── icon-192.png, icon-512.png      install icons
│   ├── icon-maskable-512.png           Android adaptive icon
│   ├── apple-touch-icon.png            iOS home screen icon
│   ├── manifest.webmanifest            install as an app
│   ├── og.png                          social preview
│   └── samples/
│       ├── demo-statement.pdf          synthetic statement ("Demo Bank"), clearly labelled
│       ├── demo-statement.csv          the same statement as CSV
│       ├── ada-wallet-statement.csv    synthetic fintech CSV: one signed column, weekday dates, savings
│       └── musa-trading-statement.xls  synthetic bank-portal Excel (HTML): amount + DR/CR, current account
├── scripts/
│   ├── demoStatementData.ts            deterministic synthetic statement for "Demo Bank"
│   ├── makeDemoStatement.ts            writes it as PDF and CSV into public/samples
│   ├── makePersonaStatements.ts        writes the Ada and Musa samples into public/samples
│   └── writeServiceWorker.ts           after build: dist/sw.js that precaches every built file
├── src/
│   ├── main.tsx                        React entry
│   ├── app/
│   │   ├── App.tsx                     step machine: upload → mapping → audit → claim; later steps load on demand and are preloaded when idle, with a short transition between steps
│   │   ├── useAuditFlow.ts             flow state: read file, unlock PDF, guess columns, run audit
│   │   ├── FlowSteps.tsx               step bar: statement → columns → results → claim
│   │   ├── BackButton.tsx              purple back button at the top left of every step after the first
│   │   ├── useStepHistory.ts           steps in browser history: the phone back gesture and the back button go one step back; in-page anchors keep the step
│   │   ├── SiteFooter.tsx              disclaimer, visit receipt, rule and project link columns
│   │   ├── SheetFrame.tsx              drawing-sheet border on wide screens: zones A–H and 1–6, the pointer's zone is marked
│   │   ├── homeChrome.tsx              scroll ruler, current section in the menu, back-to-top button, tab title while away
│   │   ├── CommandPalette.tsx          command menu on Ctrl/⌘+K or "/": search, arrow keys, actions and sections of the current step
│   │   ├── NightToggle.tsx             night drawing: dark colours with a circle reveal from the button, remembered on this device
│   │   ├── TitleBlock.tsx              title block under each step: sheet, file, period, counts, amount owed
│   │   ├── VisitReceipt.tsx            receipt for the visit: time on the page, fees banks earned meanwhile, charges checked, owed
│   │   └── offline.ts                  registers the service worker, reports when the app works offline
│   ├── domain/
│   │   ├── money.ts                    kobo integers, ₦ formatting, sums
│   │   ├── dates.ts                    ISO date helpers, period ranges
│   │   ├── result.ts                   Result<T, E> type for errors without throws
│   │   ├── facts.ts                    public figures with sources: 2026 bank fee pace for the live counter
│   │   ├── transaction.ts              Transaction, Direction types
│   │   ├── classify/
│   │   │   ├── feePatterns.ts          narration patterns per fee kind
│   │   │   └── classifyTransaction.ts  Transaction → ClassifiedTransaction
│   │   ├── link/
│   │   │   ├── linkFees.ts             attaches each fee to the transaction it belongs to
│   │   │   └── matchReversals.ts       marks fees the bank already refunded, so they are not claimed
│   │   ├── rules/
│   │   │   ├── rule.ts                 Rule and AuditContext types
│   │   │   ├── sources.ts              CBN guide sections, links and effective dates
│   │   │   ├── transferCost.ts         the most a bank may take for one transfer on a date: fee band, VAT, stamp duty
│   │   │   ├── helpers.ts              fee filters, VAT share, finding builder
│   │   │   ├── ruleSet.ts              every active rule; each rule knows its own dates
│   │   │   └── checks/
│   │   │       ├── transferFee.ts      fee above the band for the transfer amount (2020 and 2026 bands)
│   │   │       ├── transferLevy.ts     stamp duty / EMTL below ₦10,000 or charged to the wrong side
│   │   │       ├── cardMaintenance.ts  card maintenance fee where not allowed
│   │   │       ├── emailAlert.ts       charge for email alerts
│   │   │       ├── accountMaintenance.ts  above the per-mille cap, or on savings
│   │   │       ├── duplicateFee.ts     same fee twice on one transaction
│   │   │       └── smsAlert.ts         SMS charges flagged for review, not as overcharges
│   │   ├── audit/
│   │   │   ├── finding.ts              Finding, Severity, AuditReport types
│   │   │   └── runAudit.ts             ClassifiedTransaction[] → AuditReport
│   │   ├── recap/
│   │   │   └── buildRecap.ts           year in charges: count, total, worst month, biggest drain
│   │   └── claim/
│   │       ├── complaintLetter.ts      letter text with findings and rule citations
│   │       ├── evidenceCsv.ts          flagged rows with rule references
│   │       └── reminderIcs.ts          30-day escalation reminder
│   ├── parsing/
│   │   ├── rawTable.ts                 RawTable, StatementFormat, ParseIssue types
│   │   ├── readStatement.ts            File (+ PDF password) → RawTable or ReadError (locked, wrong password, failed)
│   │   ├── detectFormat.ts             PDF / XLSX / CSV / HTML or XML tables by bytes and extension
│   │   ├── accountType.ts              savings / current from the statement header
│   │   ├── values.ts                   date, amount and DR/CR marker parsing (₦, commas, signs, brackets, weekdays)
│   │   ├── alerts/
│   │   │   └── parseAlerts.ts          pasted SMS or email alerts → one Transaction each (amount, DR/CR, date, narration; balance and account ignored)
│   │   ├── pdf/
│   │   │   ├── textItem.ts             PdfTextItem type
│   │   │   ├── readPdfTextItems.ts     pdf.js (its own worker) → positioned text items
│   │   │   └── rowsFromTextItems.ts    rebuilds table rows: header columns, right-aligned amounts, wrapped narrations
│   │   ├── sheet/
│   │   │   ├── parseCsv.ts             CSV → RawTable (Papa Parse)
│   │   │   ├── parseXlsx.ts            XLSX → RawTable (read-excel-file)
│   │   │   └── parseMarkupTable.ts     HTML tables and Excel 2003 XML saved as .xls → RawTable
│   │   ├── columns/
│   │   │   ├── headerWords.ts          header keywords per column role, combined "Debit/Credit" columns
│   │   │   └── guessColumns.ts         header row + column mapping, DR/CR marker column, falls back to content
│   │   └── normalize.ts                RawTable + ColumnMapping → Transaction[]
│   ├── features/
│   │   ├── upload/
│   │   │   ├── UploadScreen.tsx        home as six numbered sheets: hero with Fig. 1 and the file input, then the sections below
│   │   │   ├── UnlockForm.tsx          password form for locked PDFs
│   │   │   ├── FeeTicker.tsx           live counter: bank fees earned since the page opened
│   │   │   ├── HeroFigure.tsx          Fig. 1 schematic run in stages: source picked, wire drawn with a moving dot, engine ping, rows checked one by one, replay
│   │   │   ├── ProblemSheet.tsx        sheet 2: the problem, without/with comparison, three sourced numbers
│   │   │   ├── HowItWorks.tsx          sheet 3: the four steps with a note from the sample
│   │   │   ├── MythOrFact.tsx          sheet 8: eight flip cards, the back shows the rule and its link
│   │   │   ├── myths.ts                claims, answers and the source of each
│   │   │   ├── samples.ts              the three sample statements: file, type and account type
│   │   │   ├── RuleBook.tsx            sheet 4: table of every check, its rule and the CBN section
│   │   │   ├── RuleTimeline.tsx        sheet 5: dates of the rule changes with a marker for today
│   │   │   ├── FeeCalculator.tsx       sheet 6: one transfer checked by hand against the rule of its date
│   │   │   ├── AmountRuler.tsx         slider for the amount on a ₦100–₦1,000,000 scale, with the ₦5,000, ₦10,000 and ₦50,000 limits marked
│   │   │   ├── FeeHistory.tsx          the same transfer under the 2020 rules, January–April 2026 and from May 2026, as bars
│   │   │   ├── HeroCrosshair.tsx       crosshair with coordinates over the hero drawing on a computer
│   │   │   └── UploadFaq.tsx           short questions and answers
│   │   ├── alerts/
│   │   │   ├── AlertChecker.tsx        sheet 7: paste alerts, verdict per alert, total that may be owed
│   │   │   ├── judgeAlerts.ts          audit of the pasted alerts → one verdict each with its rule
│   │   │   └── sampleAlerts.ts         seven sample alerts in three bank formats
│   │   ├── mapping/
│   │   │   ├── MappingScreen.tsx       one picker per field (sample values, suggested column), account type
│   │   │   └── MappingPreview.tsx      live preview of the parsed rows, sticky beside the pickers on desktop
│   │   ├── audit/
│   │   │   ├── AuditScreen.tsx         layout: summary beside the scan or recap, chart, findings, phone action bar
│   │   │   ├── AuditSummary.tsx        owed amount, stamp, refunds already made, main actions
│   │   │   ├── StatementScan.tsx       the statement ticking past, overcharges get stamped
│   │   │   ├── OwedCounter.tsx         animated "your bank may owe you ₦X"
│   │   │   ├── ChargesByMonth.tsx      stacked monthly bars, May 2026 guide marker, tooltip, table view
│   │   │   ├── ChargeCalendar.tsx      every day of the statement as a cell, coloured by charges and amount owed; tap a day or use the arrow keys
│   │   │   ├── chargeCalendar.ts       days → Monday-first weeks: charges, flagged rows and amount owed per day, worst day, longest run of days over the rules
│   │   │   ├── FindingGroupView.tsx    one group of findings with rule citation and cases
│   │   │   └── summarize.ts            groups findings, marks rows, monthly bars
│   │   ├── claim/
│   │   │   ├── LetterPanel.tsx         letter preview with copy, sticky on desktop
│   │   │   ├── ClaimScreen.tsx         three steps: bank → 30 days → CBN
│   │   │   ├── letterPdf.ts            complaint letter as PDF (jsPDF, loaded on demand)
│   │   │   └── downloads.ts            file downloads and mailto links
│   │   ├── recap/
│   │   │   ├── recapSlides.ts          slide content from a Recap
│   │   │   ├── RecapSlideView.tsx      one full-screen slide
│   │   │   ├── RecapStory.tsx          stories player: progress, tap, swipe, hold to pause, keys
│   │   │   ├── useStoryGestures.ts     tap, swipe and hold on the story
│   │   │   ├── RecapShareImage.tsx     9:16 image, shared or saved
│   │   │   └── RecapTeaser.tsx         entry card on the results screen
│   │   └── share/
│   │       └── ShareCard.tsx           PNG for X, amount only
│   └── ui/
│       ├── theme.css                   tokens: drawing-sheet page and graph paper, ink lines, purple actions, red only for overcharges; IBM Plex Sans and Mono; night colours, and keep-day for the purple cards that stay the same
│       ├── Button.tsx
│       ├── Paper.tsx                   white panel with an ink border
│       ├── SheetHeader.tsx             section label, rule line that draws in, sheet number
│       ├── useSheet.ts                 starts a section's draw-in animations once it scrolls into view
│       ├── LagosClock.tsx              time in Lagos for the first sheet
│       ├── ExternalIcon.tsx            arrow for links that open another site
│       ├── Stamp.tsx                   rubber-stamp label with ink texture, optional haptic thump
│       ├── haptics.ts                  short vibration on phones that support it, off with reduced motion
│       ├── CountUp.tsx                 number that counts from its last value to the new one
│       ├── useElapsed.ts               one page clock shared by the fee counter and the receipt
│       ├── Listbox.tsx                 accessible custom select: popover on desktop, bottom sheet on phones
│       ├── StickyBar.tsx               phone-only action bar pinned above the home indicator
│       ├── useMediaQuery.ts            phone, desktop and touch queries
│       └── Logo.tsx
└── tests/
    ├── domain/                         rules, audit, money, classify, linkFees, reversals, claim, recap, facts, transfer cost
    ├── features/                       charge calendar on the demo statement: days, weeks, totals match the results
    └── parsing/                        values, columns, HTML/XML tables, pasted alerts and their verdicts, the persona samples, and the full PDF/CSV pipeline on the demo statement
```

## Contracts

```ts
type Kobo = number;                       // integer, ₦1 = 100 kobo

interface Transaction {
  id: string;                             // stable row id
  date: string;                           // ISO yyyy-mm-dd
  narration: string;
  debit: Kobo;
  credit: Kobo;
  balance: Kobo | null;
  rowIndex: number;                       // position in the source file
}

type FeeKind =
  | 'transfer_fee' | 'vat' | 'stamp_duty' | 'emtl' | 'sms_alert' | 'email_alert'
  | 'card_maintenance' | 'account_maintenance' | 'atm_fee' | 'other_fee';

type MovementKind = 'transfer_out' | 'transfer_in' | 'pos' | 'atm' | 'other_debit' | 'other_credit';

type ClassifiedTransaction =
  | (Transaction & {
      kind: 'fee'; feeKind: FeeKind;
      parentId: string | null; linkConfidence: 'reference' | 'adjacent' | null;
      reversedBy: string | null;          // the refund row that cancelled this fee; such fees are not audited
    })
  | (Transaction & { kind: MovementKind });

type AccountType = 'savings' | 'current' | 'unknown';

interface SourceRef {
  document: string;                       // e.g. "CBN Guide to Charges 2026 (effective 1 May 2026)"
  section: string;                        // e.g. "7.2.2 Inter-bank transfers: …"
  url: string;
}

interface AuditContext {
  transactions: ClassifiedTransaction[];
  byId: Map<string, ClassifiedTransaction>;
  fees: FeeTransaction[];                 // fees still in force (not reversed)
  vatByParent: Map<string, FeeTransaction[]>;  // VAT rows keyed by the fee they belong to
  accountType: AccountType;
}

interface Rule {
  id: string;
  check: (context: AuditContext) => Finding[];  // each rule filters by its own effective dates
}

type Severity = 'overcharge' | 'duplicate' | 'review';

interface Finding {
  id: string;                             // `${ruleId}:${primaryId}`
  ruleId: string;
  severity: Severity;                     // only 'overcharge' and 'duplicate' count toward the total
  feeKind: FeeKind;
  date: string;
  title: string;
  explanation: string;
  primaryId: string;                      // the fee (or month/quarter) the money belongs to
  amountKobo: Kobo;                       // what may be owed, including the matching VAT
  evidence: string[];                     // Transaction ids
  source: SourceRef;
}

interface AuditReport {
  period: { from: string; to: string };
  transactionCount: number;
  feeCount: number;
  totalFeesKobo: Kobo;
  owedKobo: Kobo;                         // each primaryId counted once, at its highest amount
  reviewKobo: Kobo;
  byFeeKind: Record<FeeKind, Kobo>;
  reversedFeeCount: number;               // fees the bank already refunded, left out of the claim
  reversedKobo: Kobo;
  unmatchedRefundKobo: Kobo;              // fee refunds that match no single fee: shown as a note
  findings: Finding[];
}

interface ColumnMapping {
  date: number; narration: number;
  debit: number | null; credit: number | null;
  amount: number | null;                  // single amount column, signed or with a marker
  direction: number | null;               // optional DR/CR marker column for `amount`
  balance: number | null;
  dateOrder: 'dmy' | 'mdy' | 'ymd';       // numeric dates only; month names are always understood
}

type ReadProblem = 'locked' | 'wrong_password' | 'failed';
interface ReadError { problem: ReadProblem; message: string }
```

## Conventions

- **Money** is always integer kobo. `formatNaira` in `domain/money.ts` is the only place that turns kobo into ₦ text.
- **Dates** are ISO strings inside `domain/`. Parsing of local formats happens only in `parsing/normalize.ts` and `parsing/alerts/parseAlerts.ts`.
- **Errors** cross layers as `Result<T, E>`; no throws between layers. Parsing errors carry the row index.
- **Wording**: the app never says a bank "broke the law". Findings are "possible overcharge", "duplicate charge" or "worth checking", each with the exact rule and source.
- **Files**: components `PascalCase.tsx`, everything else `camelCase.ts`. One responsibility per file, ~200 lines max.
- **Names over comments**: function and file names describe what they do; no code comments.
- **Tests**: every rule check and the audit pipeline have unit tests with fixtures.
- **No personal data leaves the browser**: no analytics on statement content; the share card shows only the amount.

## Stack

| Concern | Choice |
|---|---|
| Build | Vite, TypeScript (strict) |
| UI | React, Tailwind CSS, Motion |
| PDF parsing | pdfjs-dist (parses in its own worker) |
| CSV / XLSX / HTML .xls | Papa Parse, read-excel-file, a small markup table reader |
| PDF output | jsPDF |
| Share image | html-to-image |
| Tests | Vitest |
| Fonts | IBM Plex Sans and IBM Plex Mono — self-hosted via Fontsource |
| Hosting | Vercel (production, deploys every push to main); GitHub Pages via GitHub Actions as a mirror |
| Offline | Generated service worker, web app manifest |
