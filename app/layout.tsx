import type { Metadata, Viewport } from "next"
import { Geist_Mono, Public_Sans, Roboto_Slab } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

const robotoSlabHeading = Roboto_Slab({
  subsets: ["latin"],
  variable: "--font-heading",
})

const description =
  "See how a GitHub Actions run unfolds: every job, how they connect and where the time went."

export const metadata: Metadata = {
  metadataBase: new URL("https://rill.sahil.lol"),
  title: { default: "rill · GitHub Actions visualizer", template: "%s · rill" },
  description,
  applicationName: "rill",
  appleWebApp: { title: "rill", statusBarStyle: "black-translucent" },
  openGraph: {
    type: "website",
    siteName: "rill",
    title: "rill · GitHub Actions visualizer",
    description,
  },
  twitter: { card: "summary", title: "rill", description },
}

export const viewport: Viewport = {
  // Match the page background so browser chrome blends in, in both themes.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c090c" },
  ],
  viewportFit: "cover",
}

const publicSans = Public_Sans({ subsets: ["latin"], variable: "--font-sans" })

// Only commit hashes use the mono face; keep it off the critical path.
const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  preload: false,
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        publicSans.variable,
        robotoSlabHeading.variable
      )}
    >
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
