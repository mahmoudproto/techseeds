'use client';

import { useId, useRef, useState } from 'react';
import { revealAfterOpen } from './More';

/**
 * FAQ list: each answer slides open and closed, one at a time. The first one starts open.
 * Opening a question closes the one that was open; if the new one isn't fully in view
 * afterwards, the page scrolls gently to show it.
 */
export default function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number[]>([0]);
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

  return (
    <div className="faq">
      {items.map((item, i) => {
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
      })}
    </div>
  );
}
