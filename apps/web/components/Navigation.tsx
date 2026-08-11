'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { planIdFromRole } from '@/lib/membership';
import { ThemeToggle } from './ThemeToggle';
import { LanguageToggle } from './LanguageToggle';
import { CurrencyToggle } from './CurrencyToggle';
import { ContactModal } from './ContactModal';

export function Navigation() {
  const { t } = useI18n();
  const pathname = usePathname();
  const { user, profile, loading, isAdmin, signOut } = useAuth();
  const [contactOpen, setContactOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const isActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`);

  const status = profile?.status;
  const isApprovedUser = Boolean(user) && (isAdmin || status === 'approved');
  const isPendingUser = Boolean(user) && !isAdmin && status === 'pending';
  const isRejectedUser = Boolean(user) && !isAdmin && status === 'rejected';
  const userStatusIconClass = isApprovedUser
    ? 'text-emerald-600 dark:text-emerald-400 border-emerald-300/80 dark:border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/40'
    : isPendingUser
      ? 'text-amber-600 dark:text-amber-400 border-amber-300/80 dark:border-amber-500/50 bg-amber-50 dark:bg-amber-950/40'
      : isRejectedUser
        ? 'text-rose-600 dark:text-rose-400 border-rose-300/80 dark:border-rose-500/50 bg-rose-50 dark:bg-rose-950/40'
        : 'text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800';

  const membershipLabel = (() => {
    if (isAdmin) return t('admin.roleAdmin');
    const planId = planIdFromRole(profile?.role);
    if (planId === 'essentials') return t('auth.planEssentials');
    if (planId === 'premium') return t('auth.planPremium');
    return t('auth.planStandard');
  })();

  const membershipClass = isAdmin
    ? 'text-violet-600 dark:text-violet-400'
    : isPendingUser
      ? 'text-amber-600 dark:text-amber-400'
      : isRejectedUser
        ? 'text-rose-600 dark:text-rose-400'
        : 'text-emerald-600 dark:text-emerald-400';

  useEffect(() => {
    setAccountMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [accountMenuOpen]);

  const menuItemClass =
    'w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors';

  return (
    <>
      <nav className="sticky top-0 z-50 bg-white/75 dark:bg-slate-950/75 backdrop-blur-md border-b border-sky-100/80 dark:border-slate-800 shadow-sm shadow-sky-900/5">
        <div className="max-w-[96rem] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">
            <div className="flex items-center shrink-0">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white hover:text-sky-700 dark:hover:text-sky-300 transition-colors"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-600 to-amber-500 text-white shadow-md shadow-sky-600/25">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </span>
                <span className="hidden sm:inline">Asset Tracker</span>
              </Link>
            </div>

            <div className="flex items-center gap-1">
              <Link
                href="/dashboard"
                className={`
                relative px-3 sm:px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200
                ${
                  isActive('/dashboard')
                    ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800'
                }
              `}
              >
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                    />
                  </svg>
                  <span className="hidden md:inline">{t('nav.dashboard')}</span>
                </div>
                {isActive('/dashboard') && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-full"></div>
                )}
              </Link>
              <Link
                href="/portfolio"
                className={`
                relative px-3 sm:px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200
                ${
                  isActive('/portfolio')
                    ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800'
                }
              `}
              >
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                    />
                  </svg>
                  <span className="hidden md:inline">{t('nav.portfolio')}</span>
                </div>
                {isActive('/portfolio') && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-full"></div>
                )}
              </Link>
              {isAdmin && (
                <>
                  <Link
                    href="/admin/users"
                    className={`
                  relative px-3 sm:px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200
                  ${
                    isActive('/admin/users')
                      ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }
                `}
                  >
                    <span className="hidden lg:inline">{t('nav.users')}</span>
                    <span className="lg:hidden">{t('nav.usersShort')}</span>
                    {isActive('/admin/users') && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-full"></div>
                    )}
                  </Link>
                  <Link
                    href="/admin/app-opens"
                    className={`
                  relative px-3 sm:px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200
                  ${
                    isActive('/admin/app-opens')
                      ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }
                `}
                  >
                    <span className="hidden lg:inline">{t('admin.appOpensNav')}</span>
                    <span className="lg:hidden">{t('admin.appOpensNavShort')}</span>
                    {isActive('/admin/app-opens') && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-full"></div>
                    )}
                  </Link>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <CurrencyToggle />
              <LanguageToggle />
              <ThemeToggle />

              {!loading && user && (
                <div className="hidden sm:flex items-center gap-1.5 min-w-0">
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${userStatusIconClass}`}
                    title={membershipLabel}
                    aria-label={membershipLabel}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                  </span>
                  <div className="flex flex-col items-end leading-tight max-w-[9rem]">
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate w-full text-right">
                      {profile?.displayName?.trim() || user.displayName || user.email}
                    </span>
                    <span className={`text-[10px] ${membershipClass}`}>{membershipLabel}</span>
                  </div>
                </div>
              )}

              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((open) => !open)}
                  title={t('nav.accountMenu')}
                  aria-label={t('nav.accountMenu')}
                  aria-haspopup="menu"
                  aria-expanded={accountMenuOpen}
                  className={`h-9 w-9 inline-flex items-center justify-center rounded-lg border transition-colors ${
                    accountMenuOpen
                      ? 'border-sky-400 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/50 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                </button>

                {accountMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-[calc(100%+0.4rem)] z-[60] min-w-[13.5rem] rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 shadow-lg shadow-slate-900/10 overflow-hidden animate-fade-in"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      className={menuItemClass}
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setContactOpen(true);
                      }}
                    >
                      <svg className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                        />
                      </svg>
                      {t('nav.contact')}
                    </button>
                    <Link
                      href="/plans"
                      role="menuitem"
                      className={`${menuItemClass} border-t border-slate-100 dark:border-slate-700 ${
                        isActive('/plans') ? 'bg-sky-50/80 dark:bg-sky-950/30' : ''
                      }`}
                      onClick={() => setAccountMenuOpen(false)}
                    >
                      <svg className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                        />
                      </svg>
                      {t('nav.plans')}
                    </Link>

                    <div className="border-t border-slate-100 dark:border-slate-700 px-3.5 pt-2.5 pb-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                        {t('settings.legal')}
                      </p>
                    </div>
                    <Link
                      href="/privacy"
                      role="menuitem"
                      className={`${menuItemClass} ${
                        isActive('/privacy') ? 'bg-sky-50/80 dark:bg-sky-950/30' : ''
                      }`}
                      onClick={() => setAccountMenuOpen(false)}
                    >
                      <svg className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                        />
                      </svg>
                      {t('settings.privacyPolicy')}
                    </Link>
                    <Link
                      href="/terms"
                      role="menuitem"
                      className={`${menuItemClass} ${
                        isActive('/terms') ? 'bg-sky-50/80 dark:bg-sky-950/30' : ''
                      }`}
                      onClick={() => setAccountMenuOpen(false)}
                    >
                      <svg className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                      {t('settings.termsOfUse')}
                    </Link>
                    <Link
                      href="/kvkk"
                      role="menuitem"
                      className={`${menuItemClass} ${
                        isActive('/kvkk') ? 'bg-sky-50/80 dark:bg-sky-950/30' : ''
                      }`}
                      onClick={() => setAccountMenuOpen(false)}
                    >
                      <svg className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      {t('settings.kvkk')}
                    </Link>

                    {!loading && !user && (
                      <>
                        <Link
                          href="/login"
                          role="menuitem"
                          className={`${menuItemClass} border-t border-slate-100 dark:border-slate-700`}
                          onClick={() => setAccountMenuOpen(false)}
                        >
                          <svg className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
                            />
                          </svg>
                          {t('auth.login')}
                        </Link>
                        <Link
                          href="/register"
                          role="menuitem"
                          className={menuItemClass}
                          onClick={() => setAccountMenuOpen(false)}
                        >
                          <svg className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                            />
                          </svg>
                          {t('auth.register')}
                        </Link>
                      </>
                    )}

                    {!loading && user && (
                      <button
                        type="button"
                        role="menuitem"
                        className={`${menuItemClass} border-t border-slate-100 dark:border-slate-700 text-rose-700 dark:text-rose-300`}
                        onClick={() => {
                          setAccountMenuOpen(false);
                          void signOut();
                        }}
                      >
                        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                          />
                        </svg>
                        {t('auth.logout')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>
      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </>
  );
}
