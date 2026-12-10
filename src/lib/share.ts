"use client";

/** Share text with the system share sheet, or copy it. Returns "copied" when it fell back to the clipboard. */
export async function shareText(text: string): Promise<"shared" | "copied" | "failed"> {
  const url = typeof location === "undefined" ? undefined : location.origin;
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ text, url });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "failed";
    }
  }
  try {
    await navigator.clipboard.writeText(url ? `${text} ${url}` : text);
    return "copied";
  } catch {
    return "failed";
  }
}
