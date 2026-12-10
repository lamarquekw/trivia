import type { CategoryId } from "./questions";

/** Friendly icon and accent colours for each subject. */
export const categoryStyle: Record<CategoryId, { icon: string; tint: string; text: string; bar: string }> = {
  science: { icon: "🔬", tint: "bg-[#e4f7f4]", text: "text-[#0b7a6c]", bar: "from-[#20c4ae] to-[#0b8f7e]" },
  history: { icon: "🏛️", tint: "bg-[#fff3e0]", text: "text-[#a35a00]", bar: "from-[#f5a524] to-[#e07b00]" },
  geography: { icon: "🌍", tint: "bg-[#e6f4ea]", text: "text-[#2f7a3e]", bar: "from-[#5cc27a] to-[#2f8f4a]" },
  film: { icon: "🎬", tint: "bg-[#fde8ef]", text: "text-[#b02a5b]", bar: "from-[#f472a0] to-[#d1366e]" },
  sport: { icon: "⚽", tint: "bg-[#e8f0fe]", text: "text-[#2b59c3]", bar: "from-[#5b8def] to-[#2b59c3]" },
  music: { icon: "🎵", tint: "bg-brand-mist", text: "text-brand", bar: "from-brand-bright to-brand" },
  literature: { icon: "📚", tint: "bg-[#f6efe6]", text: "text-[#8a5a2b]", bar: "from-[#c99a6b] to-[#8a5a2b]" },
  technology: { icon: "💻", tint: "bg-[#eceff4]", text: "text-[#3d4a5c]", bar: "from-[#7d8aa0] to-[#3d4a5c]" },
};

export const difficultyStyle = {
  easy: "bg-ok-bg text-ok",
  medium: "bg-sun-bg text-[#9a5b00]",
  hard: "bg-bad-bg text-bad",
} as const;

export const difficultyIcon = { easy: "●", medium: "●●", hard: "●●●" } as const;
