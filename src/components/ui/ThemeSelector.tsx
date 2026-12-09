import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Palette } from 'lucide-react';
import { THEME_OPTIONS, useTheme } from '../../lib/theme';

interface ThemeSelectorProps {
  compact?: boolean;
  align?: 'left' | 'right';
}

export function ThemeSelector({ compact = false, align = 'right' }: ThemeSelectorProps) {
  const { theme, activeOption, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Choose optional color theme"
        aria-expanded={open}
        title={`Color theme: ${activeOption.name}`}
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line-strong bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-ink-2 transition-colors hover:bg-surface-hover hover:text-ink"
      >
        <span
          className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border border-line-strong"
          style={{ backgroundColor: activeOption.swatchBg }}
          aria-hidden="true"
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: activeOption.swatchAccent }}
          />
        </span>
        {!compact && (
          <span className="hidden sm:inline">{activeOption.name}</span>
        )}
        {compact && <Palette className="h-3.5 w-3.5 text-muted sm:hidden" aria-hidden="true" />}
        <ChevronDown className="h-3 w-3 text-muted" aria-hidden="true" />
      </button>

      {open && (
        <div
          className={`absolute top-full z-50 mt-1.5 w-64 overflow-hidden rounded-xl border border-line bg-surface p-1.5 shadow-2xl ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
          role="listbox"
          aria-label="Color theme options"
        >
          <div className="border-b border-line px-2.5 py-2">
            <p className="text-xs font-semibold text-ink">Optional Color Theme</p>
            <p className="mt-0.5 text-[11px] text-muted">
              Switch workspace & portal colors anytime.
            </p>
          </div>
          <div className="mt-1 space-y-0.5">
            {THEME_OPTIONS.map((option) => {
              const selected = option.id === theme;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    setTheme(option.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                    selected
                      ? 'bg-accent/15 text-ink'
                      : 'text-ink-2 hover:bg-surface-elevated hover:text-ink'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-line-strong shadow-xs"
                      style={{ backgroundColor: option.swatchBg }}
                      aria-hidden="true"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: option.swatchAccent }}
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink">{option.name}</p>
                      <p className="truncate text-[11px] text-muted">{option.description}</p>
                    </div>
                  </div>
                  {selected && <Check className="h-3.5 w-3.5 shrink-0 text-accent" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
