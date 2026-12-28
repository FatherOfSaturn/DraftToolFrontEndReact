import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';

interface HelpTooltipProps {
  /** The description shown inside the tooltip. */
  text: string;
  /** What the tooltip is about; used for the trigger's accessible name. */
  label?: string;
  className?: string;
}

interface TooltipPosition {
  left: number;
  top: number;
  width: number;
  above: boolean;
}

/**
 * Small "?" help trigger with a tooltip that works on both desktop and touch:
 * hover opens it on pointer devices, tap/click toggles it everywhere, and
 * Escape / tapping elsewhere dismisses it. Rendered in a portal with fixed
 * positioning so it is never clipped by overflow-hidden containers, and
 * clamped to the viewport on narrow screens.
 */
export function HelpTooltip({ text, label, className = '' }: HelpTooltipProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const lastPointerType = useRef<string | null>(null);
  const [pos, setPos] = useState<TooltipPosition | null>(null);
  const open = pos !== null;
  const tooltipId = useId();

  function show() {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(280, window.innerWidth - 16);
    const centered = rect.left + rect.width / 2 - width / 2;
    const left = Math.max(8, Math.min(centered, window.innerWidth - width - 8));
    const above = rect.bottom + 180 > window.innerHeight && rect.top > 180;
    const top = above ? rect.top - 8 : rect.bottom + 8;
    setPos({ left, top, width, above });
  }

  function hide() {
    setPos(null);
  }

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && triggerRef.current?.contains(event.target)) return;
      hide();
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') hide();
    }

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, [open]);

  const tooltipStyle: CSSProperties | undefined = pos
    ? {
        left: pos.left,
        top: pos.top,
        width: pos.width,
        transform: pos.above ? 'translateY(-100%)' : undefined,
      }
    : undefined;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label ? `About ${label}` : 'More information'}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        onPointerDown={(event) => {
          lastPointerType.current = event.pointerType;
        }}
        // Hover only applies to pointers that can actually hover (mouse/pen
        // hover). Touch taps emit a synthetic mouseenter before click, which
        // used to open-then-close the tooltip immediately on mobile.
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') show();
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') hide();
        }}
        onClick={() => {
          // Mouse clicks are handled by hover; touch, pen taps, and keyboard
          // activation (Enter/Space) toggle the tooltip.
          if (lastPointerType.current === 'mouse') return;
          lastPointerType.current = null;
          if (open) hide();
          else show();
        }}
        className={`inline-flex items-center text-on-surface-variant hover:text-primary cursor-help bg-transparent border-0 p-0 leading-none ${className}`}
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">help</span>
      </button>
      {open &&
        createPortal(
          <div
            id={tooltipId}
            role="tooltip"
            className="fixed z-[100] px-3 py-2 bg-surface-container-high text-on-surface text-label-sm rounded-lg border border-outline-variant/30 shadow-lg pointer-events-none"
            style={tooltipStyle}
          >
            {text}
          </div>,
          document.body
        )}
    </>
  );
}
