"use client";

import { Icon } from "../icons";
import { useTour } from "./tour-provider";

/** The menu entry that restarts the tour. Always in English, like the rest of the sidebar; only the tour's own text follows its language. */
export function TakeTourButton() {
  const { open } = useTour();
  return (
    <button type="button" className="take-tour" title="Take the tour" onClick={open}>
      {Icon.help}
      <span className="lbl">Take the tour</span>
    </button>
  );
}
