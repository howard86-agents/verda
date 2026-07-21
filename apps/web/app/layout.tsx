import "./globals.css";
import type { Metadata, Viewport } from "next";
import {
  Inter,
  JetBrains_Mono,
  Noto_Sans_JP,
  Noto_Serif_JP,
  Shippori_Mincho,
} from "next/font/google";
import { Providers } from "./providers";

const shippori = Shippori_Mincho({
  display: "swap",
  subsets: ["latin"],
  variable: "--ff-display",
  weight: ["400", "500", "700"],
});

const inter = Inter({
  display: "swap",
  subsets: ["latin"],
  variable: "--ff-sans",
  weight: ["400", "500", "600"],
});

const mono = JetBrains_Mono({
  display: "swap",
  subsets: ["latin"],
  variable: "--ff-mono",
  weight: ["400", "500"],
});

// Japanese faces — large; don't preload, used only for CJK glyph coverage.
const notoSansJp = Noto_Sans_JP({
  display: "swap",
  preload: false,
  variable: "--ff-jp-sans",
  weight: ["400", "500"],
});

const notoSerifJp = Noto_Serif_JP({
  display: "swap",
  preload: false,
  variable: "--ff-jp-serif",
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  description:
    "A multimedia story center — brand stories, reader submissions, and a growable garden of nutrient points.",
  title: "Verda · Story Center · 故事中心",
};

export const viewport: Viewport = {
  initialScale: 1,
  width: "device-width",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      className={`${shippori.variable} ${inter.variable} ${mono.variable} ${notoSansJp.variable} ${notoSerifJp.variable}`}
      lang="en"
      suppressHydrationWarning
    >
      <head>
        <script src="/theme-init.js" />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
