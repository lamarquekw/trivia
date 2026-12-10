"use client";

import Link from "next/link";
import { useEffect } from "react";
import { setLang, useLang } from "@/lib/store";
import { t } from "@/lib/i18n";


/** Keeps <html lang/dir> in step with the chosen language. */
export function DocumentLang() {
  const lang = useLang();
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  return null;
}

export function SiteHeader() {
  const lang = useLang();
  return (
    <header className="sticky top-0 z-30 border-b border-brand-line/70 bg-white/80 backdrop-blur-lg">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-3" aria-label={t("home", lang)}>
          <span className="block rounded-2xl bg-gradient-to-br from-brand-bright to-brand p-1.5 shadow-soft">
            <span className="flex size-10 items-center justify-center text-xl font-bold text-white" aria-hidden>?</span>
          </span>
          <span className="hidden font-display text-lg font-bold leading-tight whitespace-nowrap text-brand-navy min-[440px]:block">
            {t("appTitle", lang)}
          </span>
        </Link>

        <nav className="flex items-center gap-1.5 text-sm">
          <Link href="/#live" className="hidden rounded-full px-3 py-2 font-medium text-ink hover:bg-brand-mist sm:block">
            {t("liveTitle", lang)}
          </Link>
          <Link href="/#questions" className="hidden rounded-full px-3 py-2 font-medium text-ink hover:bg-brand-mist sm:block">
            {t("practice", lang)}
          </Link>
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "ar" : "en")}
            className="rounded-full px-3 py-2 font-semibold whitespace-nowrap text-brand ring-1 ring-brand-line hover:bg-brand-mist"
            lang={lang === "en" ? "ar" : "en"}
          >
            {t("switchLang", lang)}
          </button>
          <Link href="/join" className="btn-primary px-4 py-2 text-sm whitespace-nowrap">
            {t("joinGame", lang)}
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const lang = useLang();
  return (
    <footer className="mt-16 border-t border-brand-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted">
        <p className="max-w-2xl leading-6">{t("footerNote", lang)}</p>
        <p>© {t("copyright", lang)}</p>
      </div>
    </footer>
  );
}
