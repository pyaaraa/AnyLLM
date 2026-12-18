import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Check, Copy, Search, X } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { fetchModels } from "../api";
import { Model } from "../types";

interface ModelsPageProps {
  models?: Model[];
  onSelectModelForChat?: (modelId: string) => void;
}

type SortKey = "id" | "name" | "provider" | "context";
type SortDir = "ascending" | "descending";

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

export const ModelsPage: React.FC<ModelsPageProps> = ({
  models: propModels,
  onSelectModelForChat,
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [internalModels, setInternalModels] = useState<Model[]>(propModels || []);
  const [loading, setLoading] = useState(!propModels || propModels.length === 0);
  const models = propModels && propModels.length > 0 ? propModels : internalModels;

  const [search, setSearch] = useState("");
  const [selectedProvider, setSelectedProvider] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("id");
  const [sortDir, setSortDir] = useState<SortDir>("ascending");
  const [sortAnnouncement, setSortAnnouncement] = useState("");
  const [inspectedModel, setInspectedModel] = useState<Model | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!propModels || propModels.length === 0) {
      setLoading(true);
      fetchModels()
        .then((data) => setInternalModels(data))
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [propModels]);

  useEffect(() => {
    if (searchParams.get("focus") === "search") {
      searchInputRef.current?.focus();
    }
  }, [searchParams]);

  useEffect(() => {
    if (!inspectedModel) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspectedModel(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspectedModel]);

  const providers = useMemo(() => {
    const set = new Set<string>();
    models.forEach((m) => {
      if (m.id === "*") return;
      m.providers.forEach((p) => {
        if (p.provider) set.add(p.provider.toLowerCase());
      });
    });
    return ["all", ...Array.from(set)];
  }, [models]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = models.filter((m) => {
      if (m.id === "*") return false;
      const matchesSearch =
        !q ||
        m.id.toLowerCase().includes(q) ||
        (m.name && m.name.toLowerCase().includes(q)) ||
        (m.description && m.description.toLowerCase().includes(q));
      const matchesProvider =
        selectedProvider === "all" ||
        m.providers.some((p) => p.provider.toLowerCase() === selectedProvider);
      return matchesSearch && matchesProvider;
    });

    const factor = sortDir === "ascending" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortKey === "context") {
        return factor * ((a.context_length ?? 0) - (b.context_length ?? 0));
      }
      if (sortKey === "provider") {
        const pa = a.providers[0]?.provider || "";
        const pb = b.providers[0]?.provider || "";
        return factor * collator.compare(pa, pb);
      }
      if (sortKey === "name") {
        return factor * collator.compare(a.name || a.id, b.name || b.id);
      }
      return factor * collator.compare(a.id, b.id);
    });
  }, [models, search, selectedProvider, sortKey, sortDir]);

  const handleSort = (key: SortKey, label: string) => {
    const nextDir: SortDir =
      sortKey === key && sortDir === "ascending" ? "descending" : "ascending";
    setSortKey(key);
    setSortDir(nextDir);
    setSortAnnouncement(`Sorted by ${label}, ${nextDir}, ${filteredAndSorted.length} rows`);
  };

  const handleOpenPlayground = (id: string) => {
    if (onSelectModelForChat) {
      onSelectModelForChat(id);
    } else {
      navigate(`/playground?model=${encodeURIComponent(id)}`);
    }
  };

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const formatContext = (ctx?: number) => {
    if (!ctx) return "—";
    if (ctx >= 1000000) return `${(ctx / 1000000).toFixed(1)}M`;
    if (ctx >= 1000) return `${Math.round(ctx / 1000)}k`;
    return `${ctx}`;
  };

  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "http://127.0.0.1:3000";

  const SortIndicator: React.FC<{ active: boolean }> = ({ active }) => {
    if (!active) {
      return (
        <ArrowUpDown
          className="h-3.5 w-3.5 opacity-40"
          aria-hidden="true"
          strokeWidth={1.5}
        />
      );
    }
    return sortDir === "ascending" ? (
      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" strokeWidth={1.5} />
    ) : (
      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" strokeWidth={1.5} />
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4"
        style={{ borderBottom: "1px solid var(--border-hairline)" }}
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>
            Models
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            Configured routes exposed by <code className="code-inline">/v1/models</code>
          </p>
        </div>
        <span className="font-mono text-sm tabular-nums" style={{ color: "var(--text-muted)" }}>
          {filteredAndSorted.length} {filteredAndSorted.length === 1 ? "model" : "models"}
        </span>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: "var(--text-muted)" } as any}
            strokeWidth={1.5}
          />
          <input
            ref={searchInputRef}
            data-shortcut-search
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by model ID or name..."
            aria-label="Filter models"
            className="input-control w-full pl-9 pr-10 py-2 text-sm"
          />
          <span className="kbd-hint absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
            /
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {providers.map((p) => {
            const active = selectedProvider === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedProvider(p)}
                className="px-3 py-1.5 text-sm font-medium capitalize whitespace-nowrap transition-colors"
                style={{
                  borderRadius: "var(--radius-md)",
                  backgroundColor: active ? "var(--accent)" : "var(--bg-surface)",
                  color: active ? "var(--accent-fg)" : "var(--text-secondary)",
                  border: active ? "1px solid var(--accent)" : "1px solid var(--border-hairline)",
                }}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live region for sort announcements */}
      <div role="status" className="sr-only-live">
        {sortAnnouncement}
      </div>

      {/* Models Table */}
      <div className="surface overflow-hidden">
        {loading ? (
          <div className="p-4 space-y-2.5" aria-busy="true" aria-label="Loading models">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-9 animate-pulse"
                style={{ backgroundColor: "var(--bg-subtle)", borderRadius: "var(--radius-sm)" }}
              />
            ))}
          </div>
        ) : filteredAndSorted.length > 0 ? (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="models-table-caption"
            className="overflow-x-auto"
          >
            <table className="w-full min-w-[640px] text-left border-collapse text-sm">
              <caption id="models-table-caption" className="sr-only-live">
                Configured gateway models
              </caption>
              <thead>
                <tr
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderBottom: "1px solid var(--border-hairline)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <th
                    scope="col"
                    aria-sort={sortKey === "id" ? sortDir : undefined}
                    className="p-0 font-medium"
                  >
                    <button
                      type="button"
                      aria-description="Sortable"
                      onClick={() => handleSort("id", "Model ID")}
                      className="w-full min-h-[34px] px-4 py-2 flex items-center gap-1.5 text-left hover:text-[var(--text-primary)]"
                    >
                      <span>Model ID</span>
                      <SortIndicator active={sortKey === "id"} />
                    </button>
                  </th>
                  <th
                    scope="col"
                    aria-sort={sortKey === "name" ? sortDir : undefined}
                    className="p-0 font-medium"
                  >
                    <button
                      type="button"
                      aria-description="Sortable"
                      onClick={() => handleSort("name", "Name")}
                      className="w-full min-h-[34px] px-4 py-2 flex items-center gap-1.5 text-left hover:text-[var(--text-primary)]"
                    >
                      <span>Name</span>
                      <SortIndicator active={sortKey === "name"} />
                    </button>
                  </th>
                  <th
                    scope="col"
                    aria-sort={sortKey === "provider" ? sortDir : undefined}
                    className="p-0 font-medium"
                  >
                    <button
                      type="button"
                      aria-description="Sortable"
                      onClick={() => handleSort("provider", "Provider")}
                      className="w-full min-h-[34px] px-4 py-2 flex items-center gap-1.5 text-left hover:text-[var(--text-primary)]"
                    >
                      <span>Provider</span>
                      <SortIndicator active={sortKey === "provider"} />
                    </button>
                  </th>
                  <th
                    scope="col"
                    aria-sort={sortKey === "context" ? sortDir : undefined}
                    className="p-0 font-medium"
                  >
                    <button
                      type="button"
                      aria-description="Sortable"
                      onClick={() => handleSort("context", "Context")}
                      className="w-full min-h-[34px] px-4 py-2 flex items-center justify-end gap-1.5 hover:text-[var(--text-primary)]"
                    >
                      <span>Context</span>
                      <SortIndicator active={sortKey === "context"} />
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-2 font-medium text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSorted.map((model) => (
                  <tr
                    key={model.id}
                    style={{ borderBottom: "1px solid var(--border-hairline)" }}
                    className="hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-[13px]" style={{ color: "var(--text-primary)" }}>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInspectedModel(model)}
                          className="hover:underline text-left font-medium"
                        >
                          {model.id}
                        </button>
                        <button
                          type="button"
                          onClick={() => copyText(model.id, model.id)}
                          className="btn-ghost p-1"
                          aria-label={`Copy ${model.id}`}
                          title="Copy model ID"
                        >
                          {copiedId === model.id ? (
                            <Check className="h-3 w-3" style={{ color: "var(--status-ok)" } as any} strokeWidth={1.5} />
                          ) : (
                            <Copy className="h-3 w-3" strokeWidth={1.5} />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium" style={{ color: "var(--text-primary)" }}>
                        {model.name || model.id}
                      </div>
                      {model.description && (
                        <div className="text-xs truncate max-w-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                          {model.description}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono capitalize" style={{ color: "var(--text-secondary)" }}>
                      {model.providers.map((p) => p.provider).join(", ")}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-right" style={{ color: "var(--text-secondary)" }}>
                      {formatContext(model.context_length)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setInspectedModel(model)}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenPlayground(model.id)}
                          className="btn-primary px-3 py-1.5 text-xs"
                        >
                          Test
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
              No matching models
            </p>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Adjust your search query or provider filter to view configured routes.
            </p>
            {(search || selectedProvider !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSelectedProvider("all");
                }}
                className="btn-secondary px-3 py-1.5 text-xs mt-2"
              >
                Reset filters
              </button>
            )}
          </div>
        )}
      </div>

      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
        Requests route through an adapter layer (<code className="code-inline">/v1/chat/completions</code> → <code className="code-inline">config/config.yaml</code>); currently serving Google Gemini with additional models coming soon.
      </p>

      {/* Model Detail Modal */}
      {inspectedModel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setInspectedModel(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Details for ${inspectedModel.id}`}
        >
          <div
            className="w-full max-w-lg p-5 space-y-4"
            style={{
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-strong)",
              borderRadius: "var(--radius-lg)",
              boxShadow: "var(--shadow-popover)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-start justify-between pb-3"
              style={{ borderBottom: "1px solid var(--border-hairline)" }}
            >
              <div>
                <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                  {inspectedModel.name || inspectedModel.id}
                </h2>
                <div className="font-mono text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                  {inspectedModel.id}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectedModel(null)}
                className="btn-ghost p-1"
                aria-label="Close"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            {inspectedModel.description && (
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {inspectedModel.description}
              </p>
            )}

            <div className="space-y-1.5">
              <div className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                Configured route
              </div>
              <div className="space-y-1">
                {inspectedModel.providers.map((p, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between px-3 py-2 text-xs font-mono"
                    style={{
                      backgroundColor: "var(--bg-subtle)",
                      border: "1px solid var(--border-hairline)",
                      borderRadius: "var(--radius-md)",
                    }}
                  >
                    <span className="capitalize" style={{ color: "var(--text-primary)" }}>
                      {p.provider}
                    </span>
                    <span style={{ color: "var(--text-secondary)" }}>{p.model}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                  cURL request
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `curl ${origin}/v1/chat/completions \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer sk-anyllm-local" \\\n  -d '{"model":"${inspectedModel.id}","messages":[{"role":"user","content":"Hello"}]}'`,
                      "modal-curl"
                    )
                  }
                  className="btn-ghost px-2 py-0.5 text-xs"
                >
                  {copiedId === "modal-curl" ? "Copied" : "Copy"}
                </button>
              </div>
              <pre
                className="p-3 text-[11px] font-mono overflow-x-auto"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  border: "1px solid var(--border-hairline)",
                  borderRadius: "var(--radius-md)",
                  color: "var(--text-primary)",
                }}
              >{`curl ${origin}/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer sk-anyllm-local" \\
  -d '{
    "model": "${inspectedModel.id}",
    "messages": [{"role": "user", "content": "Hello"}]
  }'`}</pre>
            </div>

            <div
              className="flex items-center justify-end gap-2 pt-3"
              style={{ borderTop: "1px solid var(--border-hairline)" }}
            >
              <button
                type="button"
                onClick={() => setInspectedModel(null)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = inspectedModel.id;
                  setInspectedModel(null);
                  handleOpenPlayground(id);
                }}
                className="btn-primary px-3 py-1.5 text-xs"
              >
                Open in playground
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
