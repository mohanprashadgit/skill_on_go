import React from "react";

export const TOOL_NAMES = {
  antigravity: "Google Antigravity",
  react: "React",
  tailwindcss: "Tailwind CSS",
  supabase: "Supabase",
  git: "Git",
  github: "GitHub",
  vercel: "Vercel",
  flutter: "Flutter",
};

export function ToolMark({ tool, label = false }) {
  return (
    <span className="tool-mark" data-tool={tool}>
      <img src={`./technology/${tool}.svg`} width="48" height="48"
        alt={label ? "" : TOOL_NAMES[tool]} loading="lazy" draggable="false" />
      {label && <span>{TOOL_NAMES[tool]}</span>}
    </span>
  );
}
