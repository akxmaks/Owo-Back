# Owo Back — Architecture

Owo Back reads a Nigerian bank statement, checks every charge against the CBN Guide to Charges that was in force on that date, and shows how much the bank may owe you — with the evidence and a ready-to-send complaint.

**Privacy by design:** the app is fully static. The statement is parsed and audited in the browser and never leaves the device. There is no backend, no database and no secrets.

## Data flow

```mermaid
flowchart LR
    F[Statement file<br/>PDF / XLSX / CSV] --> D{detectFormat}
    D -->|PDF| P[pdf.js<br/>text items → rows]
    D -->|XLSX| X[parseXlsx]
    D -->|CSV| C[parseCsv]
    P & X & C --> T[RawTable]
    T --> G[guessColumns]
    G --> M[Column mapping<br/>user confirms]
    M --> N[normalize<br/>→ Transaction]
    N --> CL[classify<br/>fee kind by narration]
    CL --> L[linkFees<br/>fee → parent transaction]
    L --> A[runAudit<br/>rule set by date]
    A --> R[AuditReport]
    R --> UI1[Audit screen<br/>timeline + owed counter]
    R --> UI2[Claim screen<br/>letter PDF · evidence CSV · reminder .ics]
    R --> UI3[Share card PNG<br/>no personal data]
```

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
| `app/` | Entry, step routing, providers. | `features/`, `ui/` |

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
├── public/
│   ├── favicon.svg                     app icon
│   ├── og.png                          social preview
│   └── samples/
│       └── demo-statement.pdf          synthetic statement ("Demo Bank"), clearly labelled
├── scripts/
│   └── makeDemoStatement.ts            generates the synthetic demo statement
├── src/
│   ├── main.tsx                        React entry
│   ├── app/
│   │   ├── App.tsx                     step machine: upload → mapping → audit → claim
│   │   └── useAuditFlow.ts             flow state (file, table, mapping, report)
│   ├── domain/
│   │   ├── money.ts                    kobo integers, ₦ formatting, sums
│   │   ├── dates.ts                    ISO date helpers, period ranges
│   │   ├── result.ts                   Result<T, E> type for errors without throws
│   │   ├── transaction.ts              Transaction, Direction types
│   │   ├── classify/
│   │   │   ├── feePatterns.ts          narration patterns per fee kind
│   │   │   └── classifyTransaction.ts  Transaction → ClassifiedTransaction
│   │   ├── link/
│   │   │   └── linkFees.ts             attaches each fee to the transaction it belongs to
│   │   ├── rules/
│   │   │   ├── rule.ts                 Rule type, source reference
│   │   │   ├── guide2020.ts            rules in force until 30 Apr 2026
│   │   │   ├── guide2026.ts            rules in force from 1 May 2026
│   │   │   ├── ruleSetFor.ts           picks the rule set by transaction date
│   │   │   └── checks/
│   │   │       ├── transferFee.ts      fee above the band for the transfer amount
│   │   │       ├── cardMaintenance.ts  card maintenance fee where not allowed
│   │   │       ├── emailAlert.ts       charge for email alerts
│   │   │       ├── accountMaintenance.ts  above the per-mille cap
│   │   │       ├── duplicateFee.ts     same fee twice on one transaction
│   │   │       └── smsAlert.ts         SMS charges flagged for review, not as violations
│   │   ├── audit/
│   │   │   ├── finding.ts              Finding, Severity, AuditReport types
│   │   │   └── runAudit.ts             ClassifiedTransaction[] → AuditReport
│   │   └── claim/
│   │       ├── complaintLetter.ts      letter text with findings and rule citations
│   │       ├── evidenceCsv.ts          flagged rows with rule references
│   │       └── reminderIcs.ts          30-day escalation reminder
│   ├── parsing/
│   │   ├── rawTable.ts                 RawTable type
│   │   ├── detectFormat.ts             PDF / XLSX / CSV by bytes and extension
│   │   ├── pdf/
│   │   │   ├── readPdfTextItems.ts     pdf.js (its own worker) → positioned text items
│   │   │   └── rowsFromTextItems.ts    rebuilds table rows from text positions
│   │   ├── sheet/
│   │   │   ├── parseCsv.ts             CSV → RawTable (Papa Parse)
│   │   │   └── parseXlsx.ts            XLSX → RawTable (read-excel-file)
│   │   ├── columns/
│   │   │   └── guessColumns.ts         header heuristics: date, narration, debit, credit, balance
│   │   └── normalize.ts                RawTable + ColumnMapping → Transaction[]
│   ├── features/
│   │   ├── upload/
│   │   │   ├── UploadScreen.tsx        drop zone, "try demo statement", privacy note
│   │   │   └── useStatementFile.ts     reads and parses the file
│   │   ├── mapping/
│   │   │   └── MappingScreen.tsx       preview + confirm detected columns
│   │   ├── audit/
│   │   │   ├── AuditScreen.tsx         layout of the result
│   │   │   ├── OwedCounter.tsx         animated "your bank may owe you ₦X"
│   │   │   ├── ChargeTimeline.tsx      every charge on a timeline, flagged ones glow
│   │   │   └── FindingCard.tsx         one finding with rule citation and evidence rows
│   │   ├── claim/
│   │   │   ├── ClaimScreen.tsx         next steps: bank → 30 days → CBN
│   │   │   └── letterPdf.ts            complaint letter as PDF (jsPDF)
│   │   └── share/
│   │       └── ShareCard.tsx           PNG for X, amount only
│   └── ui/
│       ├── theme.css                   tokens: colors, type, spacing
│       ├── Button.tsx
│       ├── Card.tsx
│       ├── Badge.tsx
│       ├── Stepper.tsx
│       └── motion.ts                   shared animation presets
└── tests/
    ├── domain/                         rules, audit, money, linkFees
    └── parsing/                        guessColumns, normalize, rowsFromTextItems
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
  | 'transfer_fee' | 'sms_alert' | 'email_alert' | 'card_maintenance'
  | 'account_maintenance' | 'emtl' | 'stamp_duty' | 'vat' | 'atm_fee' | 'other_fee';

