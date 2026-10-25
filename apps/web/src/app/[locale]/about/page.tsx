import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About InstaSave — Safe, Modern Media Utility",
  description: "About InstaSave: our mission, values, privacy-first commitment and engineering standards.",
};

export default function AboutPage() {
  return (
    <div className="py-12 max-w-3xl mx-auto px-4 space-y-6">
      <h1 className="text-3xl font-extrabold text-textPrimary text-center mb-8">
        About InstaSave
      </h1>

      <p className="text-sm sm:text-base text-textSecondary leading-relaxed">
        <strong>InstaSave</strong> is an engineering-first, high performance web utility designed to simplify saving publicly available media from Instagram. Our platform is built with a strict focus on user privacy, cryptographic stream security, and minimal latency.
      </p>

      <div className="bg-surface border border-border rounded-lg p-6 space-y-4 mt-6">
        <h3 className="font-bold text-textPrimary text-lg">Our Core Principles</h3>
        <ul className="list-disc pl-5 space-y-2 text-sm text-textSecondary">
          <li><strong>Zero Credential Retention:</strong> We never prompt for Instagram account passwords, cookies or private credentials.</li>
          <li><strong>No Permanent Media Storage:</strong> Downloaded files stream directly to your device via an ephemeral proxy; no user media is permanently archived on our database servers.</li>
          <li><strong>Respect for Creators:</strong> We encourage fair use and personal archiving, while providing rapid DMCA content takedown tools for copyright owners.</li>
        </ul>
      </div>
    </div>
  );
}
