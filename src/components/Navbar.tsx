import React, { useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  FileText,
  GraduationCap,
  Home,
  Menu,
  PhoneCall,
  Users,
  X,
} from 'lucide-react';
import { useAppStore } from '../services/store';
import { AppView } from '../types';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenNotices: () => void;
}

type NavSectionKey =
  | 'hero-section'
  | 'tracks-section'
  | 'seat-status-section'
  | 'notices'
  | 'contact-section';

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  onOpenNotices,
}) => {
  const { siteConfig } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<NavSectionKey>('hero-section');

  const handleSectionLink = (
    hash: 'hero-section' | 'tracks-section' | 'seat-status-section' | 'contact-section',
  ) => {
    setMobileOpen(false);
    setActiveNav(hash);
    if (currentView !== 'landing') {
      onNavigate('landing');
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navItems: Array<{
    key: NavSectionKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
    active: boolean;
  }> = [
    {
      key: 'hero-section',
      label: 'Home',
      icon: Home,
      onClick: () => handleSectionLink('hero-section'),
      active: currentView === 'landing' && activeNav === 'hero-section',
    },
    {
      key: 'tracks-section',
      label: 'Batches & Tracks',
      icon: BookOpen,
      onClick: () => handleSectionLink('tracks-section'),
      active: currentView === 'landing' && activeNav === 'tracks-section',
    },
    {
      key: 'seat-status-section',
      label: 'Seat Status',
      icon: Users,
      onClick: () => handleSectionLink('seat-status-section'),
      active: currentView === 'landing' && activeNav === 'seat-status-section',
    },
    {
      key: 'notices',
      label: 'Notices',
      icon: Bell,
      onClick: () => {
        setMobileOpen(false);
        setActiveNav('notices');
        onOpenNotices();
      },
      active: currentView === 'notices',
    },
    {
      key: 'contact-section',
      label: 'Contact',
      icon: PhoneCall,
      onClick: () => handleSectionLink('contact-section'),
      active: currentView === 'landing' && activeNav === 'contact-section',
    },
  ];

  return (
    <div className="no-print">
      {/* Sticky Floating Glass-Gradient Navbar */}
      <header className="sticky top-0 z-40 px-2.5 sm:px-5 pt-2.5 pb-2 pointer-events-none">
        <div className="max-w-7xl mx-auto pointer-events-auto">
          <div className="nav-glass-shell relative rounded-2xl sm:rounded-3xl border border-white/80 ring-1 ring-indigo-200/55">
            {/* Animated Rainbow / Spectrum Top Accent Line */}
            <div
              className="h-[3.5px] w-full nav-gradient-border rounded-t-2xl sm:rounded-t-3xl"
              aria-hidden="true"
            />

            <div className="px-3.5 sm:px-5 lg:px-6 h-16 sm:h-[70px] flex items-center justify-between gap-3 xl:gap-6">
              {/* Zone 1: Brand Logo + Wordmark */}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setActiveNav('hero-section');
                  onNavigate('landing');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group flex items-center gap-2.5 sm:gap-3 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-2xl py-1 pr-2"
              >
                <span className="relative flex items-center justify-center shrink-0">
                  <span
                    aria-hidden="true"
                    className="logo-soft-glow absolute -inset-1.5 rounded-full bg-gradient-to-tr from-sky-400/55 via-indigo-500/45 to-amber-400/55 blur-sm"
                  />
                  <img
                    src={siteConfig.logoUrl || '/assets/aistudio/image_695a812f.png'}
                    alt={`${siteConfig.centreName} logo`}
                    referrerPolicy="no-referrer"
                    className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover border-2 border-white bg-white shadow-md shadow-indigo-500/20 transition-transform duration-200 group-hover:scale-105"
                  />
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="font-display font-extrabold text-[17px] sm:text-xl tracking-tight bg-gradient-to-r from-blue-950 via-indigo-800 to-violet-800 bg-clip-text text-transparent">
                    {siteConfig.centreName}
                  </span>
                  <span className="hidden sm:block text-[10px] font-bold uppercase tracking-[0.14em] text-amber-700/90">
                    English Academic Care
                  </span>
                </span>
              </button>

              {/* Zone 2: Vibrant Pill-Hover Nav Links with Crisp Icons & Active Indicator */}
              <nav
                aria-label="Primary Navigation"
                className="hidden lg:flex items-center gap-1 xl:gap-1.5 p-1.5 rounded-2xl bg-white/45 border border-white/70 shadow-inner shadow-indigo-900/5"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      data-active={item.active}
                      onClick={item.onClick}
                      className="nav-link-underline group inline-flex items-center gap-1.5 px-3 xl:px-3.5 py-2 rounded-xl text-[13px] font-bold whitespace-nowrap shrink-0 transition-all duration-200 text-slate-700 hover:text-indigo-900 hover:bg-white/80 hover:shadow-xs data-[active=true]:text-indigo-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                          item.active
                            ? 'text-indigo-600'
                            : 'text-slate-500 group-hover:text-sky-600'
                        }`}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Zone 3: Featured Student Portal CTA + Mobile Toggle */}
              <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                <button
                  type="button"
                  data-active={currentView === 'student-portal'}
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate('student-portal');
                  }}
                  className="portal-cta-btn hidden sm:inline-flex items-center gap-2 px-5 lg:px-6 py-2.5 lg:py-3 rounded-2xl text-[13px] lg:text-sm font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 border border-amber-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 cursor-pointer"
                >
                  <span className="relative z-10 inline-flex items-center justify-center w-6 h-6 rounded-lg bg-white/20 ring-1 ring-white/35">
                    <GraduationCap className="w-4 h-4 text-amber-100 drop-shadow-xs" />
                  </span>
                  <span className="relative z-10 drop-shadow-xs">Student Portal</span>
                  <ArrowUpRight className="relative z-10 w-4 h-4 text-amber-100" />
                </button>

                <button
                  type="button"
                  onClick={() => setMobileOpen((v) => !v)}
                  aria-label="Toggle navigation menu"
                  aria-expanded={mobileOpen}
                  className="lg:hidden inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white/80 border border-indigo-200/80 text-indigo-900 shadow-xs hover:bg-white hover:shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                >
                  {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Subtle Bottom Multi-Color Hairline */}
            <div
              className="h-[1.5px] w-full bg-gradient-to-r from-sky-300/60 via-violet-300/60 to-amber-300/70 rounded-b-2xl sm:rounded-b-3xl"
              aria-hidden="true"
            />
          </div>

          {/* Mobile Glass-Gradient Drawer */}
          {mobileOpen && (
            <div className="lg:hidden mt-2 nav-glass-drawer rounded-2xl border border-white/85 ring-1 ring-indigo-200/60 p-3.5 sm:p-4 space-y-3 animate-board-enter">
              <div className="grid grid-cols-2 gap-2 text-sm font-bold">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={item.onClick}
                      className={`inline-flex items-center gap-2 text-left px-3.5 py-2.5 rounded-xl transition-all ${
                        item.active
                          ? 'bg-white text-indigo-950 shadow-xs ring-1 ring-indigo-300/70'
                          : 'bg-white/55 text-slate-700 hover:bg-white hover:text-indigo-900'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          item.active ? 'text-indigo-600' : 'text-sky-600'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate('admission-form');
                  }}
                  className="inline-flex items-center gap-2 text-left px-3.5 py-2.5 rounded-xl bg-amber-50/90 text-amber-900 ring-1 ring-amber-300/70 hover:bg-amber-100/90 transition-all"
                >
                  <FileText className="w-4 h-4 shrink-0 text-amber-600" />
                  <span className="truncate">Admission Form</span>
                </button>
              </div>

              <button
                type="button"
                data-active={currentView === 'student-portal'}
                onClick={() => {
                  setMobileOpen(false);
                  onNavigate('student-portal');
                }}
                className="portal-cta-btn w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl text-sm font-extrabold text-white border border-amber-200/70 cursor-pointer"
              >
                <span className="relative z-10 inline-flex items-center justify-center w-6 h-6 rounded-lg bg-white/20 ring-1 ring-white/35">
                  <GraduationCap className="w-4 h-4 text-amber-100" />
                </span>
                <span className="relative z-10 drop-shadow-xs">Open Student Portal</span>
                <ArrowUpRight className="relative z-10 w-4 h-4 text-amber-100" />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Animated Admission Strip directly below Top Bar */}
      {currentView === 'landing' && (
        <div
          className="animate-notice-gradient text-white border-b border-blue-800/30"
          style={{
            backgroundImage: `linear-gradient(90deg, ${siteConfig.primaryColor}, #0284c7, ${siteConfig.accentColor}, ${siteConfig.primaryColor})`,
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <p className="text-xs sm:text-sm font-medium text-white text-center sm:text-left">
              {siteConfig.noticeStripText}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('admission-form')}
              className="btn-press inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white text-blue-900 hover:bg-amber-50 text-xs font-bold shadow-xs whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5 text-amber-600" />
              {siteConfig.noticeStripCta}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
