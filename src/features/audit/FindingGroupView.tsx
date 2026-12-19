import { useState } from 'react';
import { formatLongDate } from '../../domain/dates.ts';
import { formatNaira } from '../../domain/money.ts';
import { isFee, type ClassifiedTransaction } from '../../domain/transaction.ts';
import { Stamp } from '../../ui/Stamp.tsx';
import type { FindingGroup } from './summarize.ts';

const PAGE = 12;

interface FindingGroupViewProps {
  group: FindingGroup;
  byId: ReadonlyMap<string, ClassifiedTransaction>;
}

export function FindingGroupView({ group, byId }: FindingGroupViewProps) {
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const isReview = group.severity === 'review';
  const source = group.findings[0]!.source;
  const count = group.findings.length;

  return (
    <li className="border-b border-rule last:border-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="grid w-full grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 px-5 py-4 text-left hover:bg-paper-shade sm:px-6"
      >
        <span className="text-[1.05rem] font-semibold leading-snug">{group.title}</span>
        <span className={`mono text-right text-[1.02rem] font-medium ${isReview ? 'text-query' : 'text-stamp'}`}>
          {formatNaira(group.amountKobo)}
        </span>
        <span className="text-sm text-ink-soft">
          {isReview ? 'Ask your bank to explain' : `${count} ${count === 1 ? 'case' : 'cases'}`}
          <span aria-hidden className={`ml-2 inline-block transition-transform ${open ? 'rotate-90' : ''}`}>
            ›
          </span>
        </span>
        {isReview && <Stamp label="Query" tone="query" animate={false} className="justify-self-end" />}
      </button>

      {open && (
        <div className="px-5 pb-5 sm:px-6">
          <p className="text-sm leading-relaxed text-ink-soft">
            Rule:{' '}
            <a href={source.url} target="_blank" rel="noreferrer" className="font-medium text-flag underline underline-offset-2">
              {source.document}
            </a>
            , {source.section}.
          </p>
          <ul className="mt-3 divide-y divide-rule ring-1 ring-rule">
            {group.findings.slice(0, limit).map((item) => {
              const fee = item.evidence.map((id) => byId.get(id)).find((row) => row && isFee(row));
              return (
                <li key={item.id} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-4 py-3 text-sm">
                  <span className="font-medium">{formatLongDate(item.date)}</span>
                  {!isReview && <span className="mono text-right text-[0.88rem] font-medium">{formatNaira(item.amountKobo)}</span>}
                  {fee && <span className="col-span-2 truncate text-ink-soft">{fee.narration}</span>}
                  <span className="col-span-2 leading-relaxed">{item.explanation}</span>
                </li>
              );
            })}
          </ul>
          {count > limit && (
            <button
              type="button"
              onClick={() => setLimit((value) => value + PAGE * 4)}
              className="mt-3 text-sm font-semibold text-flag underline underline-offset-2"
            >
              Show {Math.min(PAGE * 4, count - limit)} more of {count - limit}
            </button>
          )}
        </div>
      )}
    </li>
  );
}
