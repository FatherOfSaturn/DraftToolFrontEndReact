import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../features/auth/AuthContext';
import { ThemeSwitcher } from '../../theme/ThemeSwitcher';

export interface HeaderProps {
  search?: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
  };
}

interface NavLinkDef {
  label: string;
  to: string;
  icon: string;
  activePrefixes?: string[];
}

interface NavGroupDef {
  label: string;
  icon: string;
  items: NavLinkDef[];
}

const NAV_GROUPS: NavGroupDef[] = [
  {
    label: 'Drafting',
    icon: 'style',
    items: [
      { label: 'Draft', to: '/draft-selection', icon: 'style', activePrefixes: ['/draft-setup', '/draft/'] },
      { label: 'Active Lobbies', to: '/active-lobbies', icon: 'groups' },
    ],
  },
  {
    label: 'Deck Building Tools',
    icon: 'dashboard',
    items: [
      { label: 'Deck Builder', to: '/deckbuilder', icon: 'dashboard' },
      { label: 'Mulligan Simulator', to: '/mulligan-simulator', icon: 'casino' },
    ],
  },
  {
    label: 'Support',
    icon: 'favorite',
    items: [
      { label: 'Feature Requests', to: '/feature-requests', icon: 'lightbulb' },
      { label: 'Data & Privacy', to: '/#privacy', icon: 'security' },
      { label: 'Donate', to: '/#donate', icon: 'favorite' },
    ],
  },
];

const ADMIN_LINK = { label: 'Admin', to: '/admin', icon: 'admin_panel_settings' };

function isNavLinkActive(link: NavLinkDef, pathname: string, hash: string) {
  const [path, linkHash] = link.to.split('#');
  if (linkHash) {
    return pathname === (path || '/') && hash === `#${linkHash}`;
  }
  return (
    pathname.startsWith(link.to) ||
    (link.activePrefixes?.some((p) => pathname.startsWith(p)) ?? false)
  );
}

