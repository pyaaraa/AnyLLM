import React, { useEffect, useState } from "react";
import { Check, Eye, EyeOff, Monitor, Moon, Sun, X } from "lucide-react";
import { ThemePreference, useTheme } from "../context/ThemeContext";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { preference, setPreference } = useTheme();
  const [byok, setByok] = useState(localStorage.getItem("anyllm_byok") || "");
  const [activeKey, setActiveKey] = useState(
    localStorage.getItem("anyllm_active_key") || "sk-anyllm-local"
  );
  const [showKey, setShowKey] = useState(false);
  const [showByok, setShowByok] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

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
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 600);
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Gateway settings"
    >
      <div
        className="w-full max-w-md p-5 space-y-5"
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
            Gateway settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost p-1"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
            Appearance
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {themeOptions.map((opt) => {
              const Icon = opt.icon;
              const active = preference === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPreference(opt.value)}
                  className="flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium transition-colors"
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
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="modal-gateway-key"
              className="block text-xs font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              Gateway access key
            </label>
            <div className="relative">
              <input
                id="modal-gateway-key"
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
                aria-label={showKey ? "Hide key" : "Show key"}
              >
                {showKey ? (
                  <EyeOff className="h-3.5 w-3.5" strokeWidth={1.5} />
                ) : (
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
                )}
              </button>
            </div>
            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              Default bearer token passed to <code className="code-inline">/v1/chat/completions</code>.
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="modal-byok-key"
              className="block text-xs font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              Personal provider key (BYOK, optional)
            </label>
            <div className="relative">
              <input
                id="modal-byok-key"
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
                {showByok ? (
                  <EyeOff className="h-3.5 w-3.5" strokeWidth={1.5} />
                ) : (
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
                )}
              </button>
            </div>
            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              Stored locally in this browser and forwarded per request, bypassing server quota.
            </p>
          </div>

          <div
            className="flex items-center justify-between pt-3"
            style={{ borderTop: "1px solid var(--border-hairline)" }}
          >
            {savedNotice ? (
              <span
                className="inline-flex items-center gap-1 text-xs font-medium"
                style={{ color: "var(--status-ok)" }}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                Saved
              </span>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="btn-secondary px-3 py-1.5 text-xs">
                Cancel
              </button>
              <button type="submit" className="btn-primary px-3 py-1.5 text-xs">
                Save
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
