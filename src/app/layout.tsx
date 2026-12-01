import type { Metadata } from "next";
import { Suspense } from "react";
import { VideoPreview } from "@/features/search/VideoPreview";
import { SearchEntry } from "@/features/search/SearchEntry";
import { Toaster } from "@/components/ui/sonner";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { getSession } from "@/lib/auth";
import { LibraryProvider } from "@/features/library/LibraryProvider";

export const metadata: Metadata = {
  title: "Flick Hut",
  description: "发现影片、选择片源，接着上次的进度看。",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSession();
  return (
    <html lang="zh-CN" className="dark">
      <body className="antialiased">
        <LibraryProvider username={user?.username || null}>
          <Suspense fallback={null}>
            <SearchEntry />
          </Suspense>
          {children}
          <VideoPreview />
        </LibraryProvider>
        <Analytics />
        <SpeedInsights />
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
