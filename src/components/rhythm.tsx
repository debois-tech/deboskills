import type { ReactNode } from "react";
import { PixelEdge } from "./PixelEdge";

export type RhythmItem = { key: string; render: (theme: "light" | "white") => ReactNode };

/**
 * Lays out sections so tones alternate black / white and the LAST section is white (it shares its surface with the white footer).
 * Tones are assigned backwards from the end, so pages whose sections are optional (a program with no batches, say) keep the rhythm.
 * A PixelEdge is drawn wherever the tone changes, including between the black page hero and a white first section.
 * If the first section lands black it simply continues the hero (the same allowance the main site gives Hero to About).
 */
export function rhythm(items: RhythmItem[]): ReactNode[] {
  const out: ReactNode[] = [];
  let prevWhite = false; // the page hero above is black
  items.forEach((item, i) => {
    const white = (items.length - 1 - i) % 2 === 0;
    if (white !== prevWhite) out.push(<PixelEdge key={`edge-${item.key}`} from={prevWhite ? "#ffffff" : "var(--paper)"} to={white ? "#ffffff" : "var(--paper)"} />);
    out.push(item.render(white ? "white" : "light"));
    prevWhite = white;
  });
  return out;
}
