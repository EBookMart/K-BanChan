import React from "react";
import { Link } from "@/i18n/routing";
import { ChevronRight } from "lucide-react";

export interface ArchiveBreadcrumbItem {
  label: string;
  href?: string;
}

interface ArchiveBreadcrumbProps {
  items: ArchiveBreadcrumbItem[];
  className?: string;
}

export default function ArchiveBreadcrumb({ items, className = "" }: ArchiveBreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={`flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-400 ${className}`}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={`${item.label}-${idx}`}>
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />}
            {item.href && !isLast ? (
              <Link href={item.href} className="hover:text-amber-400 transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? "text-slate-200 font-semibold" : ""}>{item.label}</span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