function DesktopNavGroup({ group }: { group: NavGroupDef }) {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const active = group.items.some((item) => isNavLinkActive(item, location.pathname, location.hash));

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-0.5 font-label-md text-label-md transition-colors duration-300 ${
          active ? 'text-primary' : 'text-on-surface-variant hover:text-primary'
        }`}
      >
        {group.label}
        <span className={`material-symbols-outlined text-[18px] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>
          expand_more
        </span>
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 min-w-56 pt-3">
          <div className="rounded-xl border border-outline-variant/30 bg-surface-container-high/95 backdrop-blur-xl shadow-xl py-2">
            {group.items.map((item) => {
              const itemActive = isNavLinkActive(item, location.pathname, location.hash);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 px-4 py-2.5 font-label-md text-label-md transition-colors ${
                    itemActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-on-surface hover:bg-surface-container-highest/60 hover:text-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function Header({ search }: HeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { account, isAdmin } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);

  // Close mobile menu on route or hash change
  useEffect(() => {
    setMenuOpen(false);
    setExpandedGroups([]);
  }, [location.pathname, location.hash]);

  // Close mobile menu when viewport reaches lg (1024px)
  useEffect(() => {
    function onResize() {
      if (window.innerWidth >= 1024) setMenuOpen(false);
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Lock body scroll when menu is open
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = ''; };
    }
  }, [menuOpen]);

  function toggleMobileGroup(label: string) {
    setExpandedGroups((current) =>
      current.includes(label) ? current.filter((item) => item !== label) : [...current, label]
    );
  }

  return (
    <>
      <nav className="fixed top-0 left-0 w-full z-50 flex items-center justify-between px-margin-mobile lg:px-margin-desktop h-16 bg-surface-dim/80 backdrop-blur-xl border-b border-outline-variant/30 shadow-[var(--nav-shadow)]">
        <div className="flex items-center gap-base">
          <Link to="/" aria-label="Pyramid Draft home" className="flex items-center">
            <img
              src="/pyramid-draft-logo.png"
              alt="Pyramid Draft"
              className="h-12 w-12 rounded-full object-cover"
            />
          </Link>
        </div>

        {/* Desktop nav */}
        <div className="hidden lg:flex items-center gap-md xl:gap-lg">
          {NAV_GROUPS.map((group) => (
            <DesktopNavGroup key={group.label} group={group} />
          ))}
          {isAdmin && (
            <Link
              to={ADMIN_LINK.to}
              className={
                location.pathname.startsWith(ADMIN_LINK.to)
                  ? 'font-label-md text-label-md text-primary border-b-2 border-primary pb-1'
                  : 'font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors duration-300'
              }
            >
              {ADMIN_LINK.label}
            </Link>
          )}
        </div>

        <div className="flex items-center gap-md">
          {search && (
            <div className="hidden lg:flex items-center bg-surface-container-highest/50 rounded-lg px-3 py-1.5 border border-outline-variant/30 focus-within:border-primary/50 transition-all">
              <span className="material-symbols-outlined text-outline text-[20px] mr-2">search</span>
              <input
                className="bg-transparent border-none focus:ring-0 text-label-sm w-48 placeholder:text-outline/50"
                placeholder={search.placeholder ?? 'Search...'}
                type="text"
                value={search.value}
                onChange={(e) => search.onChange(e.target.value)}
              />
            </div>
          )}
          <div className="hidden lg:block">
            <ThemeSwitcher />
          </div>
          <button
            className="px-md py-xs bg-primary text-on-primary font-label-md text-label-md rounded-lg active:scale-95 duration-200 hover:brightness-110 transition-all"
            onClick={() => navigate(account ? '/account' : '/login')}
          >
            {account ? 'Account' : 'Sign In'}
          </button>
          {/* Hamburger — visible below md */}
          <button
            className="flex lg:hidden items-center justify-center w-10 h-10 rounded-lg hover:bg-surface-container-highest/50 transition-colors"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          >
            <span className="material-symbols-outlined text-on-surface text-[24px]">
              {menuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile menu backdrop */}
      {menuOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* Mobile slide-out menu */}
      <div
        className={`fixed top-16 right-0 w-72 h-[calc(100dvh-4rem)] bg-surface-dim/95 backdrop-blur-xl border-l border-outline-variant/30 shadow-2xl z-50 flex flex-col transform transition-transform duration-300 ease-out lg:hidden ${
          menuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col flex-1 min-h-0 overflow-y-auto p-lg gap-1">
          {NAV_GROUPS.map((group) => {
            const expanded = expandedGroups.includes(group.label);
            const active = group.items.some((item) => isNavLinkActive(item, location.pathname, location.hash));
            return (
              <div key={group.label}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => toggleMobileGroup(group.label)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-label-md font-label-md transition-colors ${
                    active
                      ? 'bg-primary/10 text-primary'
                      : 'text-on-surface hover:bg-surface-container-highest/50 hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">{group.icon}</span>
                  <span className="flex-1 text-left">{group.label}</span>
                  <span className="material-symbols-outlined text-[20px]">
                    {expanded ? 'expand_less' : 'expand_more'}
                  </span>
                </button>
                {expanded && (
                  <div className="ml-4 mt-1 pl-2 border-l border-outline-variant/20 flex flex-col gap-1">
                    {group.items.map((item) => {
                      const itemActive = isNavLinkActive(item, location.pathname, location.hash);
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setMenuOpen(false)}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-label-md font-label-md transition-colors ${
                            itemActive
                              ? 'bg-primary/10 text-primary'
                              : 'text-on-surface-variant hover:bg-surface-container-highest/50 hover:text-on-surface'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {isAdmin && (
            <Link
              to={ADMIN_LINK.to}
              onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-label-md font-label-md transition-colors ${
                location.pathname.startsWith(ADMIN_LINK.to)
                  ? 'bg-primary/10 text-primary'
                  : 'text-on-surface hover:bg-surface-container-highest/50 hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">{ADMIN_LINK.icon}</span>
              {ADMIN_LINK.label}
            </Link>
          )}

          <div className="my-3 h-px bg-outline-variant/20" />

          <ThemeSwitcher variant="inline" />
        </div>

        {/* Mobile search */}
        {search && (
          <div className="px-lg mt-auto pb-lg">
            <div className="flex items-center bg-surface-container-highest/50 rounded-lg px-3 py-2 border border-outline-variant/30 focus-within:border-primary/50 transition-all">
              <span className="material-symbols-outlined text-outline text-[20px] mr-2">search</span>
              <input
                className="bg-transparent border-none focus:ring-0 text-label-sm w-full placeholder:text-outline/50"
                placeholder={search.placeholder ?? 'Search...'}
                type="text"
                value={search.value}
                onChange={(e) => search.onChange(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
