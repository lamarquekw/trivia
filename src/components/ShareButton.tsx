"use client";

import { useState } from "react";
import { t } from "@/lib/i18n";
import { shareText } from "@/lib/share";
import { useLang } from "@/lib/store";

export function ShareButton({ text, className = "btn-soft" }: { text: string; className?: string }) {
  const lang = useLang();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        if ((await shareText(text)) === "copied") {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }
      }}
    >
      {copied ? `✓ ${t("copied", lang)}` : `📤 ${t("share", lang)}`}
    </button>
  );
}
