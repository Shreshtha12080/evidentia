import type { Metadata } from "next";
import { SiteAssistant } from "./components/site-assistant";
import "./globals.css";

export const metadata: Metadata = {
  title: "Evidentia — From question to traceable evidence",
  description:
    "A clearer path through clinical research. Explore literature, compare evidence, and keep every claim connected to its source.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        {children}
        <SiteAssistant />
      </body>
    </html>
  );
}
