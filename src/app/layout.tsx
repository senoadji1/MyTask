import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Task & Activity Tracker",
  description: "Fullstack task and activity tracker with custom categories",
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
