import React from "react";
import { ArrowRight, Boxes, Code2, KeyRound, Play } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Model } from "../types";

interface HomePageProps {
  models?: Model[];
}

export const HomePage: React.FC<HomePageProps> = ({ models = [] }) => {
  const navigate = useNavigate();
  const availableModels = models.filter((model) => model.id !== "*");

  return (
    <div className="space-y-10 pb-12">
      <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-8 sm:p-12">
        <div className="max-w-3xl space-y-5">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
            Self-Hosted AI Gateway
          </p>
          <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl">
            Unified AI Gateway &amp; API Key Control.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-300">
            Route chat completions to Google Gemini through a single{" "}
            <code className="text-emerald-300">/v1/chat/completions</code> endpoint with
            server-side API key management, per-user token quotas, and real-time SSE streaming.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => navigate("/playground")}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              <Play className="h-4 w-4 fill-current" />
              Open playground
            </button>
            <Link
              to="/docs"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-600"
            >
              <Code2 className="h-4 w-4" />
              View API example
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <KeyRound className="mb-3 h-5 w-5 text-emerald-400" />
          <h2 className="font-bold text-white">Server-side key security</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Provider credentials (<code className="text-emerald-300">GEMINI_API_KEY</code>) stay on the server. Clients authenticate with scoped gateway keys.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <Code2 className="mb-3 h-5 w-5 text-emerald-400" />
          <h2 className="font-bold text-white">Standard /v1 REST &amp; SSE</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Send streaming or non-streaming chat requests to <code className="text-emerald-300">/v1/chat/completions</code> using any standard HTTP client.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <Boxes className="mb-3 h-5 w-5 text-emerald-400" />
          <h2 className="font-bold text-white">Usage quotas &amp; Postgres</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Tracks per-user token usage with enforced free-tier limits and Postgres-backed sessions via Neon &amp; Drizzle.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white">Configured models</h2>
            <p className="mt-1 text-sm text-slate-400">These are the routes currently exposed by the local gateway.</p>
          </div>
          <Link to="/models" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-400 hover:text-emerald-300">
            See details <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {availableModels.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {availableModels.map((model) => (
              <button
                key={model.id}
                onClick={() => navigate(`/playground?model=${encodeURIComponent(model.id)}`)}
                className="rounded-xl border border-slate-800 bg-slate-950 p-4 text-left transition hover:border-emerald-500/50"
              >
                <div className="font-semibold text-slate-100">{model.name || model.id}</div>
                <div className="mt-1 font-mono text-xs text-emerald-400">{model.id}</div>
                {model.description && <p className="mt-2 text-sm text-slate-400">{model.description}</p>}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No models are available. Check the server configuration.</p>
        )}
      </section>
    </div>
  );
};
