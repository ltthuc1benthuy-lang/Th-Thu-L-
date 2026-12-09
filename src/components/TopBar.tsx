import { LogIn, LogOut, UserCog } from 'lucide-react';

export interface TopBarNavItem {
  id: string;
  label: string;
}

interface TopBarProps {
  navItems: TopBarNavItem[];
  activeNavId: string;
  onSelectNav: (id: string) => void;
  onAction: () => void;
  actionLabel: string;
  actionIcon?: 'logout' | 'login' | 'none';
  onSwitchPlayer?: () => void;
  switchPlayerLabel?: string;
}

export function TopBar({
  navItems,
  activeNavId,
  onSelectNav,
  onAction,
  actionLabel,
  actionIcon = 'logout',
  onSwitchPlayer,
  switchPlayerLabel = 'Đổi người chơi',
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectNav(navItems[0]?.id ?? '')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-sky-700 transition-colors cursor-pointer"
        >
          Toán tư duy tiểu học
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-5 overflow-x-auto"
        >
          {navItems.map((item) => {
            const active = item.id === activeNavId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className={`py-5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-sky-600 text-sky-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Quick player switcher + primary action */}
        <div className="flex items-center gap-2 shrink-0">
          {onSwitchPlayer && (
            <button
              type="button"
              onClick={onSwitchPlayer}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserCog className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{switchPlayerLabel}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {actionIcon === 'logout' && (
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {actionIcon === 'login' && (
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{actionLabel}</span>
          </button>
        </div>
      </div>

      {/* Mobile horizontal nav */}
      <div className="md:hidden border-t border-slate-100 px-4 flex items-center gap-4 overflow-x-auto">
        {navItems.map((item) => {
          const active = item.id === activeNavId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectNav(item.id)}
              className={`py-2.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                active
                  ? 'border-sky-600 text-sky-700'
                  : 'border-transparent text-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
