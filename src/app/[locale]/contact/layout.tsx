import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/site";

export async function generateMetadata({
  params: { locale },
}: {
  params: { locale: string };
}): Promise<Metadata> {
  const isKo = locale === "ko";
  const title = isKo ? "문의하기 | K-BanChan" : "Contact Us | K-BanChan";
  const description = isKo
    ? "K-BanChan에 의견과 문의를 보내 주세요. 콘텐츠 오류 제보, 제휴와 협업, 자료 사용 문의를 받습니다."
    : "Send your feedback and inquiries to K-BanChan. We welcome content corrections, partnership proposals, and licensing requests.";
  const ogImage = `${SITE_URL}/logos/kbanchan-logo.png`;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/contact`,
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${locale}/contact`,
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default function ContactLayout({ children }: { children: ReactNode }) {
  return children;
}
