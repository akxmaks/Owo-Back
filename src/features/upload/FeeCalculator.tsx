import { useId, useRef, useState } from 'react';
import { formatLongDate, todayIso } from '../../domain/dates.ts';
import { formatNaira, naira, type Kobo } from '../../domain/money.ts';
import { GUIDE_2020_FROM } from '../../domain/rules/sources.ts';
import { overchargeOn, transferCost, type TransferCost } from '../../domain/rules/transferCost.ts';
import { ExternalIcon } from '../../ui/ExternalIcon.tsx';
import { SheetHeader } from '../../ui/SheetHeader.tsx';
import { Stamp } from '../../ui/Stamp.tsx';
import { useSheet, vars } from '../../ui/useSheet.ts';
import { AmountRuler } from './AmountRuler.tsx';
import { FeeHistory } from './FeeHistory.tsx';

const AMOUNTS = [3_000, 20_000, 150_000];
const DATES: readonly { label: string; date: () => string }[] = [
  { label: 'Today', date: todayIso },
  { label: 'March 2026', date: () => '2026-03-16' },
  { label: '2025', date: () => '2025-06-16' },
];
const BAND_LABELS = ['Up to ₦5,000', '₦5,001 to ₦50,000', 'Above ₦50,000'];

function parseNaira(text: string): Kobo | null {
  const cleaned = text.replace(/[^\d.]/g, '');
  if (cleaned === '' || cleaned === '.') return null;
  const value = Number.parseFloat(cleaned);
  if (!Number.isFinite(value) || value < 0 || value > 10_000_000_000) return null;
  return naira(value);
}

function groupDigits(text: string): string {
  const cleaned = text.replace(/[^\d.]/g, '');
  const [whole = '', ...rest] = cleaned.split('.');
  const grouped = whole.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return rest.length > 0 ? `${grouped}.${rest.join('').slice(0, 2)}` : grouped;
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label-mono text-ink-soft">
        {label}
      </label>
      <div className="mt-2">{children}</div>
      {hint && <p className="mt-1.5 text-sm text-ink-soft">{hint}</p>}
    </div>
  );
}

function MoneyInput({
  id,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="flex h-12 items-center border border-line bg-paper focus-within:outline focus-within:outline-2 focus-within:outline-flag">
      <span aria-hidden className="mono grid h-full w-11 shrink-0 place-items-center border-r border-rule text-ink-soft">
        ₦
      </span>
      <input
        id={id}
        value={value}
        inputMode="decimal"
        autoComplete="off"
        placeholder={placeholder}
        onChange={(event) => onChange(groupDigits(event.target.value))}
        className="mono h-full min-w-0 flex-1 bg-transparent px-3 text-[1rem] text-ink placeholder:text-context focus:outline-none"
      />
    </div>
  );
}

function Pick({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`h-8 rounded-[2px] px-2.5 text-[0.8rem] font-medium ring-1 transition-colors ${
        active ? 'bg-flag text-paper ring-flag' : 'bg-paper text-ink ring-rule hover:ring-line'
      }`}
    >
      {children}
    </button>
  );
}

function bandPosition(amount: Kobo, band: number): number {
  const edges = [naira(100), naira(5_000), naira(50_000), Math.max(naira(500_000), amount * 1.25)];
  const low = edges[band] ?? 1;
  const high = edges[band + 1] ?? low * 10;
  const fraction = (Math.log(Math.max(amount, low)) - Math.log(low)) / (Math.log(high) - Math.log(low));
  return Math.min(0.94, Math.max(0.06, fraction));
}

