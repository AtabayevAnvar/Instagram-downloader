import React from "react";
import type { Metadata } from "next";
import { ResolveMediaSection } from "../../../features/resolve-media/ResolveMediaSection";
import { HowToSteps } from "../../../components/downloader/HowToSteps";
import { FaqAccordion } from "../../../components/downloader/FaqAccordion";

export const metadata: Metadata = {
  title: "Instagram Carousel Downloader — Save Multiple Photos & Videos (ZIP)",
  description: "Download all photos and videos from Instagram carousel posts individually or as a single ZIP archive.",
};

export default function CarouselDownloaderPage({ params }: { params: { locale: string } }) {
  return (
    <div className="py-10 sm:py-16">
      <div className="max-w-container mx-auto px-4 text-center mb-8">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-textPrimary max-w-3xl mx-auto">
          Instagram <span className="text-primary">Carousel</span> Downloader
        </h1>
        <p className="mt-4 text-sm sm:text-base text-textSecondary max-w-xl mx-auto">
          Download every image and video slide from Instagram carousel posts, or save all in one ZIP archive.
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
