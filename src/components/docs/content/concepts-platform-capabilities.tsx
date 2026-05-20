import Link from "next/link";
import { Callout } from "./callout";

export function ConceptsPlatformCapabilities() {
  return (
    <>
      <p>
        Koda is no longer just an agent editor plus a queue. The current
        platform includes squad coordination, RunGraph evidence, governed
        memory, skill packages, proposal review, deterministic evals, channel
        identity, and operator quality surfaces. This page is the public map
        of those capabilities and their limits.
      </p>

      <h2 id="agents-and-squads">Agents and squads</h2>
      <p>
        Agents still run as individually configured workers, but Koda also has
        persistent Squad Rooms for multi-agent collaboration. Rooms keep the
        transcript visible, record route explanations, track reply
        obligations, and gate final synthesis on open work.
      </p>
      <ul>
        <li>
          Explicit mentions, replies, coordinator routing, capability scores,
          and deterministic fallback decide who should answer.
        </li>
        <li>
          Handoffs are transcript-visible <code>handoff_event.v1</code> system
          events, not invisible prompt tricks.
        </li>
        <li>
          The synthesis gate waits for tasks, child runs, reply obligations,
          and handoffs to finish or declare terminal timeout/failure.
        </li>
      </ul>

      <h2 id="run-graph">RunGraph and replay</h2>
      <p>
        RunGraph turns runtime evidence into a graph that operators can inspect
        and replay. It links queue events, model calls, tool calls, policy
        gates, approvals, artifacts, child runs, evals, release gates, handoffs,
        and synthesis nodes without storing raw secrets or unsafe prompt text.
      </p>
      <p>
        Historical traces can be partial when older rows did not record every
        node. Koda should show missing-data warnings instead of claiming a
        perfect replay.
      </p>

      <h2 id="memory-governance">Memory governance</h2>
      <p>
        Memory now has safety and scope before persistence. The scanner blocks
        prompt injection, exfiltration instructions, secret path attempts,
        credential leakage, and invisible/control unicode before memory,
        proposal, or knowledge-candidate text is stored.
      </p>
      <ul>
        <li>
          Namespaces cover <code>user</code>, <code>agent</code>,{" "}
          <code>squad</code>, <code>workspace</code>, <code>project</code>, and{" "}
          <code>org</code>.
        </li>
        <li>
          Recall records selected, dropped, stale, conflict, namespace,
          sensitivity, source, and trust metadata.
        </li>
        <li>
          Context-governance and RunGraph payloads receive metadata-only memory
          blocks, not raw memory text.
        </li>
      </ul>

      <h2 id="skills-and-packages">Skills and packages</h2>
      <p>
        Runtime skills are still markdown methodologies, but Koda also supports
        local-first skill packages with scanner decisions, package locks,
        strict per-agent allowlists, registry summaries, eval evidence, trust
        status, and rollback records.
      </p>
      <p>
        A skill package cannot bypass the tool dispatcher. Package tool
        allowlists and direct-call denial keep plugin behavior inside the same
        policy path as native tools.
      </p>

      <h2 id="improvement-proposals">Improvement proposals</h2>
      <p>
        <code>improvement_proposal.v1</code> is Koda's governed
        self-improvement queue. Eval failures, user corrections, timeouts,
        dead letters, tool failures, runs, and manual operator input can create
        proposals with evidence refs, redacted diff previews, risk class,
        validation plans, rollback plans, audit, metrics, and RunGraph lifecycle
        nodes.
      </p>
      <p>
        Proposals do not mutate persistent prompts, skills, memory, routing, or
        policy automatically. The lifecycle is review, approve, validate, apply,
        and rollback through the effect ledger.
      </p>

      <h2 id="evals-and-quality">Evals and quality cockpit</h2>
      <p>
        Koda ships deterministic eval contracts for agent behavior, squad
        behavior, RunGraph completeness, skill packages, trajectory export, and
        release quality. The quality cockpit aggregates evidence from eval
        runs, metrics, RunGraph refs, executions, and proposals.
      </p>
      <ul>
        <li>
          <code>release_quality.v1</code> remains the release gate.
        </li>
        <li>
          <code>quality_cockpit.v1</code> is an operator dashboard surface, not
          a replacement for the release-quality contract.
        </li>
        <li>
          Failure-to-proposal reuses <code>improvement_proposal.v1</code> and
          stays non-mutating until approved and validated.
        </li>
      </ul>

      <h2 id="channels">Channels</h2>
      <p>
        Telegram is the production pilot channel. Unknown senders are denied or
        queued before task enqueue, pairing codes can approve identities, and
        blocked or revoked identities override legacy allowlists. Slack and
        Discord share the central channel manager contract and have SDK-free
        contract tests; live credentialed E2E is still required before calling
        them production-ready.
      </p>

      <h2 id="maturity">Maturity boundary</h2>
      <Callout variant="warn" title="Evidence-backed, not blanket Robust">
        Koda has a broad implemented baseline, but the platform does not claim
        global Robust status. Capability-specific Robust claims still require
        restart/idempotency, long fault/load runs, fail-closed regressions,
        observability, eval/smoke evidence, provider-live parity, streaming
        leak checks, and authenticated browser or live channel E2E where that
        capability depends on them.
      </Callout>

      <h2 id="next">Next steps</h2>
      <ul>
        <li>
          <Link href="/docs/concepts/runtime">Runtime</Link> - how tasks,
          RunGraph, tools, and artifacts move through execution.
        </li>
        <li>
          <Link href="/docs/concepts/memory">Memory &amp; knowledge</Link> -
          recall, retrieval, namespaces, and governance.
        </li>
        <li>
          <Link href="/docs/api-reference/control-plane">Control-plane API</Link>{" "}
          - the complete maintained HTTP contract.
        </li>
      </ul>
    </>
  );
}
