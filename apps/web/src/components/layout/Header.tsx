"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Download, Menu, X } from "lucide-react";
import { LanguageSwitcher } from "../../features/language-switcher/LanguageSwitcher";
import { getDictionary } from "../../lib/i18n";

export const Header: React.FC<{ locale: string }> = ({ locale }) => {
  const dict = getDictionary(locale);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: `/${locale}`, label: dict.nav.home },
    { href: `/${locale}/instagram-reels-downloader`, label: dict.nav.reels },
    { href: `/${locale}/instagram-photo-downloader`, label: dict.nav.photos },
    { href: `/${locale}/instagram-carousel-downloader`, label: dict.nav.carousel },
    { href: `/${locale}/how-to-download-instagram-videos`, label: dict.nav.guide },
    { href: `/${locale}/faq`, label: dict.nav.faq },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-border shadow-xs">
      <div className="max-w-container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href={`/${locale}`} className="flex items-center gap-2 group">
          <div className="w-9 h-9 rounded-md bg-insta-gradient flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-105">
            <Download className="w-5 h-5 stroke-[2.5]" />
          </div>
          <span className="text-xl font-bold tracking-tight text-textPrimary">
            Insta<span className="text-primary">Save</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-textSecondary hover:text-primary transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right side: Language Switcher & Mobile Menu Button */}
        <div className="flex items-center gap-3">
          <LanguageSwitcher currentLocale={locale} />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-textSecondary hover:text-textPrimary rounded-md hover:bg-surface focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-border bg-white px-4 pt-2 pb-4 space-y-1 shadow-lg">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-base font-medium text-textPrimary hover:bg-surface hover:text-primary transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
};
