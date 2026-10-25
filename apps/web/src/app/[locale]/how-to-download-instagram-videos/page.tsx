import React from "react";
import type { Metadata } from "next";
import { HowToSteps } from "../../../components/downloader/HowToSteps";

export const metadata: Metadata = {
  title: "How to Download Instagram Videos, Reels and Photos — Step-by-Step Guide",
  description: "Learn how to easily save Instagram videos, Reels, carousels and photos on iPhone, Android, PC or Mac.",
};

export default function HowToPage({ params }: { params: { locale: string } }) {
  return (
    <div className="py-12 max-w-3xl mx-auto px-4">
      <h1 className="text-3xl font-extrabold text-textPrimary text-center mb-6">
        How to Download Instagram Videos & Photos
      </h1>
      <p className="text-textSecondary text-center leading-relaxed mb-10">
        Follow this simple three-step tutorial to save high-definition media to your device in seconds without installing any apps.
      </p>

      <HowToSteps locale={params.locale} />

      <div className="mt-16 space-y-6 text-sm text-textSecondary leading-relaxed border-t border-border pt-8">
        <h3 className="text-lg font-bold text-textPrimary">Supported Devices & Browsers</h3>
        <p>
          InstaSave works seamlessly across iOS Safari, Android Chrome, Windows, macOS and Linux without third-party extension requirements.
        </p>
      </div>
    </div>
  );
}
