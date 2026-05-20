import Link from "next/link";
import { Callout } from "./callout";

export function ReferenceControlPlaneAPI() {
  return (
    <>
      <p>
        The control-plane API is served at <code>/api/control-plane/*</code> on
        port <code>8090</code>. It owns operator configuration and management:
        setup, auth, providers, agents, workspaces, squads, skills, memory and
        knowledge surfaces, evals, quality cockpit, channel gateway, MCP,
        connections, and system settings.
      </p>

      <Callout variant="info" title="OpenAPI is the contract">
        <code>/openapi/control-plane.json</code> mirrors every operator-facing
        route registered in the control plane. Some dashboard bundle routes use
        broad schemas because their exact fields are shared with the dashboard
        runtime contracts rather than promised as SDK models.
      </Callout>

      <h2 id="auth">Authentication &amp; sessions</h2>
      <ul>
        <li><code>POST /auth/register-owner</code> — first-owner registration.</li>
        <li><code>POST /auth/login</code>, <code>POST /auth/logout</code>, <code>GET /auth/status</code> — session lifecycle.</li>
        <li><code>PATCH /auth/profile</code>, profile photo upload/read/delete, password recovery/change, and recovery-code regeneration.</li>
        <li><code>GET /auth/sessions</code>, <code>DELETE /auth/sessions/:session_id</code> — list and revoke sessions.</li>
        <li><code>GET /auth/tokens</code>, <code>POST /auth/tokens</code>, <code>DELETE /auth/tokens/:token_id</code> — API token lifecycle.</li>
        <li><code>POST /auth/bootstrap/exchange</code>, <code>POST /auth/bootstrap/codes</code> — short-lived setup code flows.</li>
      </ul>

      <h2 id="agents">Agents</h2>
      <ul>
        <li>Agent CRUD: <code>GET</code>, <code>POST</code>, <code>PATCH</code>, and <code>DELETE /agents/:agent_id</code>.</li>
        <li>Lifecycle: <code>clone</code>, <code>publish</code>, <code>activate</code>, <code>pause</code>, <code>validate</code>, and <code>publish-checks</code>.</li>
        <li>Configuration: <code>agent-spec</code>, <code>compiled-prompt</code>, <code>runtime-access</code>, tool/model/autonomy/execution policy, and policy evaluation.</li>
        <li>Assets: sections, documents, knowledge assets, templates, skills, secrets, Telegram bot info, retrieval traces, answer traces, runbooks, and knowledge graph.</li>
        <li>Self-improvement: <code>improvement-proposals</code> list/create/detail plus approve, reject, validate, apply, and rollback.</li>
      </ul>

      <h2 id="providers">Providers</h2>
      <ul>
        <li>Connection state, API-key setup, local endpoint setup, subscription login start/status/code, verify, and disconnect.</li>
        <li>Model and voice catalogs for Ollama, ElevenLabs, Kokoro, Supertonic, Whisper, and embedding providers.</li>
        <li>Download, select, delete, active-download, job detail, and cancellation routes for local models and voices.</li>
      </ul>

      <h2 id="connections">Connections &amp; integrations</h2>
      <ul>
        <li><code>GET /connections/catalog</code> and system defaults under <code>/connections/defaults</code>.</li>
        <li>Per-agent connections under <code>/agents/:agent_id/connections/:connection_key</code> with verify, tool discovery, import-default, and policies.</li>
        <li>Integration health and system-enable routes under <code>/integrations/:integration_id</code>.</li>
        <li>MCP catalog, custom MCP servers, Claude Desktop import, OAuth start/status/refresh/revoke, resources, prompts, and capability policies.</li>
      </ul>

      <h2 id="system">System &amp; onboarding</h2>
      <ul>
        <li><code>GET /onboarding/status</code>, <code>/onboarding/readiness</code>, <code>POST /onboarding/bootstrap</code>, and <code>POST /onboarding/first-task</code>.</li>
        <li><code>GET</code>/<code>PUT /system-settings</code> and <code>/system-settings/general</code>.</li>
        <li>Global defaults, global secrets, and persistence diagnostics.</li>
        <li>Workspace directory roots, list, scan, import, rescan, imported config, workspace specs, squad specs, and workspace/squad CRUD.</li>
      </ul>

      <h2 id="skills">Skills, evals, quality, and channels</h2>
      <ul>
        <li>Skill packages: list, registry, scan, install, eval run, delete, and rollback.</li>
        <li>Evals: legacy evaluation cases, <code>eval_case.v1</code>, eval runs, from-run case creation, trajectory export, and latest release quality.</li>
        <li>Quality cockpit: overview, per-agent quality, and failure-to-proposal.</li>
        <li>Channel gateway: state, pairing codes, unknown senders, approve, block, and revoke.</li>
        <li>Dashboard bundles: squad rooms, threads, participants, events, messages, photos, artifacts, task claim/complete/escalate, sessions, approvals, DLQ, costs, schedules, audit, memory map, and memory curation.</li>
      </ul>

      <h2 id="conventions">Conventions</h2>
      <ul>
        <li>
          <strong>Auth.</strong> Routes require the operator session cookie,
          bearer API token, or break-glass token unless OpenAPI marks the
          operation with <code>security: []</code>.
        </li>
        <li>
          <strong>Payloads.</strong> Stable public contracts have detailed
          schemas. Dashboard bundle routes use broad objects when the backend
          shape is intentionally owned by the server/dashboard contract.
        </li>
        <li>
          <strong>Errors.</strong> Formalized boundaries use the operational
          error envelope: <code>code</code>, <code>category</code>,{" "}
          <code>message</code>, <code>retryable</code>, and{" "}
          <code>user_action</code>.
        </li>
        <li>
          <strong>Runtime separation.</strong> Runtime task-room routes live
          under <code>/api/runtime/*</code> and are documented separately.
        </li>
      </ul>

      <h2 id="openapi">OpenAPI spec</h2>
      <p>
        Import <code>/openapi/control-plane.json</code> into Postman, Bruno, or
        an OpenAPI-aware client generator for exploration. For generated SDKs,
        treat broad <code>GenericJsonObject</code> responses as route
        availability and auth contracts, not as complete typed models.
      </p>

      <h2 id="next">Next steps</h2>
      <ul>
        <li>
          <Link href="/docs/api-reference/runtime">Runtime API</Link> — task
          inspection, RunGraph, workspace, terminal, browser, schedules, and
          control routes.
        </li>
        <li>
          <Link href="/docs/concepts/platform-capabilities">
            Platform capabilities
          </Link>{" "}
          — what the current Koda platform actually ships.
        </li>
      </ul>
    </>
  );
}
