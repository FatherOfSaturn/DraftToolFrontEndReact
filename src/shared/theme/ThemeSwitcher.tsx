import { useEffect, useRef, useState } from 'react';
import { useTheme, type ThemeDefinition } from './ThemeContext';

interface ThemeSwitcherProps {
  /**
   * `icon` renders the compact palette button + dropdown used in the top
   * navigation. `inline` renders an expandable theme list, used in the
   * mobile slide-out menu.
   */
  variant?: 'icon' | 'inline';
}

export function ThemeSwitcher({ variant = 'icon' }: ThemeSwitcherProps) {
  const { theme, setTheme, themes } = useTheme();
  const [open, setOpen] = useState(false);
  const [inlineOpen, setInlineOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const groups: Array<{ label: string; items: ThemeDefinition[] }> = [
    { label: 'Dark', items: themes.filter((t) => t.group === 'dark') },
    { label: 'Light', items: themes.filter((t) => t.group === 'light') },
  ];

  if (variant === 'inline') {
    const currentTheme = themes.find((t) => t.id === theme);
    return (
      <div className="flex flex-col gap-1">
        <button
          type="button"
          aria-expanded={inlineOpen}
          onClick={() => setInlineOpen((v) => !v)}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-label-md font-label-md text-on-surface hover:bg-surface-container-highest/50 transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">palette</span>
          <span className="flex-1 text-left">Theme</span>
          <span className="font-label-sm text-label-sm text-on-surface-variant">
            {currentTheme?.name}
          </span>
          <span className="material-symbols-outlined text-[20px]">
            {inlineOpen ? 'expand_less' : 'expand_more'}
          </span>
        </button>

        {inlineOpen && (
          <div className="ml-4 mt-1 pl-2 border-l border-outline-variant/20 flex flex-col gap-1">
            {groups.map((group) => (
              <div key={group.label}>
                <div className="px-3 pt-1 pb-0.5 font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant">
                  {group.label}
                </div>
                {group.items.map((t) => {
                  const active = t.id === theme;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      aria-pressed={active}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left font-label-md text-label-md transition-colors ${
                        active
                          ? 'bg-primary/10 text-primary'
                          : 'text-on-surface-variant hover:bg-surface-container-highest/50 hover:text-on-surface'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border shrink-0"
                        style={{
                          background: 'var(--color-background)',
                          borderColor: active ? 'var(--color-primary)' : 'var(--color-outline-variant)',
                        }}
                      />
                      <span className="flex-grow">{t.name}</span>
                      {active && <span className="material-symbols-outlined text-[18px]">check</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="relative"
      ref={rootRef}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-label="Change theme"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center justify-center w-10 h-10 rounded-lg hover:bg-surface-container-highest/50 transition-colors"
      >
        <span className="material-symbols-outlined text-on-surface text-[24px]">palette</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 w-56 pt-2">
          <div className="bg-surface-container-high border border-outline-variant/30 rounded-xl shadow-xl py-2">
            {groups.map((group) => (
              <div key={group.label}>
                <div className="px-4 pt-2 pb-1 font-label-sm text-label-sm text-on-surface-variant">
                  {group.label}
                </div>
                {group.items.map((t) => {
                  const active = t.id === theme;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTheme(t.id);
                        setOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-2 text-left font-label-md text-label-md transition-colors ${
                        active
                          ? 'text-primary'
                          : 'text-on-surface hover:bg-surface-container-highest/50'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border"
                        style={{
                          background: 'var(--color-background)',
                          borderColor: active ? 'var(--color-primary)' : 'var(--color-outline-variant)',
                        }}
                      />
                      <span className="flex-grow">{t.name}</span>
                      {active && <span className="material-symbols-outlined text-[18px]">check</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
