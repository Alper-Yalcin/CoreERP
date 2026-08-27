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
  const title = "CoreERP — Connected business operations";
  const description = "Run sales, purchasing, inventory, invoicing and accounting from one connected workspace.";
  return {
    metadataBase: new URL(base),
    title: { default: title, template: "%s · CoreERP" }, description,
    icons: { icon: "/favicon.svg" },
    openGraph: { title, description, type:"website", url:base, siteName:"CoreERP", images:[{url:`${base}/og.png`,width:1200,height:630,alt:"CoreERP connected business workspace"}] },
    twitter: { card:"summary_large_image", title, description, images:[`${base}/og.png`] },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={geist.variable}>{children}</body></html>;
}
