'use client';

import { useId, useRef, useState } from 'react';
import { foldOtherSections, revealAfterOpen, useSectionFold } from './More';

/** How many questions show before "show all". */
const SHOWN = 3;

/**
 * FAQ list: each answer slides open and closed, one at a time. The first one starts open.
 * Opening a question closes the one that was open; if the new one isn't fully in view
 * afterwards, the page scrolls gently to show it. Only the first three questions show
 * at first; a green line with a bobbing arrow unfolds the rest.
 */
export default function Faq({ items, more, less }: { items: { q: string; a: string }[]; more: string; less: string }) {
  const [open, setOpen] = useState<number[]>([0]);
  const [all, setAll] = useState(false);
  // Like every other Read more: opening one in another section folds the questions back.
  const foldId = useSectionFold(() => {
    setAll(false);
    setOpen((cur) => cur.filter((i) => i < SHOWN));
  });
  const allButton = useRef<HTMLButtonElement>(null);
  const id = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function toggle(i: number) {
    if (open.includes(i)) {
      setOpen([]);
      return;
    }
    setOpen([i]);
    revealAfterOpen(buttons.current[i]?.closest('.faq__item') ?? null);
  }

  function toggleAll() {
    if (all) {
      setAll(false);
      setOpen((cur) => cur.filter((i) => i < SHOWN));
      return;
    }
    setAll(true);
    foldOtherSections(foldId, allButton.current);
    revealAfterOpen(buttons.current[SHOWN]?.closest('.faq__item') ?? null, 750);
  }

  function renderItem(item: { q: string; a: string }, i: number) {
        const on = open.includes(i);
        return (
          <div className={`faq__item${on ? ' faq__item--open' : ''}`} key={item.q}>
            <h3 className="faq__q">
              <button
                type="button"
                id={`${id}-q${i}`}
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                aria-expanded={on}
                aria-controls={`${id}-a${i}`}
                onClick={() => toggle(i)}
              >
                <span>{item.q}</span>
                <span className="faq__icon" aria-hidden="true" />
              </button>
            </h3>
            <div className="faq__panel" id={`${id}-a${i}`} role="region" aria-labelledby={`${id}-q${i}`} inert={!on}>
              <div className="faq__inner">
                <p>{item.a}</p>
              </div>
            </div>
          </div>
        );
  }

  const rest = items.slice(SHOWN);
  return (
    <div className="faq">
      {items.slice(0, SHOWN).map((item, i) => renderItem(item, i))}
      {rest.length > 0 && (
        <>
          <div className={`faq__rest${all ? ' faq__rest--open' : ''}`} data-more={foldId} inert={!all} aria-hidden={all ? undefined : true}>
            <div className="faq__rest-inner">{rest.map((item, i) => renderItem(item, i + SHOWN))}</div>
          </div>
          <button ref={allButton} type="button" className={`more-line faq__all${all ? ' faq__all--open' : ''}`} aria-expanded={all} onClick={toggleAll}>
            <span>{all ? less : more}</span>
            <svg className="more-line__arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
}
