import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import type { AppIconId } from "./apps";

const PAPER = "#fff7ee";
const VIEW = "6 6 52 52";

function Buchstabe({ fill }: { fill: string }) {
  return (
    <text x="32" y="43" fill={fill} fontFamily="Outfit, ui-sans-serif, sans-serif" fontSize="28" fontWeight="700" textAnchor="middle">
      S
    </text>
  );
}

function glyphs(face: string, line: string, inner: string, outline: string): Record<string, ReactNode> {
  return {
    organizer: <Buchstabe fill={face} />,
    expose: <Buchstabe fill={face} />,
    selfpublishing: <Buchstabe fill={face} />,
    mockups: (
      <>
        <path d="m16 13 28 6v34l-28-7z" fill={face} />
        <path d="m44 19 6-4v34l-6 4z" fill={inner} stroke={outline} strokeWidth="1.5" />
        <path d="m16 13 6-4 28 6-6 4z" fill={face} opacity="0.55" />
        <path d="m23 25 14 3m-14 7 14 3" stroke={line} strokeWidth="3" />
      </>
    ),
    cover: (
      <>
        <path d="M18 12h28v40H18z" fill={face} />
        <path d="M18 12h6v40h-6z" fill={inner} opacity="0.7" />
        <path d="M28 22h12M28 30h12M28 38h8" stroke={line} strokeWidth="2.5" strokeLinecap="round" />
      </>
    ),
    layout: (
      <>
        <path d="M14 15h17v36H14zm20 0h16v36H34z" fill={face} />
        <path d="M19 24h8m-8 8h8m11-8h8m-8 8h8" stroke={line} strokeWidth="3" />
      </>
    ),
    metadaten: <path d="M14 48V16h7l11 16 11-16h7v32h-7V28l-11 15-11-15v20z" fill={face} />,
    editor: (
      <>
        <rect x="12" y="14" width="28" height="36" rx="3" fill={face} />
        <path d="M19 26h14M19 34h14M19 42h9" stroke={line} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M38 16l12 5-18 28-9 2 3-9z" fill={inner} stroke={outline} strokeWidth="2" strokeLinejoin="round" />
      </>
    ),
    audio: (
      <>
        <path d="M16 34v-6a16 16 0 0 1 32 0v6" fill="none" stroke={face} strokeWidth="6" strokeLinecap="round" />
        <rect x="10" y="32" width="12" height="18" rx="4" fill={face} />
        <rect x="42" y="32" width="12" height="18" rx="4" fill={face} />
      </>
    ),
    analyse: (
      <>
        <rect x="12" y="12" width="28" height="36" rx="3" fill={face} />
        <path d="M19 24h14M19 32h14M19 40h8" stroke={line} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="42" cy="42" r="9" fill={inner} stroke={outline} strokeWidth="3" />
        <path d="M48.5 48.5 56 56" stroke={outline} strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  };
}

const SOFT = glyphs("currentColor", PAPER, PAPER, "currentColor");

export function AppGlyph({ app, className = "size-9" }: { app: AppIconId; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={VIEW}
      data-app-icon={app}
      className={cn("text-primary", className)}
      aria-hidden="true"
      focusable="false"
    >
      {SOFT[app] ?? <Buchstabe fill="currentColor" />}
    </svg>
  );
}
