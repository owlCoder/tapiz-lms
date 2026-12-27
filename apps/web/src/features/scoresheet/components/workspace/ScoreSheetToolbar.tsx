import { ScoreSheetRibbon } from "./ScoreSheetRibbon";
import { ScoreSheetTitleBar } from "./ScoreSheetTitleBar";
import type { ScoreSheetToolbarProps } from "./scoreSheetToolbar.types";

/** What sits above the grid: the file's title bar and the ribbon. */
export function ScoreSheetToolbar(props: ScoreSheetToolbarProps) {
  return (
    <>
      <ScoreSheetTitleBar {...props} />
      <ScoreSheetRibbon {...props} />
    </>
  );
}
