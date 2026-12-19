import { motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { formatNaira, naira, type Kobo } from '../../domain/money.ts';
import { CountUp } from '../../ui/CountUp.tsx';
import { Stamp } from '../../ui/Stamp.tsx';

type Mark = 'overcharge' | 'query';

interface Row {
  narration: string;
  amount: string;
  mark?: Mark;
  owed?: Kobo;
}

const ROWS: readonly Row[] = [
  { narration: 'MOBILE TRF TO ADA', amount: '3,000.00' },
  { narration: 'NIP CHARGE', amount: '10.00', mark: 'overcharge', owed: naira(10) },
  { narration: 'TRF FROM CHIKA STORES', amount: '85,000.00' },
  { narration: 'STAMP DUTY', amount: '50.00', mark: 'overcharge', owed: naira(50) },
  { narration: 'DEBIT CARD MAINT.', amount: '50.00', mark: 'overcharge', owed: naira(50) },
  { narration: 'SMS ALERT CHARGES', amount: '96.00', mark: 'query' },
];

const SOURCES = ['PDF from your bank', 'Excel export', 'Fintech app CSV'];
const CALLOUTS = [
  'Add a statement from your bank app or email. PDF, Excel or CSV.',
  'Each charge is checked on this device against the rule in force on its date.',
  'Charges that break a rule are stamped, with the CBN section. Here, ₦110.00.',
];
const ROW_MS = 520;
const MARK_MS = 720;
const FIRST_ROW_MS = 260;
const STAGE_MS = [0, 760, 620, 640];
const PULSE_MS = 3800;

type Stage = 0 | 1 | 2 | 3 | 4 | 5;

function useRun(trigger: RefObject<HTMLElement | null>) {
  const reduceMotion = useReducedMotion() === true;
  const inView = useInView(trigger, { once: true, amount: 0.35 });
  const visible = useInView(trigger, { amount: 0.2 });
  const [stage, setStage] = useState<Stage>(reduceMotion ? 5 : 0);
  const [checked, setChecked] = useState(reduceMotion ? ROWS.length : 0);
  const [round, setRound] = useState(0);
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    if (reduceMotion || !inView || stage >= 4) return;
    const timer = window.setTimeout(() => setStage((stage + 1) as Stage), STAGE_MS[stage] ?? 0);
    return () => window.clearTimeout(timer);
  }, [stage, inView, reduceMotion]);

  useEffect(() => {
    if (reduceMotion || stage !== 4) return;
    if (checked >= ROWS.length) {
      const timer = window.setTimeout(() => setStage(5), 500);
      return () => window.clearTimeout(timer);
    }
    const previous = ROWS[checked - 1];
    const wait = checked === 0 ? FIRST_ROW_MS : previous?.mark ? MARK_MS : ROW_MS;
    const timer = window.setTimeout(() => setChecked((count) => count + 1), wait);
    return () => window.clearTimeout(timer);
  }, [stage, checked, reduceMotion]);

  useEffect(() => {
    if (reduceMotion || stage !== 5 || !visible) return;
    const timer = window.setInterval(() => setPulse((value) => value + 1), PULSE_MS);
    return () => window.clearInterval(timer);
  }, [stage, visible, reduceMotion]);

  return {
    stage,
    checked,
    round,
    pulse,
    replay: () => {
      setRound((value) => value + 1);
      setChecked(0);
      setPulse(0);
      setStage(0);
    },
  };
}

function Callout({
  number,
  lit = false,
  children,
  className = '',
}: {
  number: number;
  lit?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={`flex gap-2.5 text-[0.92rem] leading-snug text-ink ${className}`}>
      <span
        className={`mono grid size-5 shrink-0 place-items-center rounded-full text-[0.68rem] font-medium text-paper transition-[background-color,box-shadow] duration-300 ${
          lit ? 'bg-flag shadow-[0_0_0_4px_var(--color-flag-wash)]' : 'bg-ink'
        }`}
      >
        {number}
      </span>
      <span>{children}</span>
    </p>
  );
}

