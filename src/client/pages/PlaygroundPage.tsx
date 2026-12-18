// SPDX-License-Identifier: MIT
// Copyright (c) 2025 AnyLLM

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Copy,
  Download,
  Send,
  Settings,
  SlidersHorizontal,
  StopCircle,
  Trash2,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { fetchModels, streamChatCompletion, apiGetUsage } from "../api";
import { useAuth } from "../context/AuthContext";
import { ChatMessage, Model } from "../types";

interface PlaygroundPageProps {
  models?: Model[];
  selectedModelId?: string;
  onSelectModel?: (id: string) => void;
  onOpenAuth?: (tab?: "signin" | "signup") => void;
  onOpenSettings?: () => void;
}

const FREE_TOKEN_LIMIT = 2000;

export const PlaygroundPage: React.FC<PlaygroundPageProps> = ({
  models: propModels,
  selectedModelId: propSelectedModelId,
  onSelectModel,
  onOpenSettings,
}) => {
  const [searchParams] = useSearchParams();
  const modelQueryParam = searchParams.get("model");
  const { user, isDemo, refreshUser } = useAuth();

  const [internalModels, setInternalModels] = useState<Model[]>(propModels || []);
  const models = (propModels && propModels.length > 0 ? propModels : internalModels).filter(
    (m) => m.id !== "*"
  );

  const [currentModelId, setCurrentModelId] = useState<string>(
    modelQueryParam || propSelectedModelId || "google/gemini-3.5-flash-lite"
  );

  const activeModelId = propSelectedModelId || currentModelId;

  const handleSelectModel = (id: string) => {
    setCurrentModelId(id);
    if (onSelectModel) {
      onSelectModel(id);
    }
  };

  useEffect(() => {
    if (!propModels || propModels.length === 0) {
      fetchModels()
        .then((data) => {
          setInternalModels(data);
          if (!modelQueryParam && !propSelectedModelId && data.length > 0) {
            const first = data.find((m) => m.id !== "*");
            if (first) setCurrentModelId(first.id);
          }
        })
        .catch(console.error);
    }
  }, [propModels]);

  useEffect(() => {
    if (modelQueryParam) {
      setCurrentModelId(modelQueryParam);
      if (onSelectModel) onSelectModel(modelQueryParam);
    }
  }, [modelQueryParam]);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "msg_welcome",
      role: "assistant",
      content:
        "Select a model above, adjust parameters if needed, and send a prompt to test /v1/chat/completions.",
      timestamp: Date.now(),
      model: activeModelId,
    },
  ]);
  const [input, setInput] = useState("");
  const [systemPrompt, setSystemPrompt] = useState(
    "You are a concise, precise assistant running via AnyLLM."
  );
  const [showSystemPrompt, setShowSystemPrompt] = useState(false);
  const [showParameters, setShowParameters] = useState(false);
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(2048);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [usageTokens, setUsageTokens] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<boolean>(false);

  const tokensUsed = user?.tokensUsed ?? usageTokens;
  const isQuotaExceeded =
    limitReached || Boolean(user && !isDemo && tokensUsed >= FREE_TOKEN_LIMIT);

  useEffect(() => {
    if (!user) {
      setUsageTokens(0);
      return;
    }
    apiGetUsage()
      .then((d) => setUsageTokens(d.totalTokens || 0))
      .catch(() => {});
  }, [user, messages.length]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const clearChat = () => {
    setMessages([]);
  };

  const exportChat = () => {
    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(JSON.stringify(messages, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `anyllm-chat-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userText = input.trim();
    setInput("");
    abortControllerRef.current = false;

    const userMessage: ChatMessage = {
      id: `usr_${Date.now()}`,
      role: "user",
      content: userText,
      timestamp: Date.now(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);

    const assistantId = `ast_${Date.now()}`;
    const assistantMessage: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      timestamp: Date.now(),
      model: activeModelId,
    };
    setMessages([...newMessages, assistantMessage]);
    setIsLoading(true);

    try {
      const apiMessages: Array<{ role: string; content: string }> = [];
      if (systemPrompt.trim()) {
        apiMessages.push({ role: "system", content: systemPrompt.trim() });
      }
      newMessages.forEach((m) => {
        apiMessages.push({ role: m.role, content: m.content });
      });

      const { fullText, latencyMs } = await streamChatCompletion({
        model: activeModelId,
        messages: apiMessages,
        temperature,
        maxTokens,
        onChunk: (chunk) => {
          if (abortControllerRef.current) return;
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantId ? { ...msg, content: chunk } : msg
            )
          );
        },
      });

      const words = fullText.trim().split(/\s+/).length;
      const estimatedTokens = Math.round(words * 1.3);

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantId
            ? {
                ...msg,
                content: fullText,
                latencyMs,
                tokenCount: estimatedTokens,
              }
            : msg
        )
      );

      await refreshUser();
    } catch (err: any) {
      const rawErrMsg = err.message || "Failed to generate completion";
      if (
        rawErrMsg.includes("Free usage limit reached") ||
        rawErrMsg.includes("payment_required")
      ) {
        setLimitReached(true);
      }
      const errorContent =
        rawErrMsg.includes("Free usage limit reached") ||
        rawErrMsg.includes("payment_required")
          ? `Payment required — free token limit reached.\n\n${rawErrMsg}`
          : `Request failed: ${rawErrMsg}\n\nVerify GEMINI_API_KEY in the server environment or add a BYOK key in Settings.`;

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantId
            ? {
                ...msg,
                content: errorContent,
              }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const promptSuggestions = [
    "Write a Fibonacci function in Rust",
    "Summarize HTTP SSE streaming in 3 bullets",
    "Compare API gateway vs reverse proxy",
    "Draft a concise healthcheck endpoint spec",
  ];

  return (
    <div className="surface flex flex-col h-[calc(100vh-6.5rem)] overflow-hidden">
      {/* Top Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between px-4 py-2.5 gap-3"
        style={{
          backgroundColor: "var(--bg-subtle)",
          borderBottom: "1px solid var(--border-hairline)",
        }}
      >
        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              value={activeModelId}
              onChange={(e) => handleSelectModel(e.target.value)}
              aria-label="Select model"
              className="input-control appearance-none pl-3 pr-8 py-1.5 text-xs font-mono font-medium cursor-pointer"
            >
              {models.length > 0 ? (
                models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name ? `${m.name} (${m.id})` : m.id}
                  </option>
                ))
              ) : (
                <option value={activeModelId}>{activeModelId}</option>
              )}
            </select>
            <ChevronDown
              className="h-3.5 w-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: "var(--text-muted)" } as any}
              strokeWidth={1.5}
            />
          </div>

          <button
            type="button"
            onClick={() => setShowSystemPrompt(!showSystemPrompt)}
            className="px-2.5 py-1.5 text-xs font-medium transition-colors"
            style={{
              borderRadius: "var(--radius-md)",
              backgroundColor: showSystemPrompt ? "var(--accent-subtle)" : "var(--bg-surface)",
              color: showSystemPrompt ? "var(--accent-text)" : "var(--text-secondary)",
              border: showSystemPrompt
                ? "1px solid var(--accent)"
                : "1px solid var(--border-hairline)",
            }}
          >
            System prompt
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowParameters(!showParameters)}
            className="px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            style={{
              borderRadius: "var(--radius-md)",
              backgroundColor: showParameters ? "var(--accent-subtle)" : "var(--bg-surface)",
              color: showParameters ? "var(--accent-text)" : "var(--text-secondary)",
              border: showParameters
                ? "1px solid var(--accent)"
                : "1px solid var(--border-hairline)",
            }}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Parameters</span>
          </button>

          <button
            type="button"
            onClick={clearChat}
            disabled={messages.length === 0}
            className="btn-secondary p-1.5"
            title="Clear chat"
            aria-label="Clear chat"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={exportChat}
            disabled={messages.length === 0}
            className="btn-secondary p-1.5"
            title="Export JSON"
            aria-label="Export JSON"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Quota Banner */}
      {isQuotaExceeded && (
        <div
          className="mx-4 mt-3 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
          style={{
            backgroundColor: "var(--status-warn-bg)",
            border: "1px solid var(--status-warn-border)",
            color: "var(--status-warn)",
            borderRadius: "var(--radius-md)",
          }}
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>
              <strong>Free usage limit reached ({FREE_TOKEN_LIMIT.toLocaleString()} tokens).</strong>{" "}
              Upgrade to continue or configure your own BYOK key in Settings.
            </span>
          </span>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="btn-secondary px-2.5 py-1 text-xs shrink-0"
            >
              <Settings className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Add BYOK key</span>
            </button>
          )}
        </div>
      )}

      {/* System Prompt */}
      {showSystemPrompt && (
        <div
          className="px-4 py-2.5 flex items-center gap-3 text-xs"
          style={{
            backgroundColor: "var(--bg-subtle)",
            borderBottom: "1px solid var(--border-hairline)",
          }}
        >
          <label htmlFor="pg-system-prompt" className="font-medium shrink-0" style={{ color: "var(--text-secondary)" }}>
            System
          </label>
          <input
            id="pg-system-prompt"
            type="text"
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            placeholder="System instructions..."
            className="input-control flex-1 px-3 py-1.5 text-xs"
          />
        </div>
      )}

      {/* Messages + Parameters */}
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex flex-col max-w-3xl ${isUser ? "ml-auto items-end" : "mr-auto items-start"}`}
              >
                <div
                  className="px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap"
                  style={{
                    borderRadius: "var(--radius-lg)",
                    backgroundColor: isUser ? "var(--accent)" : "var(--bg-subtle)",
                    color: isUser ? "var(--accent-fg)" : "var(--text-primary)",
                    border: isUser ? "1px solid var(--accent)" : "1px solid var(--border-hairline)",
                  }}
                >
                  {msg.content || (isLoading && !isUser ? "..." : "")}
                </div>

                <div className="flex items-center gap-2 mt-1 px-1 text-[11px] font-mono tabular-nums" style={{ color: "var(--text-muted)" }}>
                  <span>
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  {msg.latencyMs ? <span>· {msg.latencyMs}ms</span> : null}
                  {msg.tokenCount ? <span>· ~{msg.tokenCount} tok</span> : null}
                  {msg.model && !isUser && <span>· {msg.model}</span>}
                  {msg.content && (
                    <button
                      type="button"
                      onClick={() => copyText(msg.content, msg.id)}
                      className="btn-ghost p-0.5"
                      aria-label="Copy message"
                    >
                      {copiedId === msg.id ? (
                        <Check className="h-3 w-3" style={{ color: "var(--status-ok)" } as any} strokeWidth={1.5} />
                      ) : (
                        <Copy className="h-3 w-3" strokeWidth={1.5} />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {showParameters && (
          <aside
            className="w-64 p-4 space-y-5 text-xs overflow-y-auto shrink-0"
            style={{
              backgroundColor: "var(--bg-subtle)",
              borderLeft: "1px solid var(--border-hairline)",
            }}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="pg-temp" className="font-medium" style={{ color: "var(--text-primary)" }}>
                  Temperature
                </label>
                <span className="font-mono tabular-nums" style={{ color: "var(--text-secondary)" }}>
                  {temperature}
                </span>
              </div>
              <input
                id="pg-temp"
                type="range"
                min="0"
                max="2"
                step="0.05"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="pg-max-tokens" className="font-medium" style={{ color: "var(--text-primary)" }}>
                  Max tokens
                </label>
                <span className="font-mono tabular-nums" style={{ color: "var(--text-secondary)" }}>
                  {maxTokens}
                </span>
              </div>
              <input
                id="pg-max-tokens"
                type="range"
                min="256"
                max="8192"
                step="256"
                value={maxTokens}
                onChange={(e) => setMaxTokens(parseInt(e.target.value, 10))}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="pt-3 space-y-1" style={{ borderTop: "1px solid var(--border-hairline)" }}>
              <div className="font-medium" style={{ color: "var(--text-primary)" }}>
                Route
              </div>
              <p style={{ color: "var(--text-muted)" }}>
                Forwards to the configured provider in <code className="code-inline">config/config.yaml</code>.
              </p>
            </div>
          </aside>
        )}
      </div>

      {/* Prompt Suggestions */}
      {messages.length <= 1 && (
        <div
          className="px-4 py-2 flex items-center gap-1.5 overflow-x-auto"
          style={{
            backgroundColor: "var(--bg-subtle)",
            borderTop: "1px solid var(--border-hairline)",
          }}
        >
          <span className="text-[11px] shrink-0 mr-1" style={{ color: "var(--text-muted)" }}>
            Examples:
          </span>
          {promptSuggestions.map((prompt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setInput(prompt)}
              className="btn-secondary px-2.5 py-1 text-xs whitespace-nowrap"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <div
        className="p-3"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderTop: "1px solid var(--border-hairline)",
        }}
      >
        <div className="input-control flex items-end gap-2 p-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Write a prompt... (Enter to send, Shift+Enter for newline)"
            rows={2}
            className="w-full resize-none bg-transparent px-2 py-1.5 text-sm focus:outline-none"
            style={{ color: "var(--text-primary)" }}
          />
          {isLoading ? (
            <button
              type="button"
              onClick={() => {
                abortControllerRef.current = true;
                setIsLoading(false);
              }}
              className="btn-secondary p-2 shrink-0"
              title="Stop generation"
              aria-label="Stop generation"
            >
              <StopCircle className="h-4 w-4" strokeWidth={1.5} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSend}
              disabled={!input.trim()}
              className="btn-primary p-2 shrink-0"
              title="Send message"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" strokeWidth={1.5} />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between text-xs mt-2 px-1" style={{ color: "var(--text-muted)" }}>
          <span>
            Endpoint: <code className="code-inline">/v1/chat/completions</code>
            {user && !isDemo && (
              <span className="ml-2 font-mono tabular-nums">
                · {tokensUsed.toLocaleString()} / {FREE_TOKEN_LIMIT.toLocaleString()} tokens used
              </span>
            )}
          </span>
          <span>SSE streaming enabled</span>
        </div>
      </div>
    </div>
  );
};
