'use client';

/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from 'react';
import type React from 'react';

export interface DeckPhoto {
  src: string;
  caption: string;
}

export interface DeckText {
  /** Name of the deck, for screen readers. */
  label: string;
  prev: string;
  next: string;
  /** "Photo" — followed by its number */
  photo: string;
  /** "of", as in "Photo 3 of 10" */
  of: string;
}

const SWIPE = 70; // pixels a card must be dragged before it is tossed away

/**
 * A pile of printed photos: one in front, the next two peeking out behind it.
 * "Next" (arrow, swipe either way, or the arrow keys) slides the front photo out to the side
 * and tucks it back in at the bottom of the pile, so the one behind comes forward.
 * "Previous" pulls the bottom photo out and lays it back on top. The dots jump to any photo.
 */
export default function PhotoDeck({ photos, text, dir }: { photos: DeckPhoto[]; text: DeckText; dir: 'rtl' | 'ltr' }) {
  const n = photos.length;
  const [front, setFront] = useState(0);
  // which way the front photo leaves by default: the way the "next" arrow points, which is
  // also the outer side of the page (away from the section text)
  const out = dir === 'rtl' ? -1 : 1;
  const [fly, setFly] = useState(out);
  const [dx, setDx] = useState(0);
  // the photo moving to or from the bottom of the pile; `run` restarts the animation each time
  const [moving, setMoving] = useState<{ card: number; kind: 'down' | 'up'; run: number; from: number } | null>(null);
  const drag = useRef<{ x: number; y: number; on: boolean } | null>(null);
  const fmt = new Intl.NumberFormat(dir === 'rtl' ? 'ar-EG' : 'en');

  const go = (step: number, towards = out, from = 0) => {
    setFly(towards);
    const next = (front + step + n) % n;
    // forward: the old front goes to the bottom; back: the new front comes up from the bottom
    setMoving((m) => ({ card: step > 0 ? front : next, kind: step > 0 ? 'down' : 'up', run: (m?.run ?? 0) + 1, from }));
    setFront(next);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, on: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    // only a sideways drag moves the photo; up and down still scroll the page
    if (!d.on) {
      if (Math.abs(mx) < 8 || Math.abs(mx) < Math.abs(my)) return;
      d.on = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    setDx(mx);
  };
  const onPointerEnd = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.on && Math.abs(dx) > SWIPE) go(1, dx > 0 ? 1 : -1, dx);
    setDx(0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    // the arrow pointing in the reading direction goes forward
    const forward = (e.key === 'ArrowRight') === (dir === 'ltr');
    go(forward ? 1 : -1);
  };

  const dragging = dx !== 0;

  return (
    <div className="deck-wrap">
      <div
        className={`deck${dragging ? ' deck--dragging' : ''}`}
        role="region"
        aria-roledescription="carousel"
        aria-label={text.label}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onDragStart={(e) => e.preventDefault()}
        style={{ '--fly': fly } as React.CSSProperties}
      >
        {photos.map((p, i) => {
          const pos = (i - front + n) % n;
          // 0 = front, 1-2 = peeking behind, the rest lie under them at the bottom of the pile
          const cls = pos === 0 ? 'front' : pos <= 2 ? `back${pos}` : 'under';
          const anim = moving && moving.card === i ? ` deck__card--${moving.kind}${moving.run % 2}` : '';
          const style: Record<string, string | number> = { zIndex: n - pos };
          if (pos === 0 && dragging) {
            style.translate = `${dx}px 0`;
            style.rotate = `${dx / 18}deg`;
          }
          if (anim) style['--from'] = `${moving!.from}px`;
          return (
            <figure
              key={p.src}
              className={`deck__card deck__card--${cls}${anim}`}
              aria-hidden={pos !== 0}
              style={style as React.CSSProperties}
            >
              <img src={p.src} alt={pos === 0 ? p.caption : ''} loading={pos <= 2 ? 'eager' : 'lazy'} width={900} height={900} />
              <figcaption>{p.caption}</figcaption>
            </figure>
          );
        })}
      </div>

      <p className="sr-only" aria-live="polite">
        {`${text.photo} ${fmt.format(front + 1)} ${text.of} ${fmt.format(n)}`}
      </p>

      <div className="stack-nav stack-nav--deck">
        <div className="stack-nav__row">
          <button type="button" className="stack-nav__btn" onClick={() => go(-1)} aria-label={text.prev}>
            <Chevron flip={dir === 'ltr'} />
          </button>
          <div className="stack-nav__dots">
            {photos.map((p, i) => (
              <button
                key={p.src}
                type="button"
                className="stack-nav__dot"
                onClick={() => i !== front && go(i - front)}
                aria-label={`${text.photo} ${fmt.format(i + 1)}`}
                aria-current={i === front}
              >
                <span />
              </button>
            ))}
          </div>
          <button type="button" className="stack-nav__btn stack-nav__btn--next" onClick={() => go(1)} aria-label={text.next}>
            <Chevron flip={dir === 'rtl'} />
          </button>
        </div>
      </div>
    </div>
  );
}

/** Points right; flipped, points left. */
function Chevron({ flip }: { flip: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={flip ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
    </svg>
  );
}
