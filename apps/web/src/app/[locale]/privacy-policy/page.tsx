import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — InstaSave",
  description: "Learn about how InstaSave protects your personal data and maintains a minimal-data retention policy.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="py-12 max-w-3xl mx-auto px-4 space-y-6 text-sm text-textSecondary leading-relaxed">
      <h1 className="text-3xl font-extrabold text-textPrimary text-center mb-8">
        Privacy Policy
      </h1>

      <p>Last updated: October 24, 2026</p>

      <h2 className="text-lg font-bold text-textPrimary pt-4">1. Data Minimization</h2>
      <p>
        InstaSave operates on strict data minimization principles. We do not require account registration, email addresses, or social media login credentials to access our downloading tools.
      </p>

      <h2 className="text-lg font-bold text-textPrimary pt-4">2. Logging and IP Retention</h2>
      <p>
        We do not permanently store user IP addresses or browsing activity. Temporary server access logs are strictly used for DDoS mitigation and abusive rate-limiting, and are automatically purged.
      </p>

      <h2 className="text-lg font-bold text-textPrimary pt-4">3. Third-Party Media Delivery</h2>
      <p>
        Media streams are piped ephemerally from authorized sources through cryptographically signed, short-lived tokens (5-minute TTL) directly to your device. No permanent copies of user-requested videos or images are preserved in our databases.
      </p>
    </div>
  );
}
