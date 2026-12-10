"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** QR code that opens the join page with this game's PIN already filled in. */
export function JoinQr({ url, label }: { url: string; label: string }) {
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
    if (!url) return;
    let live = true;
    QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#1e1440", light: "#ffffff" } })
      .then((s) => live && setSvg(s))
      .catch(() => live && setSvg(null));
    return () => {
      live = false;
    };
  }, [url]);

  return (
    <div
      role="img"
      aria-label={label}
      data-testid="join-qr"
      data-url={url}
      className="mx-auto size-56 rounded-3xl bg-white p-3 shadow-lg [&_svg]:size-full"
      // The SVG is generated locally by the qrcode library from our own URL.
      dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
    />
  );
}
