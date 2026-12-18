import React, { useEffect, useState } from "react";
import { Activity, Inbox, KeyRound, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiGetUsage } from "../api";
import { UsageRecord } from "../types";

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState<UsageRecord[]>([]);

  useEffect(() => {
    void apiGetUsage().then((data) => setRecords(data.records || []));
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <h1 className="text-2xl font-bold text-white">Welcome{user?.name ? `, ${user.name}` : ""}</h1>
        <p className="mt-2 text-sm text-slate-400">
          Your account can create gateway API keys and use the configured model route.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/playground" className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400">
            <Play className="h-4 w-4 fill-current" /> Open playground
          </Link>
          <Link to="/dashboard/api-keys" className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800">
            <KeyRound className="h-4 w-4" /> Manage API keys
          </Link>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
        <div className="flex items-center gap-2 border-b border-slate-800 p-4 text-sm font-bold text-white">
          <Activity className="h-4 w-4 text-emerald-400" /> Recent local request records
        </div>
        {records.length ? (
          <div className="divide-y divide-slate-800">
            {records.map((record) => <div key={record.id} className="flex justify-between gap-4 p-4 text-sm">
              <div><div className="font-medium text-slate-100">{record.model}</div><div className="text-xs text-slate-500">{record.provider} · {record.totalTokens} tokens</div></div>
              <div className="font-mono text-xs text-slate-400">{record.latencyMs}ms</div>
            </div>)}
          </div>
        ) : (
          <div className="p-10 text-center text-sm text-slate-400"><Inbox className="mx-auto mb-3 h-8 w-8 text-slate-600" />No completed requests recorded yet.</div>
        )}
      </section>
    </div>
  );
};
