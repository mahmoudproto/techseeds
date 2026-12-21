'use client';

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

/**
 * "Read more": longer descriptions stay folded until a visitor asks for them, so the
 * site shows less text at once. The text is still in the page for search engines.
 *
 * <MoreGroup> covers one section. Every <MoreText> inside it opens and closes together,
 * with the section's one <MoreButton>. Only one section is open at a time: opening one
 * folds any other, and the page is held still so the opened section doesn't jump.
 */

const LABELS = {
  ar: { more: 'اقرأ المزيد', less: 'عرض أقل' },
  en: { more: 'Read more', less: 'Show less' },
} as const;

interface GroupState {
  open: boolean;
  instant: boolean;
  id: string;
  toggle: (anchor: HTMLElement | null) => void;
}

const GroupContext = createContext<GroupState | null>(null);

/** Every section on the page, so opening one can fold the others. */
const groups = new Map<string, (instant: boolean) => void>();

export function MoreGroup({ children }: { children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [instant, setInstant] = useState(false);

  useEffect(() => {
    groups.set(id, (now) => {
      setInstant(now);
      setOpen(false);
    });
    return () => {
      groups.delete(id);
    };
  }, [id]);

  // A fold done in one step goes back to the smooth version straight after.
  useEffect(() => {
    if (!instant) return;
    const frame = requestAnimationFrame(() => setInstant(false));
    return () => cancelAnimationFrame(frame);
  }, [instant]);

  function toggle(anchor: HTMLElement | null) {
    if (open) {
      setInstant(false);
      setOpen(false);
      return;
    }
    // Fold the other sections at once, then scroll by however much the page moved,
    // so this section stays exactly where the visitor is looking.
    const before = anchor?.getBoundingClientRect().top ?? 0;
    flushSync(() => {
      groups.forEach((close, other) => {
        if (other !== id) close(true);
      });
    });
    const after = anchor?.getBoundingClientRect().top ?? 0;
    if (after !== before) window.scrollBy(0, after - before);
    setInstant(false);
    setOpen(true);
  }

  return <GroupContext.Provider value={{ open, instant, id, toggle }}>{children}</GroupContext.Provider>;
}

export function MoreText({
  children,
  as = 'div',
  className,
}: {
  children: ReactNode;
  as?: 'div' | 'span';
  className?: string;
}) {
  const group = useContext(GroupContext);
  const Tag = as;
  const open = group?.open ?? true;
  return (
    <Tag
      className={`more${open ? ' more--open' : ''}${group?.instant ? ' more--instant' : ''}${className ? ` ${className}` : ''}`}
      id={group ? `${group.id}-text` : undefined}
      aria-hidden={open ? undefined : true}
      inert={!open}
    >
      <Tag className="more__inner">{children}</Tag>
    </Tag>
  );
}

/** A whole card that opens and closes its section when tapped, with the same arrow. */
export function MoreToggle({ children, className }: { children: ReactNode; className?: string }) {
  const group = useContext(GroupContext);
  const ref = useRef<HTMLButtonElement>(null);
  if (!group) return null;
  return (
    <button
      ref={ref}
      type="button"
      className={`more-toggle${group.open ? ' more-toggle--open' : ''}${className ? ` ${className}` : ''}`}
      aria-expanded={group.open}
      onClick={() => group.toggle(ref.current)}
    >
      {children}
      <span className="more-toggle__arrow" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </span>
    </button>
  );
}

export function MoreButton({ lang }: { lang: 'ar' | 'en' }) {
  const group = useContext(GroupContext);
  const ref = useRef<HTMLButtonElement>(null);
  if (!group) return null;
  const text = LABELS[lang];
  return (
    <button
      ref={ref}
      type="button"
      className={`more-btn${group.open ? ' more-btn--open' : ''}`}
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
