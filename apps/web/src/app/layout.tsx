import React from "react";
import "./globals.css";

export const metadata = {
  metadataBase: new URL("https://instasave.app"),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-textPrimary">
        {children}
      </body>
    </html>
  );
}
