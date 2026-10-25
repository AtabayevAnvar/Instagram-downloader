import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — InstaSave",
  description: "Terms and conditions governing the use of the InstaSave Instagram media downloader platform.",
};

export default function TermsPage() {
  return (
    <div className="py-12 max-w-3xl mx-auto px-4 space-y-6 text-sm text-textSecondary leading-relaxed">
      <h1 className="text-3xl font-extrabold text-textPrimary text-center mb-8">
        Terms of Service
      </h1>

      <p>Last updated: October 24, 2026</p>

      <h2 className="text-lg font-bold text-textPrimary pt-4">1. Acceptance of Terms</h2>
      <p>
        By accessing or using InstaSave, you agree to comply with and be bound by these Terms of Service and all applicable copyright laws and regulations.
      </p>

      <h2 className="text-lg font-bold text-textPrimary pt-4">2. Permitted Use</h2>
      <p>
        InstaSave is provided exclusively for personal, fair-use, and authorized content archiving. You agree not to use this utility to infringe intellectual property rights, scrape media en masse, or distribute unauthorized commercial copies without consent.
      </p>

      <h2 className="text-lg font-bold text-textPrimary pt-4">3. Disclaimer of Affiliation</h2>
      <p>
        InstaSave is an independent web application. We are neither associated with, authorized by, nor sponsored by Instagram, Meta Platforms, Inc., or their respective subsidiaries.
      </p>
    </div>
  );
}
