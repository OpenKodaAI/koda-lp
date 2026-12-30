"use client";

import { Fragment, type ReactNode } from "react";
import { useDay } from "./store";

/** Its content starts over with every new day. */
export function Fresh({ children }: { children: ReactNode }) {
  return <Fragment key={useDay()}>{children}</Fragment>;
}
