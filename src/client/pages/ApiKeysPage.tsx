// SPDX-License-Identifier: MIT
// Copyright (c) 2025 AnyLLM

import React, { useEffect, useState } from "react";
import { Check, Copy, Lock, Plus, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { apiCreateKey, apiDeleteKey, apiGetKeys } from "../api";
import { useAuth } from "../context/AuthContext";
import { UserApiKey } from "../types";

interface ApiKeysPageProps {
  onOpenAuth?: (tab?: "signin" | "signup") => void;
}

export const ApiKeysPage: React.FC<ApiKeysPageProps> = ({ onOpenAuth }) => {
  const { user } = useAuth();
  const [keys, setKeys] = useState<UserApiKey[]>([]);
  const [newKeyName, setNewKeyName] = useState("");
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "http://127.0.0.1:3000";

  const loadKeys = async () => {
    if (!user) {
      setKeys([]);
      return;
    }
    try {
      const list = await apiGetKeys();
      setKeys(list);
    } catch (err) {
      console.error("Failed to load keys", err);
    }
  };

  useEffect(() => {
    loadKeys();
  }, [user]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen]);

  const copyKey = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    setLoading(true);
    try {
      const res = await apiCreateKey(newKeyName.trim());
      setCreatedSecret(res.secret);
      setNewKeyName("");
      loadKeys();
    } catch (err) {
      console.error("Failed to create key", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiDeleteKey(id);
      loadKeys();
    } catch (err) {
      console.error("Failed to delete key", err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div
        className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{ borderBottom: "1px solid var(--border-hairline)" }}
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>
            API keys
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            Create and revoke bearer keys used by client SDKs or scripts.
          </p>
        </div>

        {user ? (
          <button
            type="button"
            onClick={() => {
              setCreatedSecret(null);
              setIsModalOpen(true);
            }}
            className="btn-primary px-3.5 py-1.5 text-xs self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Create key</span>
          </button>
        ) : onOpenAuth ? (
          <button
            type="button"
            onClick={() => onOpenAuth("signin")}
            className="btn-primary px-3.5 py-1.5 text-xs self-start sm:self-auto"
          >
            Sign in to create keys
          </button>
        ) : (
          <Link to="/login" className="btn-primary px-3.5 py-1.5 text-xs self-start sm:self-auto">
            Sign in to create keys
          </Link>
        )}
      </div>

      {/* Security note */}
      <div className="surface-subtle px-4 py-3 flex items-center gap-2.5 text-xs" style={{ color: "var(--text-secondary)" }}>
        <Lock className="h-4 w-4 shrink-0" style={{ color: "var(--text-muted)" } as any} strokeWidth={1.5} />
        <span>
          Keys are hashed with SHA-256 on the server. Full secrets are displayed once at creation time.
        </span>
      </div>

      {/* Keys Table */}
      <div className="surface overflow-hidden">
        {keys.length > 0 ? (
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="API keys table">
            <table className="w-full min-w-[540px] text-left border-collapse text-sm">
              <thead>
                <tr
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderBottom: "1px solid var(--border-hairline)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <th scope="col" className="px-4 py-2 font-medium">Name</th>
                  <th scope="col" className="px-4 py-2 font-medium">Credential</th>
                  <th scope="col" className="px-4 py-2 font-medium">Created</th>
                  <th scope="col" className="px-4 py-2 font-medium text-right">Revoke</th>
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr
                    key={k.id}
                    style={{ borderBottom: "1px solid var(--border-hairline)" }}
                    className="hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <td className="px-4 py-3 font-medium" style={{ color: "var(--text-primary)" }}>
                      {k.name}
                    </td>
                    <td className="px-4 py-3 font-mono" style={{ color: "var(--text-secondary)" }}>
                      {k.maskedKey}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums" style={{ color: "var(--text-muted)" }}>
                      {new Date(k.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(k.id)}
                        className="btn-ghost p-1.5"
                        style={{ color: "var(--status-err)" }}
                        title="Revoke key"
                        aria-label={`Revoke ${k.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
              {user ? "No API keys created yet" : "Sign in to manage API keys"}
            </p>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              {user
                ? "Generate a gateway key to authenticate requests from Python, Node.js, or cURL."
                : "API keys are isolated per user account."}
            </p>
            {user && (
              <button
                type="button"
                onClick={() => {
                  setCreatedSecret(null);
                  setIsModalOpen(true);
                }}
                className="btn-primary px-3 py-1.5 text-xs mt-2"
              >
                Create your first key
              </button>
            )}
          </div>
        )}
      </div>

      {/* SDK Example */}
      <section className="surface overflow-hidden">
        <div
          className="px-4 py-2.5 flex items-center justify-between"
          style={{
            backgroundColor: "var(--bg-subtle)",
            borderBottom: "1px solid var(--border-hairline)",
          }}
        >
          <span className="text-xs font-medium" style={{ color: "var(--text-primary)" }}>
            Python usage example
          </span>
          <button
            type="button"
            onClick={() =>
              copyKey(
                `from openai import OpenAI\n\nclient = OpenAI(\n    base_url="${origin}/v1",\n    api_key="sk-anyllm-local"\n)\n\nresponse = client.chat.completions.create(\n    model="google/gemini-3.5-flash-lite",\n    messages=[{"role": "user", "content": "Hello"}]\n)\nprint(response.choices[0].message.content)`,
                "python-snippet"
              )
            }
            className="btn-secondary px-2.5 py-1 text-xs"
          >
            {copiedId === "python-snippet" ? "Copied" : "Copy"}
          </button>
        </div>
        <pre
          className="p-4 text-[13px] font-mono overflow-x-auto leading-relaxed"
          style={{ color: "var(--text-primary)" }}
        >{`from openai import OpenAI

client = OpenAI(
    base_url="${origin}/v1",
    api_key="sk-anyllm-local"  # Or a generated key above
)

response = client.chat.completions.create(
    model="google/gemini-3.5-flash-lite",
    messages=[{"role": "user", "content": "Hello"}]
)

print(response.choices[0].message.content)`}</pre>
      </section>

      {/* Create Key Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setIsModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Create API key"
        >
          <div
            className="w-full max-w-md p-5 space-y-4"
            style={{
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-strong)",
              borderRadius: "var(--radius-lg)",
              boxShadow: "var(--shadow-popover)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between pb-3"
              style={{ borderBottom: "1px solid var(--border-hairline)" }}
            >
              <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                {createdSecret ? "API key created" : "Create API key"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="btn-ghost p-1"
                aria-label="Close"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            {!createdSecret ? (
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="new-key-name" className="block text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                    Key name
                  </label>
                  <input
                    id="new-key-name"
                    type="text"
                    required
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="e.g. Local CLI or Staging app"
                    className="input-control w-full px-3 py-2 text-xs"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={loading} className="btn-primary px-3 py-1.5 text-xs">
                    {loading ? "Generating..." : "Generate key"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  Copy this secret key now. For security, it will not be shown again.
                </p>
                <div
                  className="p-2.5 flex items-center justify-between gap-2 font-mono text-xs"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border-hairline)",
                    borderRadius: "var(--radius-md)",
                    color: "var(--text-primary)",
                  }}
                >
                  <span className="truncate">{createdSecret}</span>
                  <button
                    type="button"
                    onClick={() => copyKey(createdSecret, "newly_created")}
                    className="btn-secondary px-2 py-1 text-xs shrink-0"
                  >
                    {copiedId === "newly_created" ? (
                      <Check className="h-3.5 w-3.5" style={{ color: "var(--status-ok)" } as any} strokeWidth={1.5} />
                    ) : (
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn-primary w-full py-2 text-xs"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
