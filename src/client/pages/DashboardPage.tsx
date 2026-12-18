import React, { useEffect, useState } from "react";
import { KeyRound, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiGetUsage } from "../api";
import { UsageRecord } from "../types";

const FREE_TOKEN_LIMIT = 2000;

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState<UsageRecord[]>([]);
  const [totalTokens, setTotalTokens] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiGetUsage()
      .then((data) => {
        setRecords(data.records || []);
        setTotalTokens(data.totalTokens || 0);
      })
      .catch(() => {
        setRecords([]);
        setTotalTokens(0);
      })
      .finally(() => setLoading(false));
  }, []);

  const tokensUsed = user?.tokensUsed ?? totalTokens;
  const requestsCount = user?.requestsCount ?? records.length;
  const quotaPct = Math.min(100, Math.round((tokensUsed / FREE_TOKEN_LIMIT) * 100));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div
        className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{ borderBottom: "1px solid var(--border-hairline)" }}
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>
            Overview{user?.name ? ` · ${user.name}` : ""}
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            Manage gateway API keys and inspect per-account token usage.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link to="/dashboard/api-keys" className="btn-secondary px-3.5 py-2 text-sm">
            <KeyRound className="h-4 w-4" strokeWidth={1.5} />
            <span>API keys</span>
          </Link>
          <Link to="/playground" className="btn-primary px-4 py-2 text-sm">
            <Play className="h-4 w-4" strokeWidth={1.5} />
            <span>Open playground</span>
          </Link>
        </div>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="surface p-4 space-y-1">
          <div className="text-xs" style={{ color: "var(--text-secondary)" }}>Tokens used</div>
          <div className="text-lg font-semibold font-mono tabular-nums" style={{ color: "var(--text-primary)" }}>
            {tokensUsed.toLocaleString()} / {FREE_TOKEN_LIMIT.toLocaleString()}
          </div>
          <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            {quotaPct}% of free quota
          </div>
        </div>

        <div className="surface p-4 space-y-1">
          <div className="text-xs" style={{ color: "var(--text-secondary)" }}>Requests</div>
          <div className="text-lg font-semibold font-mono tabular-nums" style={{ color: "var(--text-primary)" }}>
            {requestsCount.toLocaleString()}
          </div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>
            Logged completions
          </div>
        </div>

        <div className="surface p-4 space-y-1">
          <div className="text-xs" style={{ color: "var(--text-secondary)" }}>Active route</div>
          <div className="text-sm font-mono font-medium pt-0.5 truncate" style={{ color: "var(--text-primary)" }}>
            google/gemini-3.5-flash-lite
          </div>
          <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            Via <code className="code-inline">/v1/chat/completions</code>
          </div>
        </div>
      </div>

      {/* Request Records Table */}
      <section className="surface overflow-hidden">
        <div
          className="px-4 py-3 flex items-center justify-between"
          style={{ borderBottom: "1px solid var(--border-hairline)" }}
        >
          <h2 className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
            Recent request log
          </h2>
          <span className="font-mono text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
            {records.length} records
          </span>
        </div>

        {loading ? (
          <div className="p-4 space-y-2" aria-busy="true">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-8 animate-pulse"
                style={{ backgroundColor: "var(--bg-subtle)", borderRadius: "var(--radius-sm)" }}
              />
            ))}
          </div>
        ) : records.length > 0 ? (
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Request log">
            <table className="w-full min-w-[540px] text-left border-collapse text-sm">
              <thead>
                <tr
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderBottom: "1px solid var(--border-hairline)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <th scope="col" className="px-4 py-2 font-medium">Time</th>
                  <th scope="col" className="px-4 py-2 font-medium">Model</th>
                  <th scope="col" className="px-4 py-2 font-medium">Provider</th>
                  <th scope="col" className="px-4 py-2 font-medium text-right">Tokens</th>
                  <th scope="col" className="px-4 py-2 font-medium text-right">Latency</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr
                    key={r.id}
                    style={{ borderBottom: "1px solid var(--border-hairline)" }}
                    className="hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <td className="px-4 py-2.5 font-mono tabular-nums" style={{ color: "var(--text-muted)" }}>
                      {new Date(r.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </td>
                    <td className="px-4 py-2.5 font-mono" style={{ color: "var(--text-primary)" }}>
                      {r.model}
                    </td>
                    <td className="px-4 py-2.5 capitalize" style={{ color: "var(--text-secondary)" }}>
                      {r.provider}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-right" style={{ color: "var(--text-secondary)" }}>
                      {r.totalTokens}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-right" style={{ color: "var(--text-secondary)" }}>
                      {r.latencyMs}ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
              No requests logged yet
            </p>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Send a prompt in the Playground to verify routing and populate usage records.
            </p>
            <div className="pt-2">
              <Link to="/playground" className="btn-primary px-3 py-1.5 text-xs">
                Open playground
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