function Bands({ cost, amount }: { cost: TransferCost; amount: Kobo }) {
  return (
    <div className="px-5 pb-2 pt-5 sm:px-6">
      <div className="grid grid-cols-3 border border-line">
        {cost.bands.map((band, index) => {
          const active = index === cost.band;
          return (
            <div
              key={index}
              className={`relative min-w-0 px-2.5 py-2.5 transition-colors duration-300 ${index > 0 ? 'border-l border-line' : ''} ${
                active ? 'bg-flag-wash' : 'bg-paper'
              }`}
            >
              <p className={`text-[0.7rem] leading-tight ${active ? 'text-flag' : 'text-ink-soft'}`}>{BAND_LABELS[index]}</p>
              <p className={`mono mt-1 text-[0.95rem] ${active ? 'font-medium text-flag' : 'text-ink'}`}>
                {band.fee === 0 ? 'Free' : formatNaira(band.fee, { whole: true })}
              </p>
              {active && (
                <span
                  aria-hidden
                  className="absolute -bottom-[7px] size-3 -translate-x-1/2 rotate-45 border-b border-r border-flag bg-paper transition-[left] duration-300"
                  style={{ left: `${bandPosition(amount, index) * 100}%` }}
                />
              )}
            </div>
          );
        })}
      </div>
      <p className="mono mt-3 text-[0.72rem] text-ink-soft">
        Transfer fee by amount · CBN {cost.ruleSet} guide{cost.ruleSet === '2026' ? ', from 1 May 2026' : ''}
      </p>
    </div>
  );
}

function Line({ label, value, note, strong = false }: { label: string; value: string; note?: string; strong?: boolean }) {
  return (
    <div className={strong ? 'pt-3' : ''}>
      <div className={`flex items-baseline gap-2 ${strong ? 'text-[1rem] font-semibold text-ink' : 'text-sm text-ink-soft'}`}>
        <dt className="shrink-0">{label}</dt>
        <span aria-hidden className="mb-1 min-w-4 flex-1 border-b border-dotted border-context" />
        <dd className={`mono shrink-0 text-right ${strong ? 'text-[1.15rem] text-ink' : 'text-ink'}`}>{value}</dd>
      </div>
      {note && <p className="mt-0.5 text-[0.78rem] text-ink-soft">{note}</p>}
    </div>
  );
}

function Verdict({ charged, cost }: { charged: Kobo; cost: TransferCost }) {
  const excess = overchargeOn(charged, cost);
  return (
    <div
      className={`flex items-center justify-between gap-4 border-t px-5 py-4 sm:px-6 ${excess > 0 ? 'border-stamp/30 bg-stamp-wash/60' : 'border-rule bg-flag-wash/50'}`}
    >
      <div className="min-w-0">
        <p className="text-sm text-ink-soft">Your bank took {formatNaira(charged)}</p>
        <p className={`mt-0.5 font-semibold ${excess > 0 ? 'text-stamp' : 'text-ink'}`}>
          {excess > 0 ? `${formatNaira(excess)} more than the rules allow` : 'Within the limit for this transfer'}
        </p>
      </div>
      <Stamp
        key={excess > 0 ? 'over' : 'fine'}
        className="shrink-0 whitespace-nowrap"
        label={excess > 0 ? 'Overcharged' : 'Within limit'}
        tone={excess > 0 ? 'overcharge' : 'fact'}
        rotate={-6}
        haptic={excess > 0}
      />
    </div>
  );
}

