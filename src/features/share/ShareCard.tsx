import { toPng } from 'html-to-image';
import { forwardRef, useRef, useState } from 'react';
import { formatNaira, type Kobo } from '../../domain/money.ts';
import { Button } from '../../ui/Button.tsx';
import { Stamp } from '../../ui/Stamp.tsx';
import { downloadBlob } from '../claim/downloads.ts';

function appUrl(): string {
  return `${window.location.origin}${window.location.pathname}`;
}

const CardFace = forwardRef<HTMLDivElement, { owedKobo: Kobo }>(function CardFace({ owedKobo }, ref) {
  return (
    <div ref={ref} className="keep-day @container w-full">
      <div className="relative flex aspect-[1200/630] w-full flex-col justify-between overflow-hidden blueprint-field p-[5cqw]">
        <span className="text-[2.6cqw] font-semibold text-paper">Owo Back</span>
        <div className="w-[80cqw] rounded-[0.5cqw] bg-paper px-[4cqw] py-[3cqw]">
          <p className="text-[2.4cqw] text-ink-soft">My bank may owe me</p>
          <div className="mt-[0.6cqw] flex items-end gap-x-[3cqw]">
            <span className="mono text-[7.6cqw] font-medium leading-none tracking-[-0.05em] text-stamp">
              {formatNaira(owedKobo, { whole: true })}
            </span>
            <span className="mb-[1cqw] text-[3cqw]">
              <Stamp label="Overcharged" size="fluid" rotate={-9} animate={false} inkTexture={false} />
            </span>
          </div>
          <p className="mt-[1.6cqw] text-[2cqw] text-ink">Charges checked against the CBN Guide to Charges.</p>
        </div>
        <span className="text-[2cqw] font-medium text-mint">Check your own statement. It never leaves your phone.</span>
      </div>
    </div>
  );
});

export function ShareCard({ owedKobo }: { owedKobo: Kobo }) {
  const face = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);

  const saveImage = async () => {
    if (!face.current) return;
    setSaving(true);
    try {
      const dataUrl = await toPng(face.current, { pixelRatio: 1200 / face.current.offsetWidth, cacheBust: true });
      downloadBlob(await (await fetch(dataUrl)).blob(), 'owo-back.png');
    } finally {
      setSaving(false);
    }
  };

  const postText = `My bank may owe me ${formatNaira(owedKobo, { whole: true })} in charges the CBN guide doesn't allow. Check your own statement, it never leaves your phone:`;
  const postUrl = `https://x.com/intent/post?text=${encodeURIComponent(postText)}&url=${encodeURIComponent(appUrl())}`;

  return (
    <div>
      <div className="overflow-hidden rounded-[3px] ring-1 ring-line">
        <CardFace ref={face} owedKobo={owedKobo} />
      </div>
      <p className="mt-3 text-sm text-ink-soft">The image shows only the amount. No names, banks or account numbers.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button tone="quiet" disabled={saving} onClick={saveImage}>
          {saving ? 'Saving image…' : 'Save image'}
        </Button>
        <a
          href={postUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-12 items-center rounded-[3px] bg-ink px-6 font-semibold text-paper hover:bg-ink-soft"
        >
          Post on X
        </a>
      </div>
    </div>
  );
}
