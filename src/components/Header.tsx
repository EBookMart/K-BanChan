"use client";

import { useState } from "react";
import { Link, usePathname } from "@/i18n/routing";
import { useLocale, useTranslations } from "next-intl";
import { Globe, ChevronDown, Check, Menu, X } from "lucide-react";
import {
  getVisibleNavCategories,
  isNavItemActive,
  type NavCategoryItem,
} from "@/lib/navigation";

const DESKTOP_ACTIVE_CLASS: Record<NavCategoryItem["accent"], string> = {
  emerald: "text-emerald-400",
  amber: "text-amber-400",
  rose: "text-rose-400",
  indigo: "text-indigo-400",
};

const MOBILE_ACTIVE_CLASS: Record<NavCategoryItem["accent"], string> = {
  emerald: "bg-emerald-500/10 text-emerald-400",
  amber: "bg-amber-500/10 text-amber-400",
  rose: "bg-rose-500/10 text-rose-400",
  indigo: "bg-indigo-500/10 text-indigo-400",
};

export default function Header() {
  const tHeader = useTranslations("header");
  const tNav = useTranslations("nav");
  const currentLocale = useLocale();
  const pathname = usePathname();

  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const languages = [
    { code: "ko", label: "KO", name: "한국어" },
    { code: "en", label: "EN", name: "English" },
    { code: "ja", label: "JA", name: "日本語" },
    { code: "zh", label: "ZH", name: "中文" },
    { code: "es", label: "ES", name: "Español" },
    { code: "fr", label: "FR", name: "Français" },
    { code: "ar", label: "AR", name: "العربية" },
    { code: "ru", label: "RU", name: "Русский" },
  ];

  const activeLang = languages.find((lang) => lang.code === currentLocale) || languages[0];
  const navItems = getVisibleNavCategories(currentLocale);

  return (
    <header className="sticky top-0 z-50 w-full bg-slate-950/80 backdrop-blur-md border-b border-slate-900/80 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-14 md:min-h-16 py-2 flex items-center justify-between gap-4">
        <Link href="/" className="sr-only">
          K-BanChan Home
        </Link>

        {/* 데스크톱 네비게이션 (7개 카테고리 순서 통일) */}
        <nav className="hidden md:flex flex-wrap items-center gap-x-4 lg:gap-x-5 gap-y-1 font-semibold text-xs lg:text-sm mr-auto">
          {navItems.map((item) => {
            const active = isNavItemActive(item.id, pathname);
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`transition-colors flex items-center gap-1.5 ${
                  active ? DESKTOP_ACTIVE_CLASS[item.accent] : "text-slate-300 hover:text-white"
                }`}
              >
                {item.prefix && <span className="animate-pulse">{item.prefix}</span>}
                <span>{tNav(item.navKey)}</span>
              </Link>
            );
          })}
        </nav>

        {/* 다국어 선택기 & 모바일 햄버거 버튼 */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsLangOpen(!isLangOpen)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900/50 text-slate-300 text-xs font-semibold hover:bg-slate-900 hover:border-slate-700 hover:text-slate-100 transition-all duration-200"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-500" />
              <span>{activeLang.label}</span>
              <ChevronDown
                className={`w-3 h-3 transition-transform duration-200 ${isLangOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isLangOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setIsLangOpen(false)} />
                <ul className="absolute right-0 mt-2 w-40 rounded-xl border border-slate-800 bg-slate-950/95 backdrop-blur-xl p-1.5 shadow-2xl z-20 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-2 py-1.5 text-xs text-slate-400 font-semibold uppercase tracking-wider">
                    {tHeader("language")}
                  </div>
                  {languages.map((lang) => {
                    const isActive = lang.code === currentLocale;
                    return (
                      <li key={lang.code}>
                        <Link
                          href={pathname}
                          locale={lang.code}
                          onClick={() => setIsLangOpen(false)}
                          className={`flex items-center justify-between w-full px-3 py-2 text-xs rounded-lg transition-colors ${
                            isActive
                              ? "bg-emerald-500/10 text-emerald-400 font-semibold"
                              : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="font-semibold opacity-70">{lang.label}</span>
                            <span className="opacity-60">({lang.name})</span>
                          </span>
                          {isActive && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            className="md:hidden p-2 rounded-lg border border-slate-800 bg-slate-900/50 text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-colors"
          >
            {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* 모바일 서랍 네비게이션 (데스크톱과 동일 순서) */}
      {isMenuOpen && (
        <div className="md:hidden border-t border-slate-900/80 bg-slate-950/95 backdrop-blur-lg animate-in fade-in slide-in-from-top-3 duration-200">
          <nav className="flex flex-col p-4 gap-3 font-semibold text-sm">
            {navItems.map((item) => {
              const active = isNavItemActive(item.id, pathname);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setIsMenuOpen(false)}
                  className={`p-2 rounded-lg transition-colors flex items-center gap-1.5 ${
                    active ? MOBILE_ACTIVE_CLASS[item.accent] : "text-slate-300 hover:bg-slate-900/50"
                  }`}
                >
                  {item.prefix && <span className="animate-pulse">{item.prefix}</span>}
                  <span>{tNav(item.navKey)}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
