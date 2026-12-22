import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Hamro Khabar — Live Nepal & World News",
  description: "Real-time national and international news portal for Nepal.",
  verification: {
    google: "5l2Jze8Co-PJMEkxAq7622xahFy1AZ-CFS69Wm3rbPQ",
  },
  openGraph: {
    title: "Hamro Khabar — Live Nepal & World News",
    description: "Real-time national and international news portal for Nepal.",
    url: "https://hamro-khabar.vercel.app",
    siteName: "Hamro Khabar",
    images: [{ url: "/logo.png" }],
    type: "website",
  },
};
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Analytics />
        <body className="...">
  {children}
  <Analytics />
</body>
      </body>
    </html>
  );
}
