import React, { useEffect, useState } from "react";
import { ArrowRight, Check, Copy, KeyRound, Play, Terminal } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiGetUsage } from "../api";
import { GatewayStatus, Model, UsageRecord } from "../types";

interface HomePageProps {
  models?: Model[];
  status?: GatewayStatus | null;
}

const FREE_TOKEN_LIMIT = 2000;

export const HomePage: React.FC<HomePageProps> = ({ models = [], status = null }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [records, setRecords] = useState<UsageRecord[]>([]);
  const [totalTokens, setTotalTokens] = useState(0);
  const [usageLoading, setUsageLoading] = useState(false);

  const availableModels = models.filter((m) => m.id !== "*");
  const activeModel = availableModels[0]?.id || "google/gemini-3.5-flash-lite";

  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "http://127.0.0.1:3000";
  const baseUrl = `${origin}/v1`;

  useEffect(() => {
    if (!user) {
      setRecords([]);
      setTotalTokens(0);
      return;
    }
    setUsageLoading(true);
    apiGetUsage()
      .then((data) => {
        setRecords(data.records || []);
        setTotalTokens(data.totalTokens || 0);
      })
      .catch(() => {
        setRecords([]);
        setTotalTokens(0);
      })
      .finally(() => setUsageLoading(false));
  }, [user]);

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const curlSnippet = `curl ${baseUrl}/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer sk-anyllm-local" \\
  -d '{
    "model": "${activeModel}",
    "messages": [{"role": "user", "content": "Hello"}]
  }'`;

  const tokensUsed = user?.tokensUsed ?? totalTokens;
  const requestsCount = user?.requestsCount ?? records.length;
  const quotaPct = Math.min(100, Math.round((tokensUsed / FREE_TOKEN_LIMIT) * 100));
  const quotaColor =
    quotaPct >= 100
      ? "var(--status-err)"
      : quotaPct >= 80
        ? "var(--status-warn)"
        : "var(--accent)";

  return (
    <div className="space-y-6">
      {/* Project Header */}
      <div
        className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5"
        style={{ borderBottom: "1px solid var(--border-hairline)" }}
      >
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>
              AnyLLM
            </h1>
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: status ? "var(--status-ok-bg)" : "var(--status-warn-bg)",
                color: status ? "var(--status-ok)" : "var(--status-warn)",
                border: status ? "1px solid var(--status-ok-border)" : "1px solid var(--status-warn-border)",
                borderRadius: "var(--radius-sm)",
              }}
            >
              <span
                className="h-1.5 w-1.5"
                style={{
                  borderRadius: "9999px",
                  backgroundColor: status ? "var(--status-ok)" : "var(--status-warn)",
                }}
              />
              {status ? "Operational" : "Connecting"}
            </span>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Self-hosted AI gateway exposing <code className="code-inline">/v1/chat/completions</code> for{" "}
            <code className="code-inline">{activeModel}</code> with server-side API key management,
            per-user token quotas, and SSE streaming.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
          <Link to="/docs" className="btn-secondary px-3.5 py-2 text-sm">
            Docs
          </Link>
          <button
            type="button"
            onClick={() => navigate("/playground")}
            className="btn-primary px-4 py-2 text-sm"
          >
            <Play className="h-4 w-4" strokeWidth={1.5} />
            <span>Open playground</span>
          </button>
        </div>
      </div>

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Endpoint, cURL, Mini Request Log */}
        <div className="lg:col-span-7 space-y-6">
          <section className="surface overflow-hidden">
            <div
              className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{ borderBottom: "1px solid var(--border-hairline)" }}
            >
              <div>
                <h2 className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
                  API endpoint
                </h2>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
                  OpenAI-compatible REST &amp; SSE base URL
                </p>
              </div>
              <div
                className="flex items-center justify-between gap-2 px-3 py-1.5"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  border: "1px solid var(--border-hairline)",
                  borderRadius: "var(--radius-md)",
                }}
              >
                <code className="font-mono text-[13px] truncate" style={{ color: "var(--text-primary)" }}>
                  {baseUrl}
                </code>
                <button
                  type="button"
                  onClick={() => copyText(baseUrl, "base-url")}
                  className="btn-ghost p-1 text-xs shrink-0"
                  aria-label="Copy base URL"
                  title="Copy base URL"
                >
                  {copiedId === "base-url" ? (
                    <Check className="h-4 w-4" style={{ color: "var(--status-ok)" } as any} strokeWidth={1.5} />
                  ) : (
                    <Copy className="h-4 w-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </div>

            <div
              className="px-4 py-2.5 flex items-center justify-between"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderBottom: "1px solid var(--border-hairline)",
              }}
            >
              <span className="inline-flex items-center gap-2 text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                <Terminal className="h-4 w-4" strokeWidth={1.5} />
                <span>cURL quickstart</span>
              </span>
              <button
                type="button"
                onClick={() => copyText(curlSnippet, "curl")}
                className="btn-secondary px-3 py-1 text-xs"
              >
                {copiedId === "curl" ? (
                  <>
                    <Check className="h-3.5 w-3.5" style={{ color: "var(--status-ok)" } as any} strokeWidth={1.5} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Copy cURL</span>
                  </>
                )}
              </button>
            </div>

            <pre
              className="p-4 text-[13px] font-mono overflow-x-auto leading-relaxed"
              style={{ backgroundColor: "var(--bg-surface)", color: "var(--text-primary)" }}
            >
              {curlSnippet}
            </pre>
          </section>

          {/* Mini Request Log */}
          <section className="surface overflow-hidden">
            <div
              className="px-4 py-3.5 flex items-center justify-between"
              style={{ borderBottom: "1px solid var(--border-hairline)" }}
            >
              <h2 className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
                Recent requests
              </h2>
              <span className="font-mono text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                {user ? `${records.length} recorded` : "Session required"}
              </span>
            </div>

            {usageLoading ? (
              <div className="p-4 space-y-2.5" aria-busy="true" aria-label="Loading recent requests">
                {[1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="h-9 animate-pulse"
                    style={{ backgroundColor: "var(--bg-subtle)", borderRadius: "var(--radius-sm)" }}
                  />
                ))}
              </div>
            ) : records.length > 0 ? (
              <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Recent requests table">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr
                      style={{
                        backgroundColor: "var(--bg-subtle)",
                        borderBottom: "1px solid var(--border-hairline)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      <th scope="col" className="px-4 py-2.5 font-medium text-xs">Time</th>
                      <th scope="col" className="px-4 py-2.5 font-medium text-xs">Model</th>
                      <th scope="col" className="px-4 py-2.5 font-medium text-xs text-right">Tokens</th>
                      <th scope="col" className="px-4 py-2.5 font-medium text-xs text-right">Latency</th>
                      <th scope="col" className="px-4 py-2.5 font-medium text-xs text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.slice(0, 6).map((r) => (
                      <tr
                        key={r.id}
                        style={{ borderBottom: "1px solid var(--border-hairline)" }}
                        className="hover:bg-[var(--bg-hover)] transition-colors"
                      >
                        <td className="px-4 py-3 font-mono text-[13px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                          {new Date(r.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px]" style={{ color: "var(--text-primary)" }}>
                          {r.model}
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] tabular-nums text-right" style={{ color: "var(--text-secondary)" }}>
                          {r.totalTokens}
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] tabular-nums text-right" style={{ color: "var(--text-secondary)" }}>
                          {r.latencyMs}ms
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className="inline-block font-mono text-xs px-2 py-0.5"
                            style={{
                              backgroundColor: "var(--status-ok-bg)",
                              color: "var(--status-ok)",
                              border: "1px solid var(--status-ok-border)",
                              borderRadius: "var(--radius-sm)",
                            }}
                          >
                            200 OK
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                    {user ? "No requests recorded yet" : "Sign in to view your request log"}
                  </div>
                  <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                    {user
                      ? "Send a prompt in the Playground or call /v1/chat/completions to populate this log."
                      : "Requests, token counts, and latency metrics are isolated per account."}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!user && (
                    <Link to="/login" className="btn-secondary px-3.5 py-2 text-sm">
                      Sign in
                    </Link>
                  )}
                  <Link to="/playground" className="btn-primary px-3.5 py-2 text-sm">
                    Send test request
                  </Link>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right 5 Cols: Quota & Configured Models */}
        <div className="lg:col-span-5 space-y-6">
          <section className="surface p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
                Token quota
              </h2>
              <span className="font-mono text-sm tabular-nums" style={{ color: "var(--text-secondary)" }}>
                {user
                  ? `${tokensUsed.toLocaleString()} / ${FREE_TOKEN_LIMIT.toLocaleString()}`
                  : `${FREE_TOKEN_LIMIT.toLocaleString()} free limit`}
              </span>
            </div>

            <div
              className="h-2.5 w-full overflow-hidden"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-hairline)",
              }}
              role="progressbar"
              aria-valuenow={user ? tokensUsed : 0}
              aria-valuemin={0}
              aria-valuemax={FREE_TOKEN_LIMIT}
            >
              <div
                className="h-full"
                style={{
                  width: `${user ? quotaPct : 0}%`,
                  backgroundColor: quotaColor,
                  transition: "width 150ms ease",
                }}
              />
            </div>

            <div
              className="pt-3 flex items-center justify-between text-sm"
              style={{ borderTop: "1px solid var(--border-hairline)" }}
            >
              {user ? (
                <>
                  <span style={{ color: "var(--text-secondary)" }}>
                    {requestsCount} completed requests
                  </span>
                  <Link
                    to="/dashboard/api-keys"
                    className="inline-flex items-center gap-1.5 font-medium"
                    style={{ color: "var(--accent-text)" }}
                  >
                    <KeyRound className="h-4 w-4" strokeWidth={1.5} />
                    <span>API keys</span>
                  </Link>
                </>
              ) : (
                <>
                  <span style={{ color: "var(--text-secondary)" }}>
                    BYOK bypasses quota limits
                  </span>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 font-medium"
                    style={{ color: "var(--accent-text)" }}
                  >
                    <span>Create account</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </Link>
                </>
              )}
            </div>
          </section>

          <section className="surface overflow-hidden">
            <div
              className="px-4 py-3.5 flex items-center justify-between"
              style={{ borderBottom: "1px solid var(--border-hairline)" }}
            >
              <h2 className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
                Configured models
              </h2>
              <Link
                to="/models"
                className="text-sm font-medium inline-flex items-center gap-1"
                style={{ color: "var(--accent-text)" }}
              >
                <span>All models</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </Link>
            </div>

            {availableModels.length > 0 ? (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr
                    style={{
                      backgroundColor: "var(--bg-subtle)",
                      borderBottom: "1px solid var(--border-hairline)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    <th scope="col" className="px-4 py-2.5 font-medium text-xs">Model ID</th>
                    <th scope="col" className="px-4 py-2.5 font-medium text-xs">Provider</th>
                    <th scope="col" className="px-4 py-2.5 font-medium text-xs text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {availableModels.map((model) => (
                    <tr
                      key={model.id}
                      style={{ borderBottom: "1px solid var(--border-hairline)" }}
                      className="hover:bg-[var(--bg-hover)] transition-colors"
                    >
                      <td className="px-4 py-3 font-mono text-[13px]" style={{ color: "var(--text-primary)" }}>
                        <div className="flex items-center gap-1.5">
                          <span className="truncate max-w-[190px]">{model.id}</span>
                          <button
                            type="button"
                            onClick={() => copyText(model.id, model.id)}
                            className="btn-ghost p-1"
                            aria-label={`Copy ${model.id}`}
                          >
                            {copiedId === model.id ? (
                              <Check className="h-3.5 w-3.5" style={{ color: "var(--status-ok)" } as any} strokeWidth={1.5} />
                            ) : (
                              <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 capitalize" style={{ color: "var(--text-secondary)" }}>
                        {model.providers?.[0]?.provider || "custom"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/playground?model=${encodeURIComponent(model.id)}`}
                          className="font-medium"
                          style={{ color: "var(--accent-text)" }}
                        >
                          Test
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-4 text-sm" style={{ color: "var(--text-secondary)" }}>
                Loading configured models from <code className="code-inline">/v1/models</code>...
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
