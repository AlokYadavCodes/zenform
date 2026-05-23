import type { Metadata } from "next";
import "./globals.css";
import { GlobalProviders } from "~/providers/global";

export const metadata: Metadata = {
  title: "Zenform",
  description: "Build beautiful forms, effortlessly",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <GlobalProviders>{children}</GlobalProviders>
      </body>
    </html>
  );
}
