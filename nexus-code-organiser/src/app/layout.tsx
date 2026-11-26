import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "../components/Providers";

export const metadata: Metadata = {
  title: "Nexus Code - Competitive Coding & Contest Platform",
  description: "Next-gen competitive coding contest platform, interactive IDE, live leaderboard & contest management for Nexus Code",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
