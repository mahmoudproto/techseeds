'use client';

import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

/**
 * FAQ list: each answer slides open and closed, one at a time. The first one starts open.
 * Opening a question closes the one that was open, at once, and the page is held still so
 * the new question stays where it was tapped.
 */
export default function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number[]>([0]);
  const [instant, setInstant] = useState<number[]>([]);
  const id = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function toggle(i: number) {
    if (open.includes(i)) {
      setInstant([]);
      setOpen([]);
      return;
    }
    const anchor = buttons.current[i];
    const before = anchor?.getBoundingClientRect().top ?? 0;
    flushSync(() => {
      setInstant(open);
      setOpen([]);
    });
    const after = anchor?.getBoundingClientRect().top ?? 0;
    if (after !== before) window.scrollBy(0, after - before);
    requestAnimationFrame(() => setInstant([]));
    setOpen([i]);
  }

  return (
    <div className="faq">
      {items.map((item, i) => {
        const on = open.includes(i);
        return (
          <div className={`faq__item${on ? ' faq__item--open' : ''}${instant.includes(i) ? ' faq__item--instant' : ''}`} key={item.q}>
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
