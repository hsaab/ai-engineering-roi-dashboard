import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { SideNav } from "@/components/SideNav";
import { PrototypeBanner } from "@/components/PrototypeBanner";
import { Footer } from "@/components/Footer";
import { AiChatLauncher } from "@/components/AiChatLauncher";

export const metadata: Metadata = {
  title: "AI Engineering ROI Dashboard",
  description:
    "Executive prototype showing how AI coding spend converts into merged, production-quality output. Representative data only.",
};

/**
 * Root layout — applies the persistent prototype banner, sidebar nav, and
 * footer disclaimer to every page. Pages render inside the central column.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="flex min-h-screen flex-col">
          <PrototypeBanner />
          <div className="flex flex-1 flex-col lg:flex-row">
            <aside className="border-b border-border bg-slate-50/40 lg:w-72 lg:border-b-0 lg:border-r">
              <SideNav />
            </aside>
            <main className="flex-1 px-6 py-6 md:px-10">{children}</main>
          </div>
          <Footer />
        </div>
        <AiChatLauncher />
      </body>
    </html>
  );
}
