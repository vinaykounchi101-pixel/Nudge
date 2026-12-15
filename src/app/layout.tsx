import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nudge",
  description:
    "Nudge — AI-Powered Productivity & Agentic Task Management Application",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
