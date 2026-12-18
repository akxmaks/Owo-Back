import { toPng } from 'html-to-image';
import { forwardRef, useCallback, useRef, useState } from 'react';
import { formatNaira } from '../../domain/money.ts';
import type { Recap } from '../../domain/recap/buildRecap.ts';
import { Stamp } from '../../ui/Stamp.tsx';
import { downloadBlob } from '../claim/downloads.ts';
import { recapTitle } from './recapSlides.ts';

const FILE_NAME = 'owo-back-recap.png';

function appAddress(): string {
  return `${window.location.host}${window.location.pathname}`.replace(/\/$/, '');
}

function monthName(month: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
}

const Face = forwardRef<HTMLDivElement, { recap: Recap }>(function Face({ recap }, ref) {
  const rows = [
    { label: 'Times my bank charged me', value: recap.chargeCount.toLocaleString('en-NG') },
    { label: 'Paid in fees, levies and VAT', value: formatNaira(recap.totalFeesKobo, { whole: true }) },
    ...(recap.topMonth ? [{ label: 'Most expensive month', value: monthName(recap.topMonth.month) }] : []),
  ];

  return (
    <div ref={ref} className="@container relative flex h-[640px] w-[360px] flex-col overflow-hidden field-glow p-[8cqw] text-paper">
      <span className="text-[5cqw] font-extrabold">Owo Back</span>
      <p className="mt-[8cqw] text-[9.5cqw] font-extrabold leading-[1.02] tracking-[-0.02em]">{recapTitle(recap).replace(/^Your/, 'My')}</p>
      <dl className="mt-[7cqw] space-y-[4cqw]">
        {rows.map((row) => (
          <div key={row.label}>
            <dt className="text-[4.2cqw] text-mint">{row.label}</dt>
            <dd className="tabular text-[8.5cqw] font-extrabold leading-tight">{row.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto rounded-[3cqw] bg-paper p-[6cqw] text-ink">
        {recap.owedKobo > 0 ? (
          <>
            <p className="text-[4.4cqw] text-ink-soft">My bank may owe me</p>
            <p className="tabular text-[15cqw] font-extrabold leading-none tracking-[-0.04em] text-stamp">
              {formatNaira(recap.owedKobo, { whole: true })}
            </p>
            <div className="mt-[3cqw] text-[5cqw]">
              <Stamp label="Overcharged" size="fluid" rotate={-6} animate={false} inkTexture={false} />
            </div>
          </>
        ) : (
          <p className="text-[6cqw] font-extrabold leading-tight">My bank stayed within the rules Owo Back checks.</p>
        )}
      </div>
      <p className="mt-[5cqw] text-[3.8cqw] leading-snug text-mint">
        Check yours at {appAddress()}. Your statement never leaves your phone.
      </p>
    </div>
  );
});

export function useRecapImage(recap: Recap) {
  const face = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [new File([new Blob()], FILE_NAME, { type: 'image/png' })] });

  const share = useCallback(async () => {
    if (!face.current) return;
    setBusy(true);
    try {
      const blob = await (await fetch(await toPng(face.current, { pixelRatio: 3, cacheBust: true }))).blob();
      const file = new File([blob], FILE_NAME, { type: 'image/png' });
      if (canShareFiles) {
        await navigator.share({ files: [file] }).catch(() => undefined);
      } else {
        downloadBlob(blob, FILE_NAME);
      }
    } finally {
      setBusy(false);
    }
  }, [canShareFiles]);

  const image = (
    <div aria-hidden className="pointer-events-none fixed -left-[10000px] top-0">
      <Face ref={face} recap={recap} />
    </div>
  );

  return { image, share, busy, label: canShareFiles ? 'Share image' : 'Save image' };
}
