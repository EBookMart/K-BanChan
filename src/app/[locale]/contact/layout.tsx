import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/site";

const CONTACT_META: Record<string, { title: string; description: string }> = {
  ko: {
    title: "문의하기 | K-BanChan",
    description: "K-BanChan에 의견과 문의를 보내 주세요. 콘텐츠 오류 제보, 제휴와 협업, 자료 사용 문의를 받습니다.",
  },
  en: {
    title: "Contact Us | K-BanChan",
    description: "Send your feedback and inquiries to K-BanChan. We welcome content error reports, partnerships, and material usage requests.",
  },
  ja: {
    title: "お問い合わせ | K-BanChan",
    description: "K-BanChanへのご意見・お問い合わせをお寄せください。内容の誤り報告、提携・協業、資料利用のご相談を受け付けています。",
  },
  zh: {
    title: "联系我们 | K-BanChan",
    description: "欢迎向 K-BanChan 发送意见与咨询。我们受理内容勘误反馈、合作洽谈及资料使用咨询。",
  },
  es: {
    title: "Contacto | K-BanChan",
    description: "Envía tus comentarios y consultas a K-BanChan. Recibimos reportes de errores, alianzas y solicitudes de uso de contenido.",
  },
  fr: {
    title: "Contact | K-BanChan",
    description: "Envoyez vos avis et demandes à K-BanChan : signalement d'erreurs, partenariats et demandes d'utilisation de contenus.",
  },
  ar: {
    title: "اتصل بنا | K-BanChan",
    description: "أرسل آراءك واستفساراتك إلى K-BanChan. نستقبل بلاغات الأخطاء وطلبات الشراكة والتعاون واستخدام المواد.",
  },
  ru: {
    title: "Контакты | K-BanChan",
    description: "Отправьте отзывы и запросы в K-BanChan: сообщения об ошибках, предложения о партнерстве и использовании материалов.",
  },
};

export async function generateMetadata({
  params: { locale },
}: {
  params: { locale: string };
}): Promise<Metadata> {
  const meta = CONTACT_META[locale] || CONTACT_META.en;
  const ogImage = `${SITE_URL}/logos/kbanchan-logo.png`;

  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/contact`,
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: `${SITE_URL}/${locale}/contact`,
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
      images: [ogImage],
    },
  };
}

export default function ContactLayout({ children }: { children: ReactNode }) {
  return children;
}
