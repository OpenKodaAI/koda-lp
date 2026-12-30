import { Mascot } from "@/koda/mascots/Mascot";
import { kodaSpec } from "@/koda/team";

/** Koda's mark is Koda's own character, awake. */
export function KodaMark({ size = 24 }: { size?: number }) {
  return <Mascot spec={kodaSpec} size={size} extras={false} />;
}
