import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: { siteName: SITE_NAME, locale: "ko_KR", type: "website" },
};

export const viewport: Viewport = { themeColor: "#1e2a4a", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body className="flex min-h-dvh flex-col bg-white pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] text-night">
        <main className="flex flex-1 flex-col">{children}</main>
        <footer className="flex flex-wrap items-center justify-between gap-x-4 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-sm">
          <span>캠핑장 정보: 한국관광공사 고캠핑</span>
          <Link href="/region/" className="underline underline-offset-4">
            지역별 캠핑장
          </Link>
        </footer>
      </body>
    </html>
  );
}
