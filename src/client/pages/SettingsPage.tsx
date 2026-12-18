import React, { useEffect, useState } from "react";
import { Check, Eye, EyeOff, Monitor, Moon, Sun } from "lucide-react";
import { Link } from "react-router-dom";
import { apiGetUsage } from "../api";
import { useAuth } from "../context/AuthContext";
import { ThemePreference, useTheme } from "../context/ThemeContext";

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { preference, setPreference } = useTheme();

  const [byok, setByok] = useState(localStorage.getItem("anyllm_byok") || "");
  const [activeKey, setActiveKey] = useState(
    localStorage.getItem("anyllm_active_key") || "sk-anyllm-local"
  );
  const [showKey, setShowKey] = useState(false);
  const [showByok, setShowByok] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [usageTokens, setUsageTokens] = useState(0);

  useEffect(() => {
    if (!user) return;
    apiGetUsage().then((d) => setUsageTokens(d.totalTokens || 0)).catch(() => {});
  }, [user]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (byok.trim()) {
      localStorage.setItem("anyllm_byok", byok.trim());
    } else {
      localStorage.removeItem("anyllm_byok");
    }
    if (activeKey.trim()) {
      localStorage.setItem("anyllm_active_key", activeKey.trim());
    }
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const themeOptions: Array<{
    value: ThemePreference;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }> = [
    { value: "system", label: "System", icon: Monitor },
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      <div className="pb-4" style={{ borderBottom: "1px solid var(--border-hairline)" }}>
        <h1 className="text-2xl font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>
          Settings
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
          Account details, appearance preference, and browser-side gateway headers.
        </p>
      </div>

      {/* Account */}
      <section className="surface p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between pb-3" style={{ borderBottom: "1px solid var(--border-hairline)" }}>
          <div>
            <div className="font-medium text-sm" style={{ color: "var(--text-primary)" }}>
              {user?.name || "Local user"}
            </div>
            <div className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
              {user?.email || "Not signed in"}
            </div>
          </div>
          <Link to="/dashboard/providers" className="btn-secondary px-2.5 py-1 text-xs">
            View providers
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <span className="block text-[11px]" style={{ color: "var(--text-muted)" }}>Account ID</span>
            <span className="font-mono" style={{ color: "var(--text-secondary)" }}>{user?.id || "—"}</span>
          </div>
          <div>
            <span className="block text-[11px]" style={{ color: "var(--text-muted)" }}>Tokens used</span>
            <span className="font-mono tabular-nums" style={{ color: "var(--text-secondary)" }}>
              {(user?.tokensUsed ?? usageTokens).toLocaleString()} / 2,000
            </span>
          </div>
        </div>
      </section>

      {/* Theme */}
      <section className="surface p-4 space-y-3">
        <div>
          <h2 className="text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>
            Appearance
          </h2>
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            Follow OS preference or pin Light / Dark mode.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 max-w-sm">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = preference === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPreference(opt.value)}
                className="flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium transition-colors"
                style={{
                  borderRadius: "var(--radius-md)",
                  backgroundColor: active ? "var(--accent-subtle)" : "var(--bg-subtle)",
                  color: active ? "var(--accent-text)" : "var(--text-secondary)",
                  border: active ? "1px solid var(--accent)" : "1px solid var(--border-hairline)",
                }}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Credentials Form */}
      <form onSubmit={handleSave} className="surface p-4 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="settings-gw-key" className="block text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
            Gateway access token
          </label>
          <div className="relative">
            <input
              id="settings-gw-key"
              type={showKey ? "text" : "password"}
              value={activeKey}
              onChange={(e) => setActiveKey(e.target.value)}
              placeholder="sk-anyllm-local"
              className="input-control w-full pl-3 pr-9 py-2 text-xs font-mono"
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 btn-ghost p-1"
              aria-label={showKey ? "Hide token" : "Show token"}
            >
              {showKey ? <EyeOff className="h-3.5 w-3.5" strokeWidth={1.5} /> : <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />}
            </button>
          </div>
          <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            Default <code className="code-inline">Authorization: Bearer</code> token for local calls.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="settings-byok" className="block text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
            Personal provider key (BYOK, optional)
          </label>
          <div className="relative">
            <input
              id="settings-byok"
              type={showByok ? "text" : "password"}
              value={byok}
              onChange={(e) => setByok(e.target.value)}
              placeholder="AIza... or sk-..."
              className="input-control w-full pl-3 pr-9 py-2 text-xs font-mono"
            />
            <button
              type="button"
              onClick={() => setShowByok(!showByok)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 btn-ghost p-1"
              aria-label={showByok ? "Hide BYOK key" : "Show BYOK key"}
            >
              {showByok ? <EyeOff className="h-3.5 w-3.5" strokeWidth={1.5} /> : <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />}
            </button>
          </div>
          <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            Sent per request when set, bypassing the server token quota.
          </p>
        </div>

        <div className="flex items-center justify-between pt-2" style={{ borderTop: "1px solid var(--border-hairline)" }}>
          {savedNotice ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium" style={{ color: "var(--status-ok)" }}>
              <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
              Saved
            </span>
          ) : (
            <span />
          )}

          <button type="submit" className="btn-primary px-3.5 py-1.5 text-xs">
            Save settings
          </button>
        </div>
      </form>
    </div>
  );
};
