import React from "react";
import { Copy, ArrowRight, DownloadCloud } from "lucide-react";
import { getDictionary } from "../../lib/i18n";

export const HowToSteps: React.FC<{ locale: string }> = ({ locale }) => {
  const dict = getDictionary(locale);

  const steps = [
    {
      icon: <Copy className="w-6 h-6 text-primary" />,
      title: dict.guide.step1Title,
      desc: dict.guide.step1Desc,
    },
    {
      icon: <ArrowRight className="w-6 h-6 text-primary" />,
      title: dict.guide.step2Title,
      desc: dict.guide.step2Desc,
    },
    {
      icon: <DownloadCloud className="w-6 h-6 text-primary" />,
      title: dict.guide.step3Title,
      desc: dict.guide.step3Desc,
    },
  ];

  return (
    <section className="mt-16 w-full max-w-container mx-auto px-4">
      <h3 className="text-xl sm:text-2xl font-bold text-center text-textPrimary mb-8">
        {dict.nav.guide}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {steps.map((step, idx) => (
          <div
            key={idx}
            className="flex flex-col items-center text-center p-6 bg-white border border-border rounded-lg shadow-xs hover:border-primary/40 transition-colors"
          >
            <div className="w-12 h-12 rounded-full bg-primary-light flex items-center justify-center mb-4">
              {step.icon}
            </div>
            <h4 className="font-semibold text-textPrimary text-base mb-2">{step.title}</h4>
            <p className="text-xs sm:text-sm text-textSecondary leading-relaxed">{step.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
