import Link from "next/link";
import { Callout } from "./callout";
import { CodeBlock } from "./code-block";

export function ReferenceRuntimeAPI() {
  return (
    <>
      <p>
        Koda exposes runtime operations through <code>/api/runtime/*</code> and
        runtime WebSockets. These routes power the dashboard's task rooms:
        queues, environments, schedules, task detail, RunGraph, replay,
        artifacts, workspace views, terminals, browser state, and control
        actions. They do not currently ship as a separate OpenAPI document.
      </p>

      <h2 id="auth">Authentication</h2>
      <ul>
        <li>
          <strong>Operator session.</strong> The dashboard uses the{" "}
          <code>koda_operator_session</code> cookie. Same-origin runtime calls
          inherit it automatically.
        </li>
        <li>
          <strong>Runtime token.</strong>{" "}
          <code>RUNTIME_LOCAL_UI_TOKEN</code> guards dashboard-to-runtime
          traffic when the runtime is contacted directly.
        </li>
        <li>
          <strong>Control-plane token.</strong>{" "}
          <code>CONTROL_PLANE_API_TOKEN</code> is for trusted CLI or automation
          access through the control-plane boundary.
        </li>
      </ul>

      <h2 id="health">Health</h2>
      <p>
        The runtime readiness route is <code>GET /api/runtime/readiness</code>.
        It is the canonical readiness probe used by the dashboard and control
        plane.
      </p>

      <CodeBlock
        language="bash"
        code={`curl https://koda.example.com/api/runtime/readiness | jq`}
      />

      <h2 id="agents">Queues and environments</h2>
      <ul>
        <li>
          <code>GET /api/runtime/queues</code> — queue depth and runtime queue
          status.
        </li>
        <li>
          <code>GET /api/runtime/environments</code> — runtime environments.
        </li>
        <li>
          <code>GET /api/runtime/environments/:env_id</code> — environment
          detail.
        </li>
        <li>
          <code>GET /api/runtime/schedules</code>,{" "}
          <code>POST /api/runtime/schedules</code>,{" "}
          <code>GET /api/runtime/schedules/:job_id</code>,{" "}
          <code>PATCH /api/runtime/schedules/:job_id</code>, and{" "}
          <code>POST /api/runtime/schedules/:job_id/actions/:action</code> —
          schedule inspection and control.
        </li>
      </ul>

      <h2 id="tasks">Tasks</h2>
      <ul>
        <li>
          <code>GET /api/runtime/tasks/:task_id</code> — task detail bundle.
        </li>
        <li>
          <code>GET /api/runtime/tasks/:task_id/run-graph</code> — RunGraph
          evidence for the task.
        </li>
        <li>
          <code>GET /api/runtime/tasks/:task_id/replay</code> — replay bundle
          when enough trace data exists.
        </li>
        <li>
          <code>GET /api/runtime/tasks/:task_id/sandbox-doctor</code> — task
          sandbox diagnostics.
        </li>
        <li>
          <code>GET /api/runtime/tasks/:task_id/events</code>,{" "}
          <code>/artifacts</code>, <code>/checkpoints</code>,{" "}
          <code>/terminals</code>, <code>/browser</code>,{" "}
          <code>/browser/screenshot</code>, <code>/services</code>,{" "}
          <code>/resources</code>, <code>/loop</code>, and{" "}
          <code>/sessions</code> expose the runtime panes shown in the
          dashboard.
        </li>
        <li>
          <code>GET /api/runtime/artifacts/:artifact_id/download</code> streams
          object-backed artifacts.
        </li>
      </ul>

      <h3 id="task-list">Workspace resources</h3>
      <p>
        Task workspaces are exposed through separate routes so the dashboard can
        load tree, file, search, status, and diff panes independently.
      </p>
      <ul>
        <li>
          <code>GET /api/runtime/tasks/:task_id/workspace/tree</code>
        </li>
        <li>
          <code>GET /api/runtime/tasks/:task_id/workspace/file</code>
        </li>
        <li>
          <code>GET /api/runtime/tasks/:task_id/workspace/search</code>
        </li>
        <li>
          <code>GET /api/runtime/tasks/:task_id/workspace/status</code>
        </li>
        <li>
          <code>GET /api/runtime/tasks/:task_id/workspace/diff</code>
        </li>
      </ul>

      <h3 id="task-response">Response shape</h3>
      <p>
        Runtime responses are dashboard bundles, not SDK models. Exact field
        shapes live in the runtime implementation and dashboard contracts.
        Expect task identifiers, status, timestamps, related-resource URLs, and
        endpoint-specific evidence payloads.
      </p>

      <CodeBlock
        language="json"
        code={`{
  "id": 42,
  "status": "running",
  "created_at": "2026-05-20T11:05:21Z",
  "updated_at": "2026-05-20T11:05:22Z",
  "resources_url": "/api/runtime/tasks/42/resources",
  "run_graph_url": "/api/runtime/tasks/42/run-graph"
}`}
      />

      <h3 id="task-resources">Control actions</h3>
      <ul>
        <li>
          Task actions: <code>cancel</code>, <code>interrupt</code>,{" "}
          <code>retry</code>, <code>recover</code>, <code>pause</code>,{" "}
          <code>resume</code>, <code>save</code>, <code>attach/terminal</code>,{" "}
          <code>attach/browser</code>, <code>pin</code>, <code>unpin</code>,{" "}
          <code>cleanup</code>, and <code>cleanup/force</code>.
        </li>
        <li>
          Session actions: <code>POST /api/runtime/sessions/messages</code>,{" "}
          <code>/sessions/:session_id/cancel</code>, <code>/pause</code>, and{" "}
          <code>/resume</code>.
        </li>
        <li>
          Workspace writes: <code>workspace/write</code>,{" "}
          <code>workspace/create</code>, <code>workspace/delete</code>, and{" "}
          <code>workspace/rename</code>.
        </li>
        <li>
          Process control:{" "}
          <code>POST /api/runtime/processes/:process_id/terminate</code>.
        </li>
      </ul>

      <h2 id="status-codes">Status codes</h2>
      <ul>
        <li><code>200</code> — success.</li>
        <li><code>202</code> — accepted asynchronous work.</li>
        <li><code>400</code> — malformed request or invalid action.</li>
        <li><code>401</code> — missing or invalid session/token.</li>
        <li><code>403</code> — authenticated but not allowed or policy denied.</li>
        <li><code>404</code> — no such task, session, artifact, process, or resource.</li>
        <li><code>409</code> — lifecycle conflict.</li>
        <li><code>429</code> — rate limited. Retry with backoff.</li>
        <li><code>503</code> — runtime dependency is not ready.</li>
      </ul>

      <h2 id="rate-limits">Rate limits</h2>
      <p>
        Runtime routes go through the authenticated dashboard/control-plane
        boundary. Execution still enforces per-agent policy, queue limits,
        sandbox rules, channel identity decisions, and lifecycle controls inside
        the runtime service.
      </p>

      <Callout variant="tip" title="Know which contract you need">
        Use <code>/openapi/control-plane.json</code> for setup, provider,
        agent, connection, MCP, channel gateway, eval, proposal, and system
        routes. Use this page and the dashboard contracts for runtime task
        operations.
      </Callout>

      <h2 id="next">Next steps</h2>
      <ul>
        <li>
          <Link href="/docs/api-reference/control-plane">Control-plane API</Link>{" "}
          — configuration, proposals, evals, channels, MCP, and access.
        </li>
        <li>
          <Link href="/docs/concepts/runtime">Runtime concepts</Link> — the
          lifecycle and internal services that back these endpoints.
        </li>
      </ul>
    </>
  );
}
