import type { Metadata } from "next";
import RootNotFoundView from "@/components/RootNotFoundView";
import "./globals.css";

export const metadata: Metadata = {
  title: "404 | K-BanChan",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootNotFoundPage() {
  return (
    <html lang="ko">
      <body className="antialiased min-h-screen flex flex-col bg-slate-950 text-slate-100">
        <RootNotFoundView />
      </body>
    </html>
  );
}