type ClassifiedTransaction =
  | (Transaction & { kind: 'fee'; feeKind: FeeKind; parentId: string | null })
  | (Transaction & { kind: 'transfer_out' | 'transfer_in' | 'pos' | 'atm' | 'other' });

interface SourceRef {
  document: string;                       // e.g. "CBN Guide to Charges 2026"
  section: string;
  url: string;
}

interface Rule {
  id: string;
  title: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  source: SourceRef;
  check: (ctx: AuditContext) => Finding[];
}

type Severity = 'overcharge' | 'duplicate' | 'review';

interface Finding {
  id: string;
  ruleId: string;
  severity: Severity;                     // only 'overcharge' and 'duplicate' count toward the total
  title: string;
  explanation: string;
  amountKobo: Kobo;                       // what may be owed for this finding
  evidence: string[];                     // Transaction ids
  source: SourceRef;
}

interface AuditReport {
  period: { from: string; to: string };
  totalFeesKobo: Kobo;
  owedKobo: Kobo;
  findings: Finding[];
  byFeeKind: Record<FeeKind, Kobo>;
}

interface ColumnMapping {
  date: number; narration: number;
  debit: number | null; credit: number | null;
  amount: number | null;                  // signed single-column statements
  balance: number | null;
  dateFormat: 'dd/mm/yyyy' | 'yyyy-mm-dd' | 'dd-MMM-yyyy';
}
```

## Conventions

- **Money** is always integer kobo inside `domain/`. Formatting to ₦ happens only in the UI.
- **Dates** are ISO strings inside `domain/`. Parsing of local formats happens only in `parsing/normalize.ts`.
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
| UI | React, Tailwind CSS, Framer Motion |
| PDF parsing | pdfjs-dist (parses in its own worker) |
| CSV / XLSX | Papa Parse, read-excel-file |
| PDF output | jsPDF |
| Share image | html-to-image |
| Tests | Vitest |
| Fonts | Bricolage Grotesque, Inter Tight, JetBrains Mono — self-hosted via Fontsource |
| Hosting | GitHub Pages via GitHub Actions |
