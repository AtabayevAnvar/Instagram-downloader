import React from "react";
import type { Metadata } from "next";
import { FaqAccordion } from "../../../components/downloader/FaqAccordion";

export const metadata: Metadata = {
  title: "Frequently Asked Questions (FAQ) — InstaSave",
  description: "Find answers to common questions about downloading Instagram media, video quality, privacy and formats.",
};

export default function FaqPage({ params }: { params: { locale: string } }) {
  return (
    <div className="py-12 max-w-3xl mx-auto px-4">
      <h1 className="text-3xl font-extrabold text-textPrimary text-center mb-6">
        Frequently Asked Questions
      </h1>
      <p className="text-textSecondary text-center leading-relaxed mb-10">
        Everything you need to know about InstaSave features, security and file formats.
      </p>

      <FaqAccordion locale={params.locale} />
    </div>
  );
}
