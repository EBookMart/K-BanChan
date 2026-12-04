import type { Metadata } from "next";
import NotFoundView from "@/components/NotFoundView";

export const metadata: Metadata = {
  title: "404 | K-BanChan",
  robots: {
    index: false,
    follow: false,
  },
};

export default function LocaleNotFoundPage() {
  return <NotFoundView />;
}
