import React from "react";
import Link from "next/link";
import { getDictionary } from "../../lib/i18n";

export const Footer: React.FC<{ locale: string }> = ({ locale }) => {
  const dict = getDictionary(locale);

  const legalLinks = [
    { href: `/${locale}/privacy-policy`, label: dict.nav.privacy },
    { href: `/${locale}/terms`, label: dict.nav.terms },
    { href: `/${locale}/copyright`, label: dict.nav.copyright },
    { href: `/${locale}/about`, label: dict.nav.about },
    { href: `/${locale}/contact`, label: dict.nav.contact },
  ];

  return (
    <footer className="bg-surface border-t border-border mt-20 pt-12 pb-8">
      <div className="max-w-container mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-border">
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight text-textPrimary">
              Insta<span className="text-primary">Save</span>
            </span>
            <span className="text-xs text-textSecondary bg-white border border-border px-2 py-0.5 rounded-sm">
              v1.0
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            {legalLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-xs text-textSecondary hover:text-textPrimary transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="pt-6 text-center space-y-2">
          <p className="text-xs text-textSecondary max-w-2xl mx-auto leading-relaxed">
            {dict.footer.disclaimer}
          </p>
          <p className="text-xs text-textSecondary font-medium">
            © {new Date().getFullYear()} InstaSave. {dict.footer.rights}
          </p>
        </div>
      </div>
    </footer>
  );
};
