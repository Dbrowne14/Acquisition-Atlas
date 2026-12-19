import type { Metadata } from "next";
import { IBM_Plex_Mono, Inter } from "next/font/google";
import { Shell } from "@/components/shell/Shell";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex", display: "swap" });

export const metadata: Metadata = {
  title: "Acquisition Atlas",
  description: "Strategic acquisition simulator: see how acquisitions change your business.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${inter.variable} ${plex.variable}`}>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
