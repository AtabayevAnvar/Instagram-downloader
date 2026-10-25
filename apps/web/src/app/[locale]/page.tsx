import React from "react";
import { ResolveMediaSection } from "../../features/resolve-media/ResolveMediaSection";
import { HowToSteps } from "../../components/downloader/HowToSteps";
import { FaqAccordion } from "../../components/downloader/FaqAccordion";
import { getDictionary } from "../../lib/i18n";
import { Zap, ShieldCheck, Smartphone } from "lucide-react";

export default function HomePage({ params }: { params: { locale: string } }) {
  const dict = getDictionary(params.locale);

  return (
    <div className="py-10 sm:py-16">
      {/* Hero Section */}
      <div className="max-w-container mx-auto px-4 text-center mb-8">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-textPrimary max-w-3xl mx-auto">
          {dict.app.title}
        </h1>
        <p className="mt-4 text-sm sm:text-base text-textSecondary max-w-xl mx-auto">
          {dict.app.tagline}
        </p>
      </div>

      {/* Downloader Input & Result Section */}
      <div className="max-w-container mx-auto px-4">
        <ResolveMediaSection locale={params.locale} />
      </div>

      {/* Features Showcase */}
      <section className="mt-20 max-w-container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-surface border border-border rounded-lg text-center">
            <div className="w-10 h-10 rounded-md bg-white border border-border flex items-center justify-center mx-auto mb-3 text-primary shadow-xs">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-textPrimary text-base mb-1">
              {dict.features.fastTitle}
            </h3>
            <p className="text-xs text-textSecondary leading-relaxed">
              {dict.features.fastDesc}
            </p>
          </div>

          <div className="p-6 bg-surface border border-border rounded-lg text-center">
            <div className="w-10 h-10 rounded-md bg-white border border-border flex items-center justify-center mx-auto mb-3 text-primary shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-textPrimary text-base mb-1">
              {dict.features.safeTitle}
            </h3>
            <p className="text-xs text-textSecondary leading-relaxed">
              {dict.features.safeDesc}
            </p>
          </div>

          <div className="p-6 bg-surface border border-border rounded-lg text-center">
            <div className="w-10 h-10 rounded-md bg-white border border-border flex items-center justify-center mx-auto mb-3 text-primary shadow-xs">
              <Smartphone className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-textPrimary text-base mb-1">
              {dict.features.allDevicesTitle}
            </h3>
            <p className="text-xs text-textSecondary leading-relaxed">
              {dict.features.allDevicesDesc}
            </p>
          </div>
        </div>
      </section>

      {/* Guide Steps */}
      <HowToSteps locale={params.locale} />

      {/* FAQ */}
      <FaqAccordion locale={params.locale} />
    </div>
  );
}
