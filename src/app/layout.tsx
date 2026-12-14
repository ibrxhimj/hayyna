import type { Metadata, Viewport } from "next";
import "./globals.css";
import SessionProvider from "@/components/Session";
import TabBar from "@/components/TabBar";
import { getI18n } from "@/lib/prefs";
import { getViewer } from "@/lib/data";
import { IS_DEMO } from "@/lib/supabase/server";
import { profileReady } from "@/lib/types";

const SITE = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Hayyna · What's on in your town", template: "%s · Hayyna" },
  description: "Find what's on this week in Madinat Zayed, Al Dhannah and across Al Dhafra. Join or list a club, and meet the people who live around you.",
  applicationName: "Hayyna",
  appleWebApp: { capable: true, title: "Hayyna", statusBarStyle: "default" },
  openGraph: { type: "website", siteName: "Hayyna" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, t, dir } = await getI18n();
  const v = await getViewer();
  const viewer = {
    signedIn: !!v.userId,
    ready: profileReady(v.profile),
    isModerator: !!v.profile?.is_moderator,
    profile: v.profile,
  };
  return (
    <html lang={locale} dir={dir}>
      <body>
        <SessionProvider t={t} locale={locale} demo={IS_DEMO} viewer={viewer}>
          {IS_DEMO && (
            <div className="t-foot px-4 py-2 text-center font-medium" style={{ background: "var(--warn-soft)", color: "var(--warn)" }}>
              {t.demo.banner}
            </div>
          )}
          <main className="content-bottom min-h-dvh">{children}</main>
          <TabBar />
        </SessionProvider>
      </body>
    </html>
  );
}
