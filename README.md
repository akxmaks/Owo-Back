# Owo Back

**Your bank may owe you money.** Owo Back reads your Nigerian bank statement, checks every charge against the CBN rules that applied on that day, and tells you how much you may have overpaid. Then it writes the complaint letter for you.

Your statement is read and checked in your browser. **It never leaves your device.** After the first visit it even works with no connection: try it in airplane mode.

**Try it:** https://owo-back.vercel.app (tap "Try a sample statement" if you don't want to use your own). Mirror: https://akxmaks.github.io/Owo-Back/

**Demo video (1:57):** https://x.com/akx_makss/status/2134581261322662272/video/1?a=7rBlSwMNB0sru_jhnpU&s=19

Built for **Zura Hack: Beta Edition**, Fintech and payments track.

| Home: Fig. 1 checks a sample statement | Results: what your bank may owe you |
|---|---|
| ![Home page](docs/screens/home.jpg) | ![Results](docs/screens/results.jpg) |
| **Night drawing** | **Check one transfer by hand** |
| ![Night drawing](docs/screens/night.jpg) | ![Transfer check](docs/screens/transfer-check.jpg) |

![Charge calendar: every day of the statement, red where the bank took more than the rules allow](docs/screens/calendar.jpg)

## The problem

- Eight Nigerian banking groups earned [₦521.79 billion](https://techeconomy.ng/senate-gives-cbn-60-days-to-audit-over-521bn-bank-charges) from electronic banking and card fees in the first nine months of 2026.
- In early December 2026 the Senate gave the CBN 60 days to audit two years of charges, citing duplicate, excessive and unauthorised debits, and directed refunds.
- The rules changed twice in 2026: stamp duty moved from receiver to sender on 1 January, and a new CBN Guide to Charges took effect on 1 May. Few people know which charge was allowed when.
- Today the only way to check is to go through a statement line by line in Excel.

## What Owo Back does

1. **Reads the statement.** PDF (password-protected ones too), Excel, CSV, and the HTML or XML ".xls" files some bank portals export. It finds the columns itself: separate money out and money in columns, one signed "Debit/Credit" column as in fintech apps, or an amount with a DR/CR marker. It joins wrapped descriptions and ignores repeated page headers. You confirm the columns and your account type.
2. **Checks every charge on its own date.**

   | Check | Rule |
   |---|---|
   | Transfer fee above the band for the amount | CBN Guide 2020 §10.2 (₦10 / ₦25 / ₦50); Guide 2026 §7.2.2 (free up to ₦5,000, then ₦10 / ₦50) |
   | Card maintenance fee | Guide 2020 §10.4.2 (none on current accounts, ₦50 per quarter max on savings); Guide 2026 §8.2.2 (no charge) |
   | Email alert charges | Guide 2020 §10.10.2, Guide 2026 §10.14.2 (no charge) |
   | Current account maintenance above the cap | Guide §3.1 (₦1 per mille, ₦0.5 from May 2026); not allowed on savings |
   | Stamp duty on transfers below ₦10,000, or taken from the receiver | Nigeria Tax Act 2025, from 1 January 2026; EMTL rules before that |
   | The same fee twice on one transaction | Duplicate debit |
   | SMS alert charges | Listed for review: banks may charge cost only (Guide §10.10.1 / §10.14.1) |

   VAT charged on an overcharged fee is added to the refund, also when a bank shows the fee and VAT in one line ("NIP CHARGE + VAT"). Each kobo is counted once, even when two rules flag the same charge. Charges the bank already reversed are left out, and other refunds of charges are shown so you can deduct them.
3. **Shows the result.** The statement runs past and every overcharge gets stamped. You see the total, charges by month, a calendar of every day of the statement with the days your bank took too much in red and the longest run of such days (point at it to see those days lit up), and each case with the exact rule and a link to the CBN document.
4. **Tells the story of your year.** A 30-second stories-style recap: how often the bank charged you, the total, your most expensive month, the biggest drain and what you may get back. The last slide saves as a 9:16 image for your WhatsApp status, with amounts only.
5. **Prepares the claim.** A complaint letter (PDF), the evidence (CSV), a 30-day reminder for your calendar, and the CBN escalation address. Banks must resolve complaints on excess charges within 30 days; after that you can write to the [CBN Consumer Protection Department](https://www.cbn.gov.ng/FinInc/FinLit/LodgeComplaint.html).

6. **Checks a single alert.** No statement at hand? Paste one or more debit or credit alerts from your bank, as SMS or email text. Each alert gets its own verdict: may be owed, within the limit, ask your bank, or what is missing to check it (for example the alert for the transfer behind a fee). Labelled multi-line alerts, one-line alerts and app notifications are all read; balances and account numbers are ignored.
7. **Checks one transfer by hand.** Type or slide the amount, pick the date and type what the bank took. You see the transfer fee band of the guide in force that day, the VAT, the stamp duty, the most the bank may take in total, and how much more it took, with the CBN section. Bars show what the same transfer cost under the 2020 rules, in January–April 2026 and from May 2026.

Owo Back never says a bank broke the law. It says "possible overcharge", "duplicate" or "worth checking", always with the rule.

## Small things

- The home page counts what eight Nigerian banking groups earn in e-banking and card fees while you read it, at their 2026 pace.
- Installable on a phone, works offline, and the PDF password never leaves the device.
- "Myth or fact?": eight flip cards about bank charges in Nigeria. Guess, flip, and read the rule behind each answer.
- On phones that support it, the overcharged stamp lands with a short vibration. When you download, share or copy the letter, a "Ready to send" stamp lands on it.
- A timeline of the rule changes Owo Back uses (2020 guide, the levy moving from receiver to sender, the 2026 guide, the Senate audit, the end of account maintenance in 2027), with a marker for today and a source for each.
- Small details: a scroll ruler under the header and the current section marked in the menu, Lagos time on the first sheet, a crosshair with coordinates over the drawing on a computer, a back-to-top button, and a browser tab that counts the bank fees earned while you were away.
- The home page is laid out like a technical drawing: numbered sheets on graph paper, and Fig. 1, a diagram that runs in stages: the statement travels down the wire, the engine lights up, then each row is checked with a running total. Lines and rows draw in as you scroll, and "Run again" replays the figure. Each step ends with a title block, like the corner of a drawing, and wide screens get a sheet border with zone letters. At the bottom, a receipt for your visit counts what the banks earned while you were reading.
- A night drawing: the moon button in the header switches to white lines on dark blue paper, revealed in a circle from the button, and the choice is remembered.
- A command menu on a computer: press Ctrl+K (⌘K on a Mac) or "/" to jump to any section, open a sample or go back a step.
- Every step after the first has a back button at the top left, and the phone's back gesture goes one step back instead of leaving the site. Returning to the results doesn't replay the scan.
- Fast first load: the columns, results and claim screens load only when needed and are fetched quietly while you read the home page.
- Made for both screens. On a phone the main action stays under your thumb, columns are picked from a bottom sheet, the recap swipes like stories and the letter goes out through the share sheet. On a computer every step uses two columns with the preview or the letter always in view, and you can drop a statement anywhere on the page.

## How it works

```mermaid
flowchart LR
    F[Statement<br/>PDF / XLSX / CSV / HTML .xls] --> R[Read rows<br/>pdf.js, Papa Parse, read-excel-file]
    R --> M[Guess columns<br/>you confirm]
    M --> T[Transactions]
    T --> C[Classify charges<br/>transfer fee, VAT, stamp duty, SMS…]
    C --> L[Link each fee<br/>to its transfer]
    L --> V[Drop fees the bank<br/>already reversed]
    V --> A[Check against rules<br/>in force on that date]
    A --> O[Result, letter, evidence, reminder]
```

Everything runs in the browser. There is no server, no database and no analytics. See [ARCHITECTURE.md](ARCHITECTURE.md) for the full structure.

## The sample statement

`public/samples/demo-statement.pdf` is synthetic: a fictional "Demo Bank" and a fictional shop, 1,696 transactions from January to November 2026. It is generated by `npm run demo:statement`, and a test checks that the PDF reader gets back exactly the generated data.

Two more synthetic samples show other formats, from the "More samples" links on the home page. Both are generated by `npm run demo:personas` and checked by tests:

- **Ada, a student on a fintech app** (`ada-wallet-statement.csv`): one signed "Debit/Credit" column, weekday dates. Stamp duty taken from money she received, ₦10 fees on small transfers after 1 May 2026, card maintenance after the new guide.
- **Musa, a trader** (`musa-trading-statement.xls`): a bank-portal Excel file saved as HTML, with an amount column and a DR/CR column and a current account named in the header. Account maintenance above the cap, transfer fees above the 2026 bands, card maintenance on a current account, a duplicate fee and SMS charges to query.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # rules, audit, parsing and the full PDF pipeline
npm run build
```

## Limits

- Statements differ between banks. If the columns are not found, you can pick them yourself.
- Scanned statements (pictures of pages) and old binary .xls files can't be read. Download the statement again as PDF, or save it as .xlsx or CSV.
- Transfers between your own accounts can't always be told apart from transfers to others, so the account maintenance cap is an estimate on the safe side.
- SMS charges are only flagged for review: the guide allows cost recovery without a fixed price.
- A single alert can't show everything. A transfer fee needs the alert for the transfer too, and account maintenance needs a month of payments, so the alert checker says when to use the statement instead.
- The 2026 Guide to Charges was released as an exposure draft in April 2026 with 1 May 2026 as its effective date, and was widely reported as in force from that day. In December 2026 the Senate asked the CBN for a certified copy of the final version. Findings under the 2026 guide say so, with the date and section.
- This is not legal or financial advice.

## Credits

Open-source libraries: React, Vite, Tailwind CSS, Motion, pdf.js, Papa Parse, read-excel-file, jsPDF, html-to-image, Vitest. Fonts: IBM Plex Sans and IBM Plex Mono (SIL Open Font License) via Fontsource. Rules: public CBN guides and the Nigeria Tax Act 2025.

Demo video music: "Bubbles" by HoliznaCC0, public domain (CC0 1.0), from the Free Music Archive.

## License

MIT
