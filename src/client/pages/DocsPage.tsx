import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

export const DocsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState("curl");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "http://127.0.0.1:3000";
  const baseUrl = `${origin}/v1`;

  const copyCode = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const snippets: Record<string, { title: string; code: string }> = {
    curl: {
      title: "cURL",
      code: `curl ${baseUrl}/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer sk-anyllm-local" \\
  -d '{
    "model": "google/gemini-3.5-flash-lite",
    "messages": [
      { "role": "system", "content": "You are a concise assistant." },
      { "role": "user", "content": "Summarize HTTP SSE streaming in two sentences." }
    ],
    "stream": false
  }'`,
    },
    python: {
      title: "Python",
      code: `from openai import OpenAI

client = OpenAI(
    base_url="${baseUrl}",
    api_key="sk-anyllm-local",  # Replace with a key from API keys
)

stream = client.chat.completions.create(
    model="google/gemini-3.5-flash-lite",
    messages=[{"role": "user", "content": "Explain consistent hashing briefly."}],
    stream=True,
)

for chunk in stream:
    delta = chunk.choices[0].delta.content
    if delta:
        print(delta, end="", flush=True)`,
    },
    node: {
      title: "Node.js",
      code: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${baseUrl}",
  apiKey: "sk-anyllm-local",
});

const completion = await client.chat.completions.create({
  model: "google/gemini-3.5-flash-lite",
  messages: [{ role: "user", content: "Return a JSON object with ok: true." }],
});

console.log(completion.choices[0].message.content);`,
    },
    vercel_ai: {
      title: "Vercel AI SDK",
      code: `import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";

const anyllm = createOpenAI({
  baseURL: "${baseUrl}",
  apiKey: "sk-anyllm-local",
});

const { textStream } = await streamText({
  model: anyllm("google/gemini-3.5-flash-lite"),
  prompt: "Explain exponential backoff with jitter.",
});

for await (const delta of textStream) {
  process.stdout.write(delta);
}`,
    },
  };

  const endpoints = [
    {
      method: "POST",
      path: "/v1/chat/completions",
      purpose: "Chat and SSE streaming completions routed to Google Gemini",
      auth: "Bearer key or session",
    },
    {
      method: "GET",
      path: "/v1/models",
      purpose: "List configured models and upstream provider mappings",
      auth: "Public",
    },
    {
      method: "GET",
      path: "/v1/providers",
      purpose: "Inspect configured provider endpoints and base URLs",
      auth: "Public",
    },
    {
      method: "GET",
      path: "/api/status",
      purpose: "Gateway health status, version, and process uptime",
      auth: "Public",
    },
    {
      method: "POST",
      path: "/v1/user/keys",
      purpose: "Generate a scoped gateway API key (hashed server-side)",
      auth: "Session token",
    },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div
        className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{ borderBottom: "1px solid var(--border-hairline)" }}
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>
            API documentation
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            Call AnyLLM using standard HTTP requests or OpenAI-compatible client SDKs.
          </p>
        </div>

        <div
          className="flex items-center gap-2 px-2.5 py-1.5 self-start sm:self-auto"
          style={{
            backgroundColor: "var(--bg-subtle)",
            border: "1px solid var(--border-hairline)",
            borderRadius: "var(--radius-md)",
          }}
        >
          <span className="text-xs" style={{ color: "var(--text-muted)" }}>Base URL</span>
          <code className="font-mono text-[13px]" style={{ color: "var(--text-primary)" }}>
            {baseUrl}
          </code>
          <button
            type="button"
            onClick={() => copyCode(baseUrl, "docs-base")}
            className="btn-ghost p-1"
            aria-label="Copy base URL"
          >
            {copiedId === "docs-base" ? (
              <Check className="h-3.5 w-3.5" style={{ color: "var(--status-ok)" } as any} strokeWidth={1.5} />
            ) : (
              <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {/* SDK Snippets */}
      <section className="surface overflow-hidden">
        <div
          className="px-3 flex items-center justify-between"
          style={{
            backgroundColor: "var(--bg-subtle)",
            borderBottom: "1px solid var(--border-hairline)",
          }}
        >
          <div className="flex items-center gap-1 overflow-x-auto" role="tablist" aria-label="Code examples">
            {Object.entries(snippets).map(([key, item]) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(key)}
                  className="px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors"
                  style={{
                    color: active ? "var(--text-primary)" : "var(--text-secondary)",
                    borderBottom: active ? "2px solid var(--accent)" : "2px solid transparent",
                  }}
                >
                  {item.title}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => copyCode(snippets[activeTab].code, activeTab)}
            className="btn-secondary px-2.5 py-1 text-xs shrink-0"
          >
            {copiedId === activeTab ? (
              <>
                <Check className="h-3.5 w-3.5" style={{ color: "var(--status-ok)" } as any} strokeWidth={1.5} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <pre
          className="p-4 text-[13px] font-mono overflow-x-auto leading-relaxed"
          style={{ backgroundColor: "var(--bg-surface)", color: "var(--text-primary)" }}
        >
          {snippets[activeTab].code}
        </pre>
      </section>

      {/* Endpoints Table */}
      <section className="surface overflow-hidden">
        <div
          className="px-4 py-3"
          style={{ borderBottom: "1px solid var(--border-hairline)" }}
        >
          <h2 className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
            Gateway endpoints
          </h2>
        </div>

        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Gateway endpoints table">
          <table className="w-full min-w-[580px] text-left border-collapse text-sm">
            <thead>
              <tr
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  borderBottom: "1px solid var(--border-hairline)",
                  color: "var(--text-secondary)",
                }}
              >
                <th scope="col" className="px-4 py-2 font-medium">Method</th>
                <th scope="col" className="px-4 py-2 font-medium">Path</th>
                <th scope="col" className="px-4 py-2 font-medium">Purpose</th>
                <th scope="col" className="px-4 py-2 font-medium text-right">Auth</th>
              </tr>
            </thead>
            <tbody>
              {endpoints.map((ep) => (
                <tr
                  key={ep.path}
                  style={{ borderBottom: "1px solid var(--border-hairline)" }}
                  className="hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <td className="px-4 py-2.5 font-mono font-medium" style={{ color: "var(--accent-text)" }}>
                    {ep.method}
                  </td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: "var(--text-primary)" }}>
                    {ep.path}
                  </td>
                  <td className="px-4 py-2.5" style={{ color: "var(--text-secondary)" }}>
                    {ep.purpose}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono" style={{ color: "var(--text-muted)" }}>
                    {ep.auth}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Authentication & Quota Notes */}
      <section className="surface p-4 space-y-2 text-sm">
        <h2 className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
          Authentication &amp; BYOK headers
        </h2>
        <p style={{ color: "var(--text-secondary)" }}>
          Standard accounts include a 2,000-token server quota (<code className="code-inline">HTTP 402</code> when exhausted). To bypass the server quota and route with your own upstream provider key, pass{" "}
          <code className="code-inline">Authorization: Bearer BYOK:&lt;provider_api_key&gt;</code>.
        </p>
      </section>
    </div>
  );
};
