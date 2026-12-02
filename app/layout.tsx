import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Needle — Guess the song",
  description: "Challenge your friends to name your favorite songs.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
