import type { ReactNode } from "react";

/** Placeholder shared component. Real components arrive with Kit 1 (D-014). */
export function Placeholder({ children }: { children: ReactNode }) {
  return <main style={{ fontFamily: "system-ui, sans-serif", padding: "2rem" }}>{children}</main>;
}