export function FeeCalculator() {
  const id = useId();
  const [amountText, setAmountText] = useState('20,000');
  const [chargedText, setChargedText] = useState('');
  const [date, setDate] = useState(todayIso);
  const box = useRef<HTMLDivElement>(null);
  const boxClass = useSheet(box, 0.25);

  const amount = parseNaira(amountText);
  const charged = parseNaira(chargedText);
  const safeDate = date >= GUIDE_2020_FROM && date <= todayIso() ? date : todayIso();
  const cost = amount !== null && amount > 0 ? transferCost(amount, safeDate) : null;

  return (
    <section id="fees" aria-labelledby="fees-title" className="scroll-mt-20">
      <SheetHeader label="Transfer check" sheet={6} total={8} />
      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-14">
        <div className="min-w-0">
          <h2 id="fees-title" className="text-[clamp(1.75rem,3.6vw,2.6rem)] leading-[1.12] tracking-[-0.02em]">
            What should one transfer cost?
          </h2>
          <p className="mt-2 max-w-[58ch] leading-relaxed text-ink-soft">
            Type a transfer from your bank app. You see the most a bank may take for it on that day, and whether your bank took more.
          </p>
          <div className="mt-6 grid gap-5 border border-line bg-paper p-4 sm:p-5">
            <Field id={`${id}-amount`} label="Amount sent">
              <MoneyInput id={`${id}-amount`} value={amountText} onChange={setAmountText} placeholder="20,000" />
              <div className="mt-2 flex flex-wrap gap-2">
                {AMOUNTS.map((value) => (
                  <Pick key={value} active={amount === naira(value)} onClick={() => setAmountText(value.toLocaleString('en-NG'))}>
                    {formatNaira(naira(value), { whole: true })}
                  </Pick>
                ))}
              </div>
              <AmountRuler amount={amount} onPick={(value) => setAmountText(value.toLocaleString('en-NG'))} />
            </Field>
            <Field id={`${id}-date`} label="Date of the transfer">
              <input
                id={`${id}-date`}
                type="date"
                value={date}
                min={GUIDE_2020_FROM}
                max={todayIso()}
                onChange={(event) => setDate(event.target.value || todayIso())}
                className="mono h-12 w-full border border-line bg-paper px-3 text-[1rem] text-ink focus:outline focus:outline-2 focus:outline-flag"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {DATES.map((entry) => (
                  <Pick key={entry.label} active={safeDate === entry.date()} onClick={() => setDate(entry.date())}>
                    {entry.label}
                  </Pick>
                ))}
              </div>
            </Field>
            <Field
              id={`${id}-charged`}
              label="What your bank took (optional)"
              hint="Fee, VAT and stamp duty together, from your alert or statement."
            >
              <MoneyInput id={`${id}-charged`} value={chargedText} onChange={setChargedText} placeholder="60.75" />
            </Field>
          </div>
        </div>

        <div ref={box} className={`min-w-0 ${boxClass}`}>
          <div className="arrive border border-line bg-paper" aria-live="polite">
            <div className="flex items-baseline justify-between gap-3 border-b border-rule px-5 py-3 sm:px-6">
              <p className="label-mono text-ink-soft">Transfer check</p>
              <p className="mono text-[0.72rem] text-ink-soft">{formatLongDate(safeDate)}</p>
            </div>
            {cost && amount !== null ? (
              <>
                <Bands cost={cost} amount={amount} />
                <dl className="space-y-2 px-5 pb-5 pt-4 sm:px-6">
                  <Line label="Transfer fee" value={cost.fee === 0 ? 'Free' : formatNaira(cost.fee)} />
                  <Line label="VAT, 7.5% of the fee" value={formatNaira(cost.vat)} />
                  <Line
                    label="Stamp duty"
                    value={formatNaira(cost.stampDuty)}
                    note={
                      cost.stampDuty > 0
                        ? 'Paid by the sender on ₦10,000 and above, since 1 January 2026.'
                        : cost.receiverLevy > 0
                          ? 'Before 2026 the receiver paid a ₦50 levy instead, not you.'
                          : safeDate >= '2026-01-01'
                            ? 'None below ₦10,000.'
                            : undefined
                    }
                  />
                  <div className="border-t border-rule" />
                  <Line label={`Most your bank may take`} value={formatNaira(cost.total)} strong />
                </dl>
                {charged !== null && <Verdict charged={charged} cost={cost} />}
                <FeeHistory amount={amount} date={safeDate} />
                <a
                  href={cost.feeSource.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mono flex items-start gap-1.5 border-t border-rule px-5 py-3 text-[0.72rem] leading-relaxed text-flag hover:bg-flag-wash sm:px-6"
                >
                  <span className="min-w-0">{cost.feeSource.section}</span>
                  <ExternalIcon className="mt-0.5 size-3 shrink-0" />
                </a>
              </>
            ) : (
              <p className="px-5 py-10 text-center text-ink-soft sm:px-6">Type the amount you sent to see its limit.</p>
            )}
          </div>
          <p className="fade mt-3 text-sm text-ink-soft" style={vars({ '--at': '300ms' })}>
            Card and USSD transfers can have other fees. This checks bank transfers only.
          </p>
        </div>
      </div>
    </section>
  );
}
