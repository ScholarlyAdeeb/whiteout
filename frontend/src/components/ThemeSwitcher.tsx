import React from 'react';
import { ThemePreference } from '../data/whiteoutData';

interface ThemeSwitcherProps {
  theme: ThemePreference;
  onChange: (next: ThemePreference) => void;
  compact?: boolean;
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
  theme,
  onChange,
  compact = false,
}) => {
  const options: { value: ThemePreference; label: string }[] = [
    { value: 'light', label: 'Day' },
    { value: 'dark', label: 'Night' },
    { value: 'system', label: 'System' },
  ];

  return (
    <div
      role="group"
      aria-label="Theme selector"
      className={`inline-grid grid-cols-3 border border-[var(--wo-outline)] bg-[var(--wo-surface-pure)] ${
        compact ? 'h-9' : 'h-10'
      }`}
    >
      {options.map((opt, index) => {
        const active = theme === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`px-3 font-mono text-[11px] uppercase tracking-[0.08em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--wo-on-surface)] ${
              index > 0 ? 'border-l border-[var(--wo-outline)]' : ''
            } ${
              active
                ? 'bg-[var(--wo-primary)] text-[var(--wo-on-primary)] font-medium'
                : 'text-[var(--wo-on-surface-muted)] hover:text-[var(--wo-on-surface)] hover:bg-[var(--wo-surface-container)]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};
