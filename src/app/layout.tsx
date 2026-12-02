import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import WinterWonderland from "./components/WinterWonderland";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://nobe-dev-ops.vercel.app")
  ),
  title: "NOBE Illinois Portal",
  description: "National Organization for Business and Engineering - University of Illinois Attendance & Compliance Portal",
  icons: {
    icon: "/nobe_logo_f.svg",
  },
  openGraph: {
    title: "NOBE Illinois Portal",
    description: "National Organization for Business and Engineering - University of Illinois Attendance & Compliance Portal",
    type: "website",
    images: ["/nobe_logo_f.svg"],
  },
  twitter: {
    card: "summary",
    title: "NOBE Illinois Portal",
    description: "National Organization for Business and Engineering - University of Illinois Attendance & Compliance Portal",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <WinterWonderland />
        {children}
      </body>
    </html>
  );
}
