import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Fraunces, Noto_Serif, Noto_Serif_Display, Nunito_Sans } from "next/font/google";
import { Chrome } from "@/components/chrome";
import { PwaRegister } from "@/components/pwa";
import { RestSessionProvider } from "@/components/rest-session";
import { SessionProvider } from "@/components/session";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
});

const nunito = Nunito_Sans({
  subsets: ["latin"],
  variable: "--font-nunito",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
});

const notoSerifDisplay = Noto_Serif_Display({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-noto-serif-display",
});

const notoSerif = Noto_Serif({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-noto-serif",
});

export const metadata: Metadata = {
  title: "APF Wellness",
  description: "Coaching and workout app for APF Wellness, a women's strength and wellness studio in Spokane Valley.",
  applicationName: "APF Wellness",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "APF Wellness",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icons/apf-elite-logo-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/apf-elite-logo-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apf-elite-logo-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#111111",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${fraunces.variable} ${nunito.variable} ${cormorant.variable} ${notoSerifDisplay.variable} ${notoSerif.variable} antialiased`}>
        <SessionProvider>
          <RestSessionProvider>
            <PwaRegister />
            <Chrome>{children}</Chrome>
          </RestSessionProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
