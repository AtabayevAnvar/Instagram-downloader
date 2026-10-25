import type { Metadata } from "next";
import "../globals.css";
import { Header } from "../../components/layout/Header";
import { Footer } from "../../components/layout/Footer";
import { getDictionary } from "../../lib/i18n";

export async function generateMetadata({
  params,
}: {
  params: { locale: string };
}): Promise<Metadata> {
  const dict = getDictionary(params.locale);

  return {
    title: {
      default: `${dict.app.name} — ${dict.app.title}`,
      template: `%s | ${dict.app.name}`,
    },
    description: dict.app.description,
    keywords: [
      "Instagram downloader",
      "Instagram reels download",
      "Instagram photo download",
      "Instagram video download",
      "Instagram carousel download",
      "Save IG video",
      "InstaSave",
    ],
    metadataBase: new URL("https://instasave.app"),
    alternates: {
      canonical: `/${params.locale}`,
      languages: {
        en: "/en",
        ru: "/ru",
        uz: "/uz",
      },
    },
    openGraph: {
      title: dict.app.title,
      description: dict.app.description,
      type: "website",
      locale: params.locale,
      siteName: "InstaSave",
    },
  };
}

export default function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  return (
    <div className="min-h-screen flex flex-col justify-between selection:bg-primary-light selection:text-primary">
      <div>
        <Header locale={params.locale} />
        <main>{children}</main>
      </div>
      <Footer locale={params.locale} />
    </div>
  );
}
