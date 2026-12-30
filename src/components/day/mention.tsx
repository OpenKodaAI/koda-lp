import { Mascot } from "@/koda/mascots/Mascot";
import { agent, type TeamAgent } from "@/koda/team";

/** An agent mentioned in running text, drawn as in the app: a tiny mascot, then the name. */
export function Mention({ id, who = agent(id ?? "nova") }: { id?: string; who?: TeamAgent }) {
  const { name, spec } = who;
  return (
    <span className="whitespace-nowrap font-medium text-info">
      <Mascot spec={spec} size={20} animated={false} className="mr-0.5 inline-block align-[-0.28em]" />
      {name}
    </span>
  );
}
