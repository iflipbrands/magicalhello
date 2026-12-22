import type { Metadata, Viewport } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { AppChrome } from "@/components/app-chrome";
import { LiveAgentTracking } from "@/components/liveagent-tracking";
import { MotionProvider } from "@/components/motion-provider";
import { productConfig } from "@/lib/config";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: {
    default: productConfig.name,
    template: `%s · ${productConfig.name}`,
  },
  description: productConfig.description,
  applicationName: productConfig.name,
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: productConfig.name,
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  openGraph: {
    title: productConfig.name,
    description: productConfig.description,
    siteName: productConfig.name,
    type: "website",
    images: [
      {
        url: "/images/santa.jpg",
        width: 570,
        height: 917,
        alt: "Santa Claus seated by the fire",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#9e1b2e",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${outfit.variable} ${fraunces.variable} ${outfit.className} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <MotionProvider>
          <AppChrome>{children}</AppChrome>
        </MotionProvider>
        <LiveAgentTracking />
      </body>
    </html>
  );
}
