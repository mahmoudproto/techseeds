'use client';

import { createContext, useContext, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';

/**
 * "Read more": longer descriptions stay folded until a visitor asks for them, so the
 * site shows less text at once. The text is still in the page for search engines.
 *
 * <MoreGroup> covers one section. Every <MoreText> inside it opens and closes together,
 * with its <MoreButton>. Cards in the same page section can stay open together; opening
 * one in another section folds the open ones elsewhere, and the page is held still so
 * the opened card doesn't jump.
 */

const LABELS = {
  ar: { more: 'اقرأ المزيد', less: 'عرض أقل' },
  en: { more: 'Read more', less: 'Show less' },
} as const;

interface GroupState {
  open: boolean;
  id: string;
  toggle: (anchor: HTMLElement | null) => void;
}

const GroupContext = createContext<GroupState | null>(null);

/** Every folding part on the page, so opening one can fold the ones in other sections. */
const groups = new Map<string, () => void>();

/**
 * After something opens, if the opened item isn't fully in view (for example it sits at
 * the bottom of the screen, or a section above it just folded), scroll it gently so its
 * top shows just under the sticky header. Nothing moves if it's already in view.
 */
export function revealAfterOpen(item: Element | null, wait = 450) {
  if (!item) return;
  window.setTimeout(() => {
    const rect = item.getBoundingClientRect();
    const header = document.querySelector('.header')?.getBoundingClientRect().height ?? 70;
    const top = header + 12;
    const fits = rect.top >= top && rect.bottom <= window.innerHeight;
    if (fits) return;
    // Taller than the screen and its top already showing: leave it.
    if (rect.top >= top && rect.top < window.innerHeight * 0.4) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: window.scrollY + rect.top - top, behavior: reduce ? 'auto' : 'smooth' });
  }, wait);
}

/** The card or block a "Read more" belongs to, for scrolling it into view. */
function itemOf(anchor: HTMLElement | null): Element | null {
  return anchor?.closest('[data-more-item], .track-card, .why__card, .role, .founder, .s-head, .hero__copy, .step, .level, .skill, .jlevel') ?? anchor;
}

/** Folds every open part that sits in another page section than `anchor`. */
export function foldOtherSections(id: string, anchor: HTMLElement | null) {
  const section = anchor?.closest('section') ?? null;
  groups.forEach((close, other) => {
    if (other === id) return;
    const el = document.querySelector(`[data-more="${other}"]`);
    if (section && el?.closest('section') === section) return;
    close();
  });
}

/**
 * Lets a folding part that isn't a <MoreGroup> (the FAQ's "show all") join the rule:
 * it folds when a part in another section opens. Put the returned id in data-more.
 */
export function useSectionFold(close: () => void): string {
  const id = useId();
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    groups.set(id, () => closeRef.current());
    return () => {
      groups.delete(id);
    };
  }, [id]);
  return id;
}

export function MoreGroup({ children }: { children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    groups.set(id, () => setOpen(false));
    return () => {
      groups.delete(id);
    };
  }, [id]);

  function toggle(anchor: HTMLElement | null) {
    if (open) {
      setOpen(false);
      return;
    }
    // Cards in the same page section stay open together; open ones in other sections fold.
    foldOtherSections(id, anchor);
    setOpen(true);
    // Bring the start of what opened into view: its first folded part (so a section
    // whose button sits at the end, like the steps, lands on the first step, not the last).
    const first = document.querySelector(`[data-more="${id}"]`) as HTMLElement | null;
    const item = itemOf(first ?? anchor);
    revealAfterOpen(item, item?.hasAttribute('data-more-item') ? 750 : 450);
  }

  return <GroupContext.Provider value={{ open, id, toggle }}>{children}</GroupContext.Provider>;
}

/** True while the screen is at least `px` wide (false on the server and when not asked). */
function useWide(px?: number): boolean {
  return useSyncExternalStore(
    (change) => {
      if (!px) return () => {};
      const query = window.matchMedia(`(min-width: ${px}px)`);
      query.addEventListener('change', change);
      return () => query.removeEventListener('change', change);
    },
    () => (px ? window.matchMedia(`(min-width: ${px}px)`).matches : false),
    () => false,
  );
}

export function MoreText({
  children,
  as = 'div',
  className,
  openFrom,
}: {
  children: ReactNode;
  as?: 'div' | 'span';
  className?: string;
  /** Always open on screens at least this wide (the fold is for phones only). */
  openFrom?: number;
}) {
  const group = useContext(GroupContext);
  const wide = useWide(openFrom);
  const Tag = as;
  const open = (group?.open ?? true) || wide;
  return (
    <Tag
      className={`more${open ? ' more--open' : ''}${className ? ` ${className}` : ''}`}
      data-more={group?.id}
      aria-hidden={open ? undefined : true}
      inert={!open}
    >
      <Tag className="more__inner">{children}</Tag>
    </Tag>
  );
}

/**
 * A card that unfolds: while closed, a tap anywhere on it opens it; a green line with a
 * gently bobbing arrow under it says so. Open, the line reads "hide" and the arrow points up.
 */
export function MoreCard({
  children,
  className,
  more,
  less,
}: {
  children: ReactNode;
  className?: string;
  more: string;
  less: string;
}) {
  const group = useContext(GroupContext);
  const ref = useRef<HTMLButtonElement>(null);
  if (!group) return null;
  const { open, toggle } = group;
  return (
    <div
      className={`more-card${open ? ' more-card--open' : ''}${className ? ` ${className}` : ''}`}
      data-more-item=""
      onClick={open ? undefined : () => toggle(ref.current)}
    >
      {children}
      <button
        ref={ref}
        type="button"
        className="more-line"
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation();
          toggle(ref.current);
        }}
      >
        <span>{open ? less : more}</span>
        <svg className="more-line__arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
    </div>
  );
}

/**
 * Makes a whole card open and close its Read more when tapped anywhere (the card's own
 * Read more button still works by itself). `off` leaves the card as a plain card.
 */
export function MoreTap({ children, off = false }: { children: ReactNode; off?: boolean }) {
  const group = useContext(GroupContext);
  const ref = useRef<HTMLDivElement>(null);
  if (!group || off) return <>{children}</>;
  return (
    <div
      ref={ref}
      className="more-tap"
      onClick={(event) => {
        if ((event.target as Element).closest('button, a')) return;
        group.toggle(ref.current);
      }}
    >
      {children}
    </div>
  );
}

export function MoreButton({
  lang,
  inline = false,
  when,
}: {
  lang: 'ar' | 'en';
  inline?: boolean;
  /** Show this button only while closed, or only while open (so it can sit in two places). */
  when?: 'closed' | 'open';
}) {
  const group = useContext(GroupContext);
  const ref = useRef<HTMLButtonElement>(null);
  if (!group) return null;
  if (when === 'closed' && group.open) return null;
  if (when === 'open' && !group.open) return null;
  const text = LABELS[lang];
  return (
    <button
      ref={ref}
      type="button"
      className={`more-btn${group.open ? ' more-btn--open' : ''}${inline ? ' more-btn--inline' : ''}`}
      aria-expanded={group.open}
      onClick={() => group.toggle(ref.current)}
    >
      <span>{group.open ? text.less : text.more}</span>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </button>
  );
}
