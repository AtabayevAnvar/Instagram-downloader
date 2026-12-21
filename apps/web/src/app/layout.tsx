import React from "react";
import Script from "next/script";
import { TelegramWebAppInit } from "../components/layout/TelegramWebAppInit";
import "./globals.css";

export const metadata = {
  metadataBase: new URL("https://instasave-uz.vercel.app"),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-textPrimary">
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="afterInteractive"
        />
        <TelegramWebAppInit />
        {children}
      </body>
    </html>
  );
}
