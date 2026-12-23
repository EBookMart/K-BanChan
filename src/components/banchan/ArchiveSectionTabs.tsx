import React from "react";
import { Link } from "@/i18n/routing";
import { ArrowRight, Cookie, Soup, Utensils } from "lucide-react";
import { getFoodGroups } from "@/lib/banchan-v2";
import type { Locale } from "@/types/banchan-v2";

interface ArchiveSectionTabsProps {
  activeSection: "staple" | "banchan" | "dessert";
  locale: string;
  banchanCount: number;
  stapleCount: number;
  dessertCount: number;
}

export default function ArchiveSectionTabs({
  activeSection,
  locale,
  banchanCount,
  stapleCount,
  dessertCount,
}: ArchiveSectionTabsProps) {
  const isKo = locale === "ko";
  const countUnit = isKo ? "종" : "";
  const banchanGroupCount =
    getFoodGroups(locale as Locale).length || getFoodGroups("ko").length;

  const cards = [
    {
      id: "staple" as const,
      href: "/staple",
      title: isKo ? "주식" : "Korean Staples",
      subtitle: isKo ? "밥 · 죽 · 면" : "Rice · Porridge · Noodles",
      count: stapleCount,
      icon: Soup,
      accentActive: "border-emerald-500/60 bg-emerald-950/25 shadow-lg shadow-emerald-950/30",
      accentIdle: "border-slate-800 bg-slate-900/50 hover:border-emerald-500/40",
      badgeClass: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
      iconClass: "text-emerald-400",
    },
    {
      id: "banchan" as const,
      href: "/banchan",
      title: isKo ? "반찬" : "Banchan",
      subtitle: isKo
        ? `국물 · 조림 · 볶음 · 나물 · 김치 등 ${banchanGroupCount}개 묶음`
        : `${banchanGroupCount} Traditional Categories`,
      count: banchanCount,
      icon: Utensils,
      accentActive: "border-amber-500/60 bg-amber-950/25 shadow-lg shadow-amber-950/30",
      accentIdle: "border-slate-800 bg-slate-900/50 hover:border-amber-500/40",
      badgeClass: "bg-amber-500/10 text-amber-300 border-amber-500/20",
      iconClass: "text-amber-400",
    },
    {
      id: "dessert" as const,
      href: "/dessert",
      title: isKo ? "후식류" : "Korean Desserts",
      subtitle: isKo ? "떡 · 한과 · 음청류" : "Tteok · Hangwa · Beverages",
      count: dessertCount,
      icon: Cookie,
      accentActive: "border-rose-500/60 bg-rose-950/25 shadow-lg shadow-rose-950/30",
      accentIdle: "border-slate-800 bg-slate-900/50 hover:border-rose-500/40",
      badgeClass: "bg-rose-500/10 text-rose-300 border-rose-500/20",
      iconClass: "text-rose-400",
    },
  ];

  return (
    <section aria-label="Archive Sections" className="mb-10">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((card) => {
          const isActive = activeSection === card.id;
          const Icon = card.icon;
          return (
            <Link
              key={card.id}
              href={card.href}
              aria-current={isActive ? "page" : undefined}
              className={`group rounded-2xl border p-5 transition-all flex items-center justify-between gap-4 ${
                isActive ? card.accentActive : card.accentIdle
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className={`p-2.5 rounded-xl border ${card.badgeClass} shrink-0`}>
                  <Icon className={`w-5 h-5 ${card.iconClass}`} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-base sm:text-lg font-bold text-white">{card.title}</h2>
                    {isActive && (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${card.badgeClass}`}>
                        {isKo ? "현재 보기" : "Active"}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-1">{card.subtitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-semibold text-slate-300">
                  {card.count > 0
                    ? `${card.count}${countUnit}`
                    : isKo
                      ? "준비 중"
                      : "Soon"}
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 group-hover:text-white transition-all" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
