import React, { useEffect, useState } from "react";
import { Activity } from "lucide-react";
import { fetchProviders } from "../api";
import { Provider } from "../types";

interface ProvidersPageProps {
  providers?: Provider[];
}

export const ProvidersPage: React.FC<ProvidersPageProps> = ({ providers: propProviders }) => {
  const [internalProviders, setInternalProviders] = useState<Provider[]>(propProviders || []);
  const providers = propProviders && propProviders.length > 0 ? propProviders : internalProviders;

  const [pingStatus, setPingStatus] = useState<Record<string, number | "error">>({});
  const [testingPing, setTestingPing] = useState(false);

  useEffect(() => {
    if (!propProviders || propProviders.length === 0) {
      fetchProviders().then(setInternalProviders).catch(console.error);
    }
  }, [propProviders]);

  const testGatewayLatency = async () => {
    setTestingPing(true);
    const results: Record<string, number | "error"> = {};
    for (const p of providers) {
      const start = Date.now();
      try {
        const res = await fetch(`/v1/providers/${p.id}`);
        results[p.id] = res.ok ? Date.now() - start : "error";
      } catch {
        results[p.id] = "error";
      }
    }
    setPingStatus(results);
    setTestingPing(false);
  };

  return (
    <div className="space-y-6">
      <div
        className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{ borderBottom: "1px solid var(--border-hairline)" }}
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>
            Providers
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            Upstream providers loaded from <code className="code-inline">config/config.yaml</code> and environment overrides.
          </p>
        </div>

        <button
          type="button"
          onClick={testGatewayLatency}
          disabled={testingPing}
          className="btn-secondary px-3 py-1.5 text-xs self-start sm:self-auto"
        >
          <Activity className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>{testingPing ? "Checking..." : "Check metadata endpoints"}</span>
        </button>
      </div>

      <div className="surface overflow-hidden">
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Configured providers">
          <table className="w-full min-w-[540px] text-left border-collapse text-sm">
            <thead>
              <tr
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  borderBottom: "1px solid var(--border-hairline)",
                  color: "var(--text-secondary)",
                }}
              >
                <th scope="col" className="px-4 py-2 font-medium">Provider ID</th>
                <th scope="col" className="px-4 py-2 font-medium">Adapter type</th>
                <th scope="col" className="px-4 py-2 font-medium">Base URL</th>
                <th scope="col" className="px-4 py-2 font-medium text-right">Status / Probe</th>
              </tr>
            </thead>
            <tbody>
              {providers.map((p) => {
                const latency = pingStatus[p.id];
                return (
                  <tr
                    key={p.id}
                    style={{ borderBottom: "1px solid var(--border-hairline)" }}
                    className="hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <td className="px-4 py-3 font-mono font-medium" style={{ color: "var(--text-primary)" }}>
                      {p.id}
                    </td>
                    <td className="px-4 py-3 font-mono" style={{ color: "var(--text-secondary)" }}>
                      {p.type}
                    </td>
                    <td className="px-4 py-3 font-mono truncate max-w-xs" style={{ color: "var(--text-muted)" }}>
                      {p.base_url || "Default SDK endpoint"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {latency === undefined ? (
                        <span
                          className="inline-block text-[11px] px-1.5 py-0.5"
                          style={{
                            backgroundColor: "var(--status-ok-bg)",
                            color: "var(--status-ok)",
                            border: "1px solid var(--status-ok-border)",
                            borderRadius: "var(--radius-sm)",
                          }}
                        >
                          Configured
                        </span>
                      ) : latency === "error" ? (
                        <span
                          className="inline-block text-[11px] px-1.5 py-0.5"
                          style={{
                            backgroundColor: "var(--status-err-bg)",
                            color: "var(--status-err)",
                            border: "1px solid var(--status-err-border)",
                            borderRadius: "var(--radius-sm)",
                          }}
                        >
                          Error
                        </span>
                      ) : (
                        <span
                          className="inline-block text-[11px] px-1.5 py-0.5"
                          style={{
                            backgroundColor: "var(--status-ok-bg)",
                            color: "var(--status-ok)",
                            border: "1px solid var(--status-ok-border)",
                            borderRadius: "var(--radius-sm)",
                          }}
                        >
                          {latency}ms
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {providers.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center" style={{ color: "var(--text-secondary)" }}>
                    No providers loaded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
