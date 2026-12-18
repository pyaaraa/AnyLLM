import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  BookOpen,
  Boxes,
  ChevronDown,
  Cpu,
  Home,
  KeyRound,
  Keyboard,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  Sun,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { GatewayStatus } from "../types";

interface AppShellProps {
  status: GatewayStatus | null;
  onOpenSettings: () => void;
  children: React.ReactNode;
}

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  shortcut?: string;
  exact?: boolean;
}

export const AppShell: React.FC<AppShellProps> = ({ status, onOpenSettings, children }) => {
  const { user, logout } = useAuth();
  const { resolved, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const pendingChordRef = useRef<string | null>(null);
  const chordTimerRef = useRef<number | null>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const gatewayNav: NavItem[] = [
    { path: "/", label: "Home", icon: Home, shortcut: "g h", exact: true },
    { path: "/playground", label: "Playground", icon: MessageSquare, shortcut: "g p" },
    { path: "/models", label: "Models", icon: Boxes, shortcut: "g m" },
    { path: "/docs", label: "Docs", icon: BookOpen, shortcut: "g d" },
  ];

  const consoleNav: NavItem[] = user
    ? [
        { path: "/dashboard", label: "Overview", icon: LayoutDashboard, shortcut: "g o", exact: true },
        { path: "/dashboard/api-keys", label: "API keys", icon: KeyRound, shortcut: "g k" },
        { path: "/dashboard/providers", label: "Providers", icon: Cpu },
        { path: "/dashboard/settings", label: "Settings", icon: Settings, shortcut: "g s" },
      ]
    : [];

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  useEffect(() => {
    const isEditable = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName.toLowerCase();
      return tag === "input" || tag === "textarea" || tag === "select" || el.isContentEditable;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShortcutsOpen(false);
        setUserMenuOpen(false);
        setMobileOpen(false);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isEditable(e.target)) return;

      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (e.key === "/") {
        const target = document.querySelector<HTMLElement>("[data-shortcut-search]");
        if (target) {
          e.preventDefault();
          target.focus();
        } else {
          e.preventDefault();
          navigate("/models?focus=search");
        }
        return;
      }

      if (pendingChordRef.current === "g") {
        pendingChordRef.current = null;
        if (chordTimerRef.current) window.clearTimeout(chordTimerRef.current);
        const key = e.key.toLowerCase();
        const routeMap: Record<string, string> = {
          h: "/",
          p: "/playground",
          m: "/models",
          d: "/docs",
          ...(user
            ? {
                o: "/dashboard",
                k: "/dashboard/api-keys",
                s: "/dashboard/settings",
              }
            : {}),
        };
        if (routeMap[key]) {
          e.preventDefault();
          navigate(routeMap[key]);
        }
        return;
      }

      if (e.key.toLowerCase() === "g") {
        pendingChordRef.current = "g";
        if (chordTimerRef.current) window.clearTimeout(chordTimerRef.current);
        chordTimerRef.current = window.setTimeout(() => {
          pendingChordRef.current = null;
        }, 800);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate, user]);

  const isActive = (item: NavItem) => {
    if (item.exact) return location.pathname === item.path;
    return location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
  };

  const pageTitle = (() => {
    const all = [...gatewayNav, ...consoleNav];
    const match = all.find((item) => isActive(item));
    if (match) return match.label;
    if (location.pathname === "/login") return "Sign in";
    if (location.pathname === "/register") return "Create account";
    return "AnyLLM";
  })();

  const hostLabel =
    typeof window !== "undefined" && window.location.host ? window.location.host : "127.0.0.1:3000";

  const renderNavList = (items: NavItem[], heading?: string) => (
    <div className="space-y-0.5">
      {heading && (
        <div
          className="px-2.5 pb-1.5 pt-3 text-xs font-medium"
          style={{ color: "var(--text-muted)" }}
        >
          {heading}
        </div>
      )}
      {items.map((item) => {
        const Icon = item.icon;
        const active = isActive(item);
        return (
          <Link
            key={item.path}
            to={item.path}
            className="flex items-center justify-between px-3 py-2 text-sm font-medium transition-colors"
            style={{
              borderRadius: "var(--radius-md)",
              backgroundColor: active ? "var(--bg-subtle)" : "transparent",
              color: active ? "var(--text-primary)" : "var(--text-secondary)",
              border: active ? "1px solid var(--border-hairline)" : "1px solid transparent",
              transitionDuration: "130ms",
            }}
          >
            <span className="flex items-center gap-2.5">
              <Icon
                className="h-4 w-4 shrink-0"
                strokeWidth={1.5}
                style={{ color: active ? "var(--accent-text)" : "var(--text-muted)" } as any}
              />
              <span>{item.label}</span>
            </span>
            {item.shortcut && (
              <span className="kbd-hint hidden xl:inline-block">{item.shortcut}</span>
            )}
          </Link>
        );
      })}
    </div>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-3">
      <div>
        <div className="flex items-center justify-between px-2 py-1.5">
          <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2.5">
            <span
              className="flex h-6 w-6 items-center justify-center text-xs font-semibold"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--accent-fg)",
                borderRadius: "var(--radius-md)",
              }}
            >
              A
            </span>
          <span className="text-[15px] font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>
              AnyLLM
            </span>
            <span className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
              v{status?.version || "0.1.0"}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="btn-ghost p-1 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="mt-4 space-y-2">
          {renderNavList(gatewayNav, "Gateway")}
          {consoleNav.length > 0 && renderNavList(consoleNav, "Console")}
        </nav>
      </div>

      <div
        className="space-y-2 pt-3"
        style={{ borderTop: "1px solid var(--border-hairline)" }}
      >
        <div
          className="flex items-center justify-between px-3 py-2 text-xs"
          style={{
            backgroundColor: "var(--bg-subtle)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          <span className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0"
              style={{
                borderRadius: "9999px",
                backgroundColor: status ? "var(--status-ok)" : "var(--status-warn)",
              }}
            />
            <span style={{ color: "var(--text-secondary)" }}>
              {status ? "Gateway ready" : "Connecting"}
            </span>
          </span>
        </div>

        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="btn-ghost px-2 py-1 text-xs"
            title="Keyboard shortcuts (?)"
          >
            <Keyboard className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Shortcuts</span>
            <span className="kbd-hint ml-1">?</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="btn-ghost p-1.5"
            aria-label={resolved === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            title={resolved === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          >
            {resolved === "dark" ? (
              <Sun className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Moon className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: "var(--bg-canvas)", color: "var(--text-primary)" }}>
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:block w-[228px] shrink-0 sticky top-0 h-screen"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderRight: "1px solid var(--border-hairline)",
        }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className="relative z-10 w-[248px] h-full"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderRight: "1px solid var(--border-hairline)",
            }}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Bar */}
        <header
          className="sticky top-0 z-30 h-13 px-4 sm:px-6 flex items-center justify-between gap-4"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderBottom: "1px solid var(--border-hairline)",
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="btn-ghost p-1.5 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <span className="text-sm font-medium truncate" style={{ color: "var(--text-primary)" }}>
              {pageTitle}
            </span>
            <button
              type="button"
              onClick={() => {
                const target = document.querySelector<HTMLElement>("[data-shortcut-search]");
                if (target) target.focus();
                else navigate("/models?focus=search");
              }}
              className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1 text-xs"
              style={{
                backgroundColor: "var(--bg-subtle)",
                border: "1px solid var(--border-hairline)",
                borderRadius: "var(--radius-md)",
                color: "var(--text-muted)",
              }}
            >
              <span>Search models</span>
              <span className="kbd-hint">/</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSettings}
              className="btn-ghost px-3 py-1.5 text-sm"
              title="Gateway settings and BYOK credentials"
            >
              <Settings className="h-4 w-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">Settings</span>
            </button>

            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="btn-secondary px-3 py-1.5 text-sm whitespace-nowrap"
                >
                  <span
                    className="flex h-5 w-5 items-center justify-center text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--accent-subtle)",
                      color: "var(--accent-text)",
                      borderRadius: "var(--radius-sm)",
                    }}
                  >
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="max-w-[140px] truncate">{user.name}</span>
                  <ChevronDown className="h-4 w-4" strokeWidth={1.5} />
                </button>

                {userMenuOpen && (
                  <div
                    className="absolute right-0 mt-1.5 w-60 p-1.5 z-50"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      border: "1px solid var(--border-strong)",
                      borderRadius: "var(--radius-lg)",
                      boxShadow: "var(--shadow-popover)",
                    }}
                  >
                    <div
                      className="px-3 py-2 mb-1"
                      style={{ borderBottom: "1px solid var(--border-hairline)" }}
                    >
                      <div className="text-sm font-medium truncate" style={{ color: "var(--text-primary)" }}>
                        {user.name}
                      </div>
                      <div className="text-xs font-mono truncate" style={{ color: "var(--text-muted)" }}>
                        {user.email}
                      </div>
                    </div>
                    <Link
                      to="/dashboard"
                      className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--bg-hover)]"
                      style={{ borderRadius: "var(--radius-md)", color: "var(--text-secondary)" }}
                    >
                      <Activity className="h-4 w-4" strokeWidth={1.5} />
                      <span>Overview</span>
                    </Link>
                    <Link
                      to="/dashboard/api-keys"
                      className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--bg-hover)]"
                      style={{ borderRadius: "var(--radius-md)", color: "var(--text-secondary)" }}
                    >
                      <KeyRound className="h-4 w-4" strokeWidth={1.5} />
                      <span>API keys</span>
                    </Link>
                    <Link
                      to="/dashboard/settings"
                      className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--bg-hover)]"
                      style={{ borderRadius: "var(--radius-md)", color: "var(--text-secondary)" }}
                    >
                      <Settings className="h-4 w-4" strokeWidth={1.5} />
                      <span>Settings</span>
                    </Link>
                    <div className="mt-1 pt-1" style={{ borderTop: "1px solid var(--border-hairline)" }}>
                      <button
                        type="button"
                        onClick={async () => {
                          setUserMenuOpen(false);
                          navigate("/", { replace: true });
                          await logout();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-[var(--bg-hover)]"
                        style={{ borderRadius: "var(--radius-md)", color: "var(--status-err)" }}
                      >
                        <LogOut className="h-4 w-4" strokeWidth={1.5} />
                        <span>Sign out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="btn-secondary px-3 py-1.5 text-sm whitespace-nowrap"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="btn-primary px-3 py-1.5 text-sm whitespace-nowrap"
                >
                  Create account
                </Link>
              </div>
            )}
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6">
          {children}
        </main>
      </div>

      {/* Keyboard Shortcuts Dialog */}
      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShortcutsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard shortcuts"
        >
          <div
            className="w-full max-w-sm p-4 space-y-3"
            style={{
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-strong)",
              borderRadius: "var(--radius-lg)",
              boxShadow: "var(--shadow-popover)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2" style={{ borderBottom: "1px solid var(--border-hairline)" }}>
              <span className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                Keyboard shortcuts
              </span>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="btn-ghost p-1"
                aria-label="Close"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {[
                ["Focus search", "/"],
                ["Go to Home", "g h"],
                ["Go to Playground", "g p"],
                ["Go to Models", "g m"],
                ["Go to Docs", "g d"],
                ...(user
                  ? [
                      ["Go to Overview", "g o"],
                      ["Go to API keys", "g k"],
                      ["Go to Settings", "g s"],
                    ]
                  : []),
                ["Toggle shortcuts", "?"],
              ].map(([label, keys]) => (
                <div key={label} className="flex items-center justify-between">
                  <span style={{ color: "var(--text-secondary)" }}>{label}</span>
                  <span className="kbd-hint">{keys}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
