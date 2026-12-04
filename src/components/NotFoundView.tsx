"use client";

import React from "react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Home, Utensils, ChefHat } from "lucide-react";

export type NotFoundCopy = {
  badge: string;
  title: string;
  description: string;
  home: string;
  banchan: string;
  cookingMethods: string;
};

export const NOT_FOUND_COPY: Record<string, NotFoundCopy> = {
  ko: {
    badge: "404 · 페이지를 찾을 수 없습니다",
    title: "요청하신 페이지를 찾을 수 없습니다",
    description:
      "주소가 변경되었거나 현재 공개되지 않은 페이지입니다. 아래 메뉴에서 원하시는 한식 정보를 찾아보세요.",
    home: "홈으로 이동",
    banchan: "반찬 목록 보기",
    cookingMethods: "기본 조리법 보기",
  },
  en: {
    badge: "404 · Page Not Found",
    title: "We couldn't find that page",
    description:
      "The page may have moved or is not currently available. Use the links below to explore Korean food culture on K-BanChan.",
    home: "Go to Home",
    banchan: "Browse Banchan",
    cookingMethods: "Basic Cooking Methods",
  },
  ja: {
    badge: "404 · ページが見つかりません",
    title: "お探しのページが見つかりませんでした",
    description:
      "URLが変更されたか、現在公開されていないページです。下のリンクから韓国料理の情報をご覧ください。",
    home: "ホームへ戻る",
    banchan: "パンチャン一覧を見る",
    cookingMethods: "基本の調理法を見る",
  },
  zh: {
    badge: "404 · 未找到页面",
    title: "未能找到您访问的页面",
    description:
      "该页面可能已移动或尚未公开。您可以通过下方链接继续浏览韩食文化内容。",
    home: "返回首页",
    banchan: "浏览小菜目录",
    cookingMethods: "查看基础烹饪法",
  },
  es: {
    badge: "404 · Página no encontrada",
    title: "No pudimos encontrar esta página",
    description:
      "Es posible que la dirección haya cambiado o que el contenido aún no esté disponible. Explora la cocina coreana desde los siguientes enlaces.",
    home: "Ir al inicio",
    banchan: "Ver banchan",
    cookingMethods: "Métodos básicos de cocina",
  },
  fr: {
    badge: "404 · Page introuvable",
    title: "La page demandée est introuvable",
    description:
      "Cette page a peut-être été déplacée ou n'est pas encore publiée. Poursuivez votre découverte de la cuisine coréenne ci-dessous.",
    home: "Retour à l'accueil",
    banchan: "Découvrir les banchan",
    cookingMethods: "Techniques culinaires de base",
  },
  ar: {
    badge: "404 · الصفحة غير موجودة",
    title: "تعذّر العثور على الصفحة المطلوبة",
    description:
      "ربما تم تغيير الرابط أو أن هذه الصفحة غير متاحة حاليًا. يمكنك تصفح محتوى المطبخ الكوري من الروابط أدناه.",
    home: "العودة إلى الرئيسية",
    banchan: "تصفح أطباق البانشان",
    cookingMethods: "طرق الطهي الأساسية",
  },
  ru: {
    badge: "404 · Страница не найдена",
    title: "Запрашиваемая страница не найдена",
    description:
      "Возможно, адрес изменился или страница пока не опубликована. Вы можете перейти к другим разделам корейской кухни ниже.",
    home: "На главную",
    banchan: "Список панчханов",
    cookingMethods: "Базовые способы готовки",
  },
};

export default function NotFoundView() {
  const locale = useLocale();
  const copy = NOT_FOUND_COPY[locale] || NOT_FOUND_COPY.ko;
  const isRtl = locale === "ar";

  return (
    <>
      <Header />
      <main
        dir={isRtl ? "rtl" : "ltr"}
        className="flex-grow pt-24 pb-20 bg-slate-950 text-slate-100 min-h-screen flex items-center justify-center px-4 relative overflow-hidden"
      >
        <div className="max-w-xl w-full text-center bg-slate-900/60 border border-slate-800 rounded-3xl p-8 md:p-12 shadow-xl relative z-10">
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold tracking-wide mb-6">
            {copy.badge}
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold text-white mb-4">
            {copy.title}
          </h1>

          <p className="text-sm md:text-base text-slate-400 leading-relaxed mb-8">
            {copy.description}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>{copy.home}</span>
            </Link>

            <Link
              href="/banchan"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-sm font-semibold transition-colors"
            >
              <Utensils className="w-4 h-4 text-amber-400" />
              <span>{copy.banchan}</span>
            </Link>

            <Link
              href="/cooking-methods"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-sm font-semibold transition-colors"
            >
              <ChefHat className="w-4 h-4 text-emerald-400" />
              <span>{copy.cookingMethods}</span>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
