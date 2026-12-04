import type { ReactNode } from "react";
import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

export async function generateMetadata({
  params: { locale },
}: {
  params: { locale: string };
}): Promise<Metadata> {
  return {
    alternates: {
      canonical: `${SITE_URL}/${locale}/privacy`,
    },
  };
}

export default function PrivacyLayout({ children }: { children: ReactNode }) {
  return children;
}
