/** Koda's processes and who may talk to whom, as nested boxes that wrap on narrow windows. */
export function ProcessMap() {
  return (
    <figure className="map" aria-label="Koda's processes">
      <div className="map-box">
        <strong>Renderer</strong>
        <code>src/renderer</code>
        <p>The whole interface. Sandboxed. Holds no secrets and does no work.</p>
      </div>
      <p className="map-link">
        <span>MessagePort, typed oRPC</span>
      </p>
      <div className="map-box map-core">
        <strong>Core</strong>
        <code>src/core</code>
        <p>All data and all work, in its own process. Also runs without a window.</p>
        <ul>
          <li>SQLite database</li>
          <li>Key vault</li>
          <li>Engine and tools</li>
          <li>Guardrails</li>
        </ul>
      </div>
      <p className="map-link">
        <span>guarded connections</span>
      </p>
      <div className="map-box map-out">
        <strong>Outside</strong>
        <p>Model providers, local models, web pages, shell commands in a sandbox.</p>
      </div>
      <div className="map-box map-main">
        <strong>Main</strong>
        <code>src/main</code>
        <p>Opens windows, hands each one a port to the Core, restarts the Core if it falls. No business logic.</p>
      </div>
    </figure>
  );
}
