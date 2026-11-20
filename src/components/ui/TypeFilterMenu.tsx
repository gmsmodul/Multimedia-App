import React from 'react';

export interface TypeFilterMenuOption {
  value: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
  dividerBefore?: boolean;
}

interface TypeFilterMenuProps {
  title?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: TypeFilterMenuOption[];
  resetValue?: string;
  footer?: React.ReactNode;
}

export const TypeFilterMenu: React.FC<TypeFilterMenuProps> = ({
  title = 'Filter Tipe',
  ariaLabel = 'Menu filter tipe',
  value,
  onChange,
  options,
  resetValue = 'All',
  footer,
}) => {
  const isFiltered = value !== resetValue;

  return (
    <aside
      aria-label={ariaLabel}
      className="rounded-2xl border border-black/[0.12] dark:border-white/[0.10] bg-white dark:bg-[#15181E] overflow-hidden lg:sticky lg:top-4"
    >
      {/* Desktop Header aligned with Table thead */}
      <div className="hidden lg:flex items-center justify-between gap-2 px-4 py-3.5 bg-[#FAFBFD] dark:bg-[#1A1E26] border-b border-black/[0.08] dark:border-white/[0.08]">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A8D98] dark:text-[#9CA3AF]">
          {title}
        </span>
        {isFiltered && (
          <button
            type="button"
            onClick={() => onChange(resetValue)}
            className="text-[11px] font-semibold text-[#ee2e65] hover:text-[#c11448] dark:text-[#f45d8e] dark:hover:text-[#fbc2d4] transition-colors cursor-pointer whitespace-nowrap"
          >
            Reset
          </button>
        )}
      </div>

      {/* Responsive Menu List: Horizontal scroll strip on < lg, Vertical sidebar menu on >= lg */}
      <nav
        aria-label={ariaLabel}
        className="flex lg:flex-col items-center lg:items-stretch gap-1 p-2 overflow-x-auto no-scrollbar"
      >
        {options.map((opt) => {
          const Icon = opt.icon;
          const isActive = value === opt.value;

          return (
            <React.Fragment key={opt.value}>
              {opt.dividerBefore && (
                <>
                  <div
                    aria-hidden="true"
                    className="hidden lg:block my-1.5 mx-1 border-t border-black/[0.08] dark:border-white/[0.08]"
                  />
                  <div
                    aria-hidden="true"
                    className="lg:hidden w-px h-5 bg-black/[0.10] dark:bg-white/[0.10] shrink-0 mx-0.5"
                  />
                </>
              )}

              <button
                type="button"
                onClick={() => onChange(opt.value)}
                aria-current={isActive ? 'page' : undefined}
                className={`touch-target-44 group flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 lg:w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ee2e65]/40 ${
                  isActive
                    ? 'bg-[#FEF1F5] dark:bg-[#ee2e65]/15 text-[#9D113C] dark:text-[#fbc2d4] font-semibold'
                    : 'text-[#5A5D67] dark:text-[#A0A5B5] hover:bg-[#FAFBFD] dark:hover:bg-white/[0.05] hover:text-[#1C1D21] dark:hover:text-[#F3F4F6] font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive
                        ? 'text-[#ee2e65] dark:text-[#f45d8e]'
                        : 'text-[#8A8D98] dark:text-[#7E8496] group-hover:text-[#5A5D67] dark:group-hover:text-[#D1D5DB]'
                    }`}
                  />
                  <span className="truncate">{opt.label}</span>
                </span>

                {typeof opt.count === 'number' && (
                  <span
                    className={`text-[11.5px] tabular-nums shrink-0 ${
                      isActive
                        ? 'font-bold text-[#9D113C] dark:text-[#fbc2d4]'
                        : 'font-medium text-[#8A8D98] dark:text-[#7E8496]'
                    }`}
                  >
                    {opt.count}
                  </span>
                )}
              </button>
            </React.Fragment>
          );
        })}
      </nav>

      {footer && (
        <div className="border-t border-black/[0.08] dark:border-white/[0.08] px-3.5 py-3.5">
          {footer}
        </div>
      )}
    </aside>
  );
};
