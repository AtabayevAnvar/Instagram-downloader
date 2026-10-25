import React from "react";
import type { Metadata } from "next";
import { ResolveMediaSection } from "../../../features/resolve-media/ResolveMediaSection";
import { HowToSteps } from "../../../components/downloader/HowToSteps";
import { FaqAccordion } from "../../../components/downloader/FaqAccordion";

export const metadata: Metadata = {
  title: "Instagram Reels Downloader — Save Reels in MP4 HD",
  description: "Download Instagram Reels videos online in high definition MP4 for free. Fast, watermarks-free and simple.",
};

export default function ReelsDownloaderPage({ params }: { params: { locale: string } }) {
  return (
    <div className="py-10 sm:py-16">
      <div className="max-w-container mx-auto px-4 text-center mb-8">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-textPrimary max-w-3xl mx-auto">
          Instagram <span className="text-primary">Reels</span> Downloader
        </h1>
        <p className="mt-4 text-sm sm:text-base text-textSecondary max-w-xl mx-auto">
          Save your favorite Instagram Reels in high definition MP4 format directly to your device.
        </p>
      </div>

      <div className="max-w-container mx-auto px-4">
        <ResolveMediaSection locale={params.locale} />
      </div>

      <HowToSteps locale={params.locale} />
      <FaqAccordion locale={params.locale} />
    </div>
  );
}