function RadioDot({ selected, round, small = false }: { selected: boolean; round: number; small?: boolean }) {
  const reduceMotion = useReducedMotion();
  return (
    <span
      className={`grid ${small ? 'size-3' : 'size-3.5'} place-items-center rounded-full border transition-colors duration-300 ${
        selected ? 'border-flag' : 'border-ink-soft'
      }`}
    >
      {selected && (
        <motion.span
          key={round}
          className={`${small ? 'size-1.5' : 'size-2'} rounded-full bg-flag`}
          initial={reduceMotion ? false : { scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 600, damping: 22 }}
        />
      )}
    </span>
  );
}

function SourceBox({ label, selected, round }: { label: string; selected: boolean; round: number }) {
  return (
    <div
      className={`flex h-12 items-center gap-3 border bg-paper px-4 text-[0.92rem] font-medium transition-[border-color,outline-color] duration-300 ${
        selected ? 'border-flag outline outline-1 outline-flag' : 'border-line outline outline-1 outline-transparent'
      }`}
    >
      <RadioDot selected={selected} round={round} />
      {label}
    </div>
  );
}

function EngineBox({ stage, round }: { stage: Stage; round: number }) {
  const reduceMotion = useReducedMotion();
  const reached = stage >= 2;
  return (
    <div
      className={`relative border px-3 py-3 text-center transition-colors duration-500 ${reached ? 'border-flag bg-flag-wash/80' : 'border-line bg-paper'}`}
    >
      {reached && !reduceMotion && (
        <motion.span
          key={round}
          aria-hidden
          className="pointer-events-none absolute inset-0 border border-flag"
          initial={{ opacity: 0.8, scaleX: 1, scaleY: 1 }}
          animate={{ opacity: 0, scaleX: 1.08, scaleY: 1.45 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      )}
      <p className="font-semibold text-flag">Owo Back</p>
      <p className="mono mt-0.5 whitespace-nowrap text-[0.66rem] text-ink-soft">CBN 2020 · 2026 · Tax Act</p>
    </div>
  );
}

function ResultBox({ checked, round, running }: { checked: number; round: number; running: boolean }) {
  const reduceMotion = useReducedMotion();
  const done = checked >= ROWS.length;
  const owed = ROWS.slice(0, checked).reduce((sum, row) => sum + (row.owed ?? 0), 0);
  const broken = ROWS.slice(0, checked).filter((row) => row.mark === 'overcharge').length;

  return (
    <div className="border border-line bg-paper">
      <div className="flex items-baseline justify-between gap-3 border-b border-rule px-4 py-2.5">
        <span className="text-[0.92rem] font-semibold">Demo Bank statement</span>
        <span className="mono text-[0.7rem] text-ink-soft">
          {done ? `${ROWS.length} / ${ROWS.length} checked` : `${checked} / ${ROWS.length} checked`}
        </span>
      </div>
      <ol className="px-4 py-2">
        {ROWS.map((row, index) => {
          const isChecked = index < checked;
          const isCurrent = index === checked && !done;
          return (
            <li key={`${round}-${row.narration}`} className="flex h-8 items-center gap-2">
              <span className={`mono min-w-0 flex-1 truncate text-[0.74rem] ${isChecked || isCurrent ? 'text-ink' : 'text-context'}`}>
                {isCurrent && <span className="mr-1 text-flag">›</span>}
                {row.narration}
              </span>
              <span className="mono w-[4.4rem] shrink-0 text-right text-[0.74rem] text-ink-soft">{row.amount}</span>
              <span className="flex w-[6.4rem] shrink-0 justify-end">
                {isChecked &&
                  (row.mark ? (
                    <Stamp
                      label={row.mark === 'overcharge' ? 'Overcharged' : 'Query'}
                      tone={row.mark}
                      rotate={-4}
                      animate={!reduceMotion}
                      className="!text-[0.6rem]"
                    />
                  ) : (
                    <motion.svg
                      aria-label="Allowed"
                      viewBox="0 0 16 16"
                      className="size-4 text-ok"
                      initial={reduceMotion ? false : { opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                    >
                      <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
                    </motion.svg>
                  ))}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="border-t border-rule px-4 py-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="mono text-[0.72rem] text-ink-soft">{broken} of 6 break a rule</span>
          <CountUp
            value={owed}
            format={(value) => formatNaira(value)}
            durationSeconds={0.45}
            className={`mono text-[1.15rem] font-medium transition-colors ${owed > 0 ? 'text-stamp' : 'text-context'}`}
          />
        </div>
        <div className="mt-2 h-2 border border-line">
          <div
            className={`h-full bg-flag transition-[width] duration-300 ${running ? 'hatch' : ''}`}
            style={{ width: `${(checked / ROWS.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}

interface Point {
  x: number;
  y: number;
}

interface Wires {
  width: number;
  height: number;
  paths: string[];
  dots: Point[];
  arrows: Point[];
  leftDim: { x1: number; x2: number; y: number } | null;
  rightDim: { x1: number; x2: number; y: number } | null;
}

function useWires(figure: RefObject<HTMLDivElement | null>) {
  const [wires, setWires] = useState<Wires | null>(null);

  useLayoutEffect(() => {
    const root = figure.current;
    if (!root) return;
    const measure = () => {
      const base = root.getBoundingClientRect();
      if (base.width === 0) return;
      const rect = (name: string) => {
        const node = root.querySelector(`[data-wire="${name}"]`);
        if (!node) return null;
        const box = node.getBoundingClientRect();
        return {
          left: box.left - base.left,
          right: box.right - base.left,
          top: box.top - base.top,
          bottom: box.bottom - base.top,
          width: box.width,
          height: box.height,
        };
      };
      const s0 = rect('source-0');
      const s1 = rect('source-1');
      const s2 = rect('source-2');
      const engine = rect('engine');
      const result = rect('result');
      const c1 = rect('callout-1');
      const c2 = rect('callout-2');
      const c3 = rect('callout-3');
      if (!s0 || !s1 || !s2 || !engine || !result || !c1 || !c2 || !c3) return;
      const busX = s0.right + (engine.left - s0.right) * 0.45;
      const engineY = engine.top + engine.height / 2;
      const resultY = result.top + 46;
      const c1x = s0.left + s0.width * 0.62;
      const c3x = result.left + result.width * 0.66;
      const c2x = engine.left + engine.width * 0.5;
      setWires({
        width: base.width,
        height: base.height,
        paths: [
          `M ${s0.right} ${s0.top + s0.height / 2} H ${busX} V ${engineY} H ${engine.left - 2}`,
          `M ${s1.right} ${s1.top + s1.height / 2} H ${busX}`,
          `M ${s2.right} ${s2.top + s2.height / 2} H ${busX} V ${engineY}`,
          `M ${engine.right} ${engineY} H ${engine.right + 18} V ${resultY} H ${result.left - 2}`,
          `M ${c1.left} ${c1.bottom + 8} H ${c1.right} M ${c1x} ${c1.bottom + 8} V ${s0.top}`,
          `M ${c3.left} ${c3.bottom + 8} H ${c3.right} M ${c3x} ${c3.bottom + 8} V ${result.top}`,
          `M ${c2.left} ${c2.top - 8} H ${c2.right} M ${c2x} ${c2.top - 8} V ${engine.bottom}`,
        ],
        dots: [
          { x: c1x, y: s0.top },
          { x: c3x, y: result.top },
          { x: c2x, y: engine.bottom },
          { x: busX, y: engineY },
        ],
        arrows: [
          { x: engine.left - 2, y: engineY },
          { x: result.left - 2, y: resultY },
        ],
        leftDim: { x1: s2.right, x2: engine.left, y: s2.bottom + 22 },
        rightDim: { x1: engine.right + 18, x2: result.left, y: resultY - 22 },
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [figure]);

  return wires;
}

const BASE_STROKE: Record<number, { color: string; dash?: string }> = {
  0: { color: 'var(--color-context)' },
  1: { color: 'var(--color-ink-soft)', dash: '4 4' },
  2: { color: 'var(--color-ink-soft)', dash: '4 4' },
  3: { color: 'var(--color-context)' },
};
const LEADERS = [4, 6, 5];
const WIRE_DRAW = { 0: 0.62, 3: 0.55 } as const;

function Bead({ d, duration, delay = 0 }: { d: string; duration: number; delay?: number }) {
  const line = useRef<SVGPathElement>(null);
  const dot = useRef<SVGGElement>(null);

  useEffect(() => {
    const path = line.current;
    const node = dot.current;
    if (!path || !node) return;
    const total = path.getTotalLength();
    const begin = performance.now() + delay;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - begin) / duration));
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const point = path.getPointAtLength(eased * total);
      node.setAttribute('transform', `translate(${point.x} ${point.y})`);
      node.style.opacity = String(now < begin ? 0 : t > 0.9 ? (1 - t) / 0.1 : 1);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [d, duration, delay]);

  return (
    <g>
      <path ref={line} d={d} fill="none" stroke="none" />
      <g ref={dot} style={{ opacity: 0 }}>
        <circle r={8} fill="var(--color-flag)" opacity={0.16} />
        <circle r={3.5} fill="var(--color-flag)" />
      </g>
    </g>
  );
}

function WireLayer({ wires, stage, round, pulse }: { wires: Wires; stage: Stage; round: number; pulse: number }) {
  const reduceMotion = useReducedMotion();
  const reached = (index: number) => (index === 0 ? stage >= 1 : stage >= 3);
  const litLeader = (index: number) => (index === 4 ? stage === 1 : index === 6 ? stage === 2 : stage === 3 || stage === 4);
  const path0 = wires.paths[0] ?? '';
  const path3 = wires.paths[3] ?? '';

  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0" width={wires.width} height={wires.height}>
      {wires.paths.map((path, index) => {
        const base = BASE_STROKE[index];
        const leaderLit = LEADERS.includes(index) && litLeader(index);
        return (
          <path
            key={`base-${index}`}
            d={path}
            fill="none"
            stroke={base ? base.color : leaderLit ? 'var(--color-flag)' : 'var(--color-line)'}
            strokeWidth={leaderLit ? 1.5 : 1}
            strokeDasharray={base?.dash}
            style={{ transition: 'stroke 300ms, stroke-width 300ms' }}
          />
        );
      })}
      {([0, 3] as const).map(
        (index) =>
          reached(index) && (
            <motion.path
              key={`draw-${index}-${round}`}
              d={wires.paths[index]}
              fill="none"
              stroke="var(--color-flag)"
              strokeWidth={1.5}
              initial={reduceMotion ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: WIRE_DRAW[index], ease: [0.45, 0, 0.25, 1] }}
            />
          ),
      )}
      {wires.dots.map((dot, index) => {
        const lit =
          index === 3
            ? stage >= 1
            : stage >= 5
              ? false
              : index === 0
                ? stage === 1
                : index === 2
                  ? stage === 2
                  : stage === 3 || stage === 4;
        return (
          <circle
            key={`dot-${index}`}
            cx={dot.x}
            cy={dot.y}
            r={3}
            fill={lit ? 'var(--color-flag)' : 'var(--color-line)'}
            style={{ transition: 'fill 300ms' }}
          />
        );
      })}
      {wires.arrows.map((arrow, index) => {
        const on = index === 0 ? stage >= 2 : stage >= 4;
        return (
          <path
            key={`arrow-${index}`}
            d={`M ${arrow.x - 8} ${arrow.y - 5} L ${arrow.x} ${arrow.y} L ${arrow.x - 8} ${arrow.y + 5}`}
            fill="none"
            stroke={on ? 'var(--color-flag)' : 'var(--color-context)'}
            strokeWidth={1.5}
            style={{ transition: 'stroke 250ms' }}
          />
        );
      })}
      {!reduceMotion && stage === 1 && <Bead key={`bead-0-${round}`} d={path0} duration={WIRE_DRAW[0] * 1000} />}
      {!reduceMotion && stage === 3 && <Bead key={`bead-3-${round}`} d={path3} duration={WIRE_DRAW[3] * 1000} />}
      {!reduceMotion && stage === 5 && pulse > 0 && (
        <g key={`pulse-${pulse}`}>
          <Bead d={path0} duration={700} />
          <Bead d={path3} duration={620} delay={780} />
        </g>
      )}
      {[
        { dim: wires.leftDim, label: '0 bytes uploaded' },
        { dim: wires.rightDim, label: 'rule by date' },
      ].map(
        ({ dim, label }) =>
          dim && (
            <g key={label}>
              <g stroke="var(--color-ink-soft)" strokeWidth={1}>
                <path d={`M ${dim.x1} ${dim.y} H ${dim.x2}`} />
                <path
                  d={`M ${dim.x1 - 4} ${dim.y + 4} L ${dim.x1 + 4} ${dim.y - 4} M ${dim.x2 - 4} ${dim.y + 4} L ${dim.x2 + 4} ${dim.y - 4}`}
                />
                <path d={`M ${dim.x1} ${dim.y - 7} V ${dim.y + 7} M ${dim.x2} ${dim.y - 7} V ${dim.y + 7}`} />
              </g>
              <text
                x={(dim.x1 + dim.x2) / 2}
                y={dim.y - 6}
                textAnchor="middle"
                fill="var(--color-flag)"
                style={{ font: '500 11.5px var(--font-mono)' }}
              >
                {label}
              </text>
            </g>
          ),
      )}
    </svg>
  );
}

interface RunProps {
  stage: Stage;
  checked: number;
  round: number;
  pulse: number;
}

function DesktopFigure({ stage, checked, round, pulse }: RunProps) {
  const figure = useRef<HTMLDivElement>(null);
  const wires = useWires(figure);

  return (
    <div ref={figure} className="relative hidden grid-cols-[13.5rem_minmax(4.5rem,1fr)_12.5rem_minmax(4.5rem,1fr)_24rem] lg:grid">
      {wires && <WireLayer wires={wires} stage={stage} round={round} pulse={pulse} />}
      <div className="col-span-2 mb-8 flex">
        <span data-wire="callout-1" className="inline-block pr-6">
          <Callout number={1} lit={stage === 1}>
            {CALLOUTS[0]}
          </Callout>
        </span>
      </div>
      <div />
      <div className="col-span-2 mb-8 flex justify-end">
        <span data-wire="callout-3" className="inline-block pl-6">
          <Callout number={3} lit={stage === 3 || stage === 4}>
            {CALLOUTS[2]}
          </Callout>
        </span>
      </div>

      <p className="label-mono mb-2 text-ink-soft">Source · your statement</p>
      <span />
      <p className="label-mono mb-2 text-center text-ink-soft">On this device</p>
      <span />
      <p className="label-mono mb-2 text-right text-ink-soft">Result</p>

      <div className="relative z-[1] flex flex-col gap-5 pt-6">
        {SOURCES.map((label, index) => (
          <div key={label} data-wire={`source-${index}`}>
            <SourceBox label={label} selected={index === 0 && stage >= 1} round={round} />
          </div>
        ))}
      </div>
      <div />
      <div className="relative z-[1] flex items-center">
        <div data-wire="engine" className="w-full">
          <EngineBox stage={stage} round={round} />
        </div>
      </div>
      <div />
      <div data-wire="result" className="relative z-[1]">
        <ResultBox checked={checked} round={round} running={stage === 4} />
      </div>

      <div />
      <div className="col-span-3 mt-10 flex justify-center">
        <span data-wire="callout-2" className="inline-block px-6">
          <Callout number={2} lit={stage === 2}>
            {CALLOUTS[1]}
          </Callout>
        </span>
      </div>
      <div />
    </div>
  );
}

function PhoneFigure({ stage, checked, round }: RunProps) {
  const lit = [stage === 1, stage === 2, stage === 3 || stage === 4];
  return (
    <div className="lg:hidden">
      <p className="label-mono mb-2 text-ink-soft">Source · your statement</p>
      <div className="grid grid-cols-3 gap-2">
        {['PDF', 'Excel', 'CSV'].map((label, index) => {
          const selected = index === 0 && stage >= 1;
          return (
            <div
              key={label}
              className={`flex h-10 items-center justify-center gap-2 border bg-paper text-sm font-medium transition-colors duration-300 ${
                selected ? 'border-flag outline outline-1 outline-flag' : 'border-line'
              }`}
            >
              <RadioDot selected={selected} round={round} small />
              {label}
            </div>
          );
        })}
      </div>
      <PhoneWire number={1} label="0 bytes uploaded" reached={stage >= 1} lit={lit[0] === true} round={round} />
      <EngineBox stage={stage} round={round} />
      <PhoneWire number={2} label="rule by date" reached={stage >= 3} lit={lit[1] === true} round={round} />
      <ResultBox checked={checked} round={round} running={stage === 4} />
      <ol className="mt-6 space-y-3">
        {CALLOUTS.map((text, index) => (
          <li key={text}>
            <Callout number={index + 1} lit={lit[index] === true}>
              {text}
            </Callout>
          </li>
        ))}
      </ol>
    </div>
  );
}

function PhoneWire({
  number,
  label,
  reached,
  lit,
  round,
}: {
  number: number;
  label: string;
  reached: boolean;
  lit: boolean;
  round: number;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <div className="relative mx-auto flex h-12 w-full items-center justify-center">
      <span aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-context" />
      {reached && (
        <motion.span
          key={round}
          aria-hidden
          className="absolute inset-y-0 left-1/2 w-px origin-top bg-flag"
          initial={reduceMotion ? false : { scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: 0.55, ease: [0.45, 0, 0.25, 1] }}
        />
      )}
      {reached && !reduceMotion && (
        <motion.span
          key={`bead-${round}`}
          aria-hidden
          className="absolute left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-flag shadow-[0_0_0_4px_rgb(76_34_184/0.16)]"
          initial={{ top: '0%', opacity: 1 }}
          animate={{ top: '100%', opacity: [1, 1, 0] }}
          transition={{ duration: 0.6, ease: [0.45, 0, 0.25, 1] }}
        />
      )}
      <span
        aria-hidden
        className={`absolute bottom-0 left-1/2 z-10 size-2 -translate-x-1/2 translate-y-1/2 rotate-45 border-b border-r transition-colors duration-300 ${
          reached ? 'border-flag' : 'border-context'
        }`}
      />
      <span className="mono absolute left-[calc(50%+1.25rem)] text-[0.7rem] text-flag">{label}</span>
      <span
        className={`mono absolute right-[calc(50%+1.25rem)] grid size-5 place-items-center rounded-full text-[0.68rem] text-paper transition-[background-color,box-shadow] duration-300 ${
          lit ? 'bg-flag shadow-[0_0_0_4px_var(--color-flag-wash)]' : 'bg-ink'
        }`}
      >
        {number}
      </span>
    </div>
  );
}

export function HeroFigure() {
  const root = useRef<HTMLElement>(null);
  const { stage, checked, round, pulse, replay } = useRun(root);
  const reduceMotion = useReducedMotion();

  return (
    <figure ref={root} aria-label="Figure 1: a statement checked on your phone, charge by charge" className="relative">
      <DesktopFigure stage={stage} checked={checked} round={round} pulse={pulse} />
      <PhoneFigure stage={stage} checked={checked} round={round} pulse={pulse} />
      <figcaption className="mt-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={replay}
          disabled={stage !== 5 || reduceMotion === true}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-flag disabled:opacity-40"
        >
          <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
            <path d="M3 8a5 5 0 1 0 1.5-3.6M3 2.5v2.5h2.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
          </svg>
          Run again
        </button>
        <span className="label-mono text-right text-ink-soft">
          Fig. 1<span className="hidden sm:inline"> — one statement, checked on your phone</span>
        </span>
      </figcaption>
    </figure>
  );
}
