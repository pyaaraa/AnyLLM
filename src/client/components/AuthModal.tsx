// SPDX-License-Identifier: MIT
// Copyright (c) 2025 AnyLLM

import React, { useEffect, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: "signin" | "signup";
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialTab = "signin",
}) => {
  const { login, register, loginWithGoogle } = useAuth();
  const [tab, setTab] = useState<"signin" | "signup">(initialTab);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setTab(initialTab);
    setError(null);
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (tab === "signup") {
        if (!name.trim()) throw new Error("Name is required");
        await register(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleClick = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setError(err.message || "Google sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={tab === "signin" ? "Sign in" : "Create account"}
    >
      <div
        className="w-full max-w-[380px] p-6 space-y-5"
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
            {tab === "signin" ? "Sign in to AnyLLM" : "Create account"}
          </h2>
          <button type="button" onClick={onClose} className="btn-ghost p-1" aria-label="Close">
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleGoogleClick}
          disabled={loading}
          className="btn-secondary w-full py-2 px-3 text-xs"
        >
          Continue with Google
        </button>

        {error && (
          <div
            role="alert"
            className="p-2.5 text-xs flex items-start gap-2"
            style={{
              backgroundColor: "var(--status-err-bg)",
              border: "1px solid var(--status-err-border)",
              color: "var(--status-err)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {tab === "signup" && (
            <div className="space-y-1">
              <label htmlFor="modal-name" className="block text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                Name
              </label>
              <input
                id="modal-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="input-control w-full px-3 py-2 text-xs"
              />
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="modal-email" className="block text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
              Email
            </label>
            <input
              id="modal-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="input-control w-full px-3 py-2 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="modal-password" className="block text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
              Password
            </label>
            <input
              id="modal-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="input-control w-full px-3 py-2 text-xs"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-2 text-xs">
            {loading ? "Working..." : tab === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>

        <div className="text-center text-xs" style={{ color: "var(--text-secondary)" }}>
          {tab === "signin" ? (
            <>
              No account?{" "}
              <button
                type="button"
                onClick={() => setTab("signup")}
                className="font-medium hover:underline"
                style={{ color: "var(--accent-text)" }}
              >
                Create account
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => setTab("signin")}
                className="font-medium hover:underline"
                style={{ color: "var(--accent-text)" }}
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
