import Link from "next/link";
import { Callout } from "./callout";
import { Step, StepList } from "./step-list";

export function IntegrationsTelegram() {
  return (
    <>
      <p>
        Telegram is Koda's production pilot channel. It pairs cleanly with the
        runtime and the channel gateway: approved identities DM or mention an
        agent bot, the gateway evaluates the sender before enqueue, the handler
        normalises the message into a runtime request, the task executes, and
        the reply returns in the same chat.
      </p>

      <h2 id="what-you-get">What you get</h2>
      <ul>
        <li>
          A one-to-one or group-mentioned chat interface per agent. Users DM
          the bot or mention it in an approved group; the bot replies.
        </li>
        <li>
          <strong>Channel gateway identity</strong> enforced before runtime
          work starts. Unknown senders are queued for review; blocked or
          revoked identities fail closed.
        </li>
        <li>
          <strong>Full runtime trace</strong> for every Telegram message. The
          dashboard shows the same transcript an operator sees, plus the tool
          calls and memory writes underneath.
        </li>
        <li>
          The <code>/skill</code> command works natively in Telegram — same
          names, same auto-selection rules, same token budgets.
        </li>
      </ul>

      <h2 id="setup">Setting up a Telegram agent</h2>

      <StepList>
        <Step title="Create a bot with BotFather">
          Open Telegram, find <code>@BotFather</code>, and run{" "}
          <code>/newbot</code>. Pick a display name, pick a username ending in{" "}
          <code>bot</code>, and copy the token BotFather hands back. Koda
          never sees your BotFather account — only the token.
        </Step>
        <Step title="Open the Telegram wizard in the dashboard">
          On the home dashboard the setup checklist offers a{" "}
          <strong>Connect Telegram</strong> step. The drawer that opens asks
          for the bot token and the agent you want to bind it to.
        </Step>
        <Step title="Paste the bot token">
          Koda verifies the token against Telegram's getMe endpoint before
          saving it. A bad token fails here, not at message-delivery time.
        </Step>
        <Step title="Pick the agent">
          One agent per bot. Multiple agents can coexist — each bot binds to
          exactly one — but the first setup is one bot, one agent.
        </Step>
        <Step title="Decide who can reach it">
          Create a pairing code or approve identities from the channel gateway.
          Legacy allowed Telegram IDs remain compatible, but an empty allowlist
          is fail-closed and blocked/revoked gateway identities override legacy
          allow.
        </Step>
      </StepList>

      <h2 id="access-policy">Access policy</h2>
      <p>
        Telegram access is controlled by <code>channel_gateway.v1</code> before
        the runtime queue. The runtime never sees messages from identities that
        are unknown, blocked, revoked, or outside the legacy allowlist.
      </p>
      <ul>
        <li>
          <strong>Identity scope</strong> — Koda keys channel identity by agent,
          channel type, channel id, and user id, not by display name.
        </li>
        <li>
          <strong>Pairing codes</strong> — a short-lived code can approve a
          sender, but the code message itself is discarded and not enqueued as a
          task.
        </li>
        <li>
          <strong>Unknown sender queue</strong> — denied senders create pending
          review records with redacted previews so operators can approve or
          block deliberately.
        </li>
      </ul>

      <Callout variant="warn" title="Rejected attempts are denied before enqueue">
        Rejected messages write channel gateway audit/metric events and do not
        create runtime tasks. If the feed fills up with one sender, block that
        identity in Koda and consider revoking access at the Telegram bot level.
      </Callout>

      <h2 id="message-flow">Message flow</h2>
      <ol>
        <li>User sends a DM to the bot or mentions it in a group.</li>
        <li>
          The channel gateway resolves identity, applies pairing/allow/block
          rules, and denies unknown or revoked senders before enqueue.
        </li>
        <li>
          The Telegram handler normalises the allowed message into the
          canonical runtime request shape.
        </li>
        <li>
          The queue manager picks up the request, assembles context (memory
          recall, knowledge retrieval), and dispatches to the bound agent.
        </li>
        <li>
          Provider execution and the tool loop run exactly like any other
          runtime task. Streaming responses are edited into a single Telegram
          message in place.
        </li>
        <li>
          The final reply is sent. The transcript — with every tool call,
          memory hit, and retrieval result — is visible in the dashboard's
          runtime view.
        </li>
      </ol>

      <h2 id="commands">Commands in chat</h2>
      <ul>
        <li>
          <code>/skill</code> — list available skills.
        </li>
        <li>
          <code>/skill &lt;name&gt; [question]</code> — invoke a specific
          skill explicitly.
        </li>
        <li>
          Any other message — routed through the normal queue and picks up
          skills automatically if triggers match.
        </li>
      </ul>

      <h2 id="where-creds-live">Where credentials live</h2>
      <p>
        The bot token is stored as a secret in Postgres, encrypted at rest
        using the same master key as the rest of the control plane. It's
        never echoed back through the API — once saved, the dashboard shows
        only a fingerprint. Rotate by re-running the Telegram wizard with a
        new token; the old one is overwritten atomically.
      </p>

      <h2 id="troubleshooting">Common issues</h2>
      <ul>
        <li>
          <strong>Bot replies nothing.</strong> Check the channel gateway first —
          a rejected or unknown identity produces no runtime task by design.
        </li>
        <li>
          <strong>Bot token keeps failing verification.</strong> BotFather
          tokens can be regenerated; an old token stops working immediately.
        </li>
        <li>
          <strong>Message doesn't match a skill.</strong> Expected. The
          selector falls through to the agent's default prompt contract —
          look at the runtime trace to see which skill, if any, was scored.
        </li>
      </ul>

      <h2 id="next">Next steps</h2>
      <ul>
        <li>
          <Link href="/docs/concepts/runtime">Runtime</Link> — the execution
          lifecycle that runs under every Telegram message.
        </li>
        <li>
          <Link href="/docs/operations/security">Security</Link> — the
          identity gateway, audit events, and rate-limit posture.
        </li>
      </ul>
    </>
  );
}
