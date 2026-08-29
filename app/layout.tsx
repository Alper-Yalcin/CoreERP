import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const base = `${protocol}://${host}`;
  const title = "CoreERP — Bağlantılı iş operasyonları";
  const description = "Satış, satın alma, stok, faturalama ve muhasebeyi tek bir bağlantılı çalışma alanından yönetin.";
  return {
    metadataBase: new URL(base),
    title: { default: title, template: "%s · CoreERP" }, description,
    icons: { icon: "/favicon.svg" },
    openGraph: { title, description, type:"website", locale:"tr_TR", url:base, siteName:"CoreERP", images:[{url:`${base}/og.png`,width:1200,height:630,alt:"CoreERP bağlantılı iş yönetimi çalışma alanı"}] },
    twitter: { card:"summary_large_image", title, description, images:[`${base}/og.png`] },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="tr" suppressHydrationWarning><body className={geist.variable}>{children}</body></html>;
}
