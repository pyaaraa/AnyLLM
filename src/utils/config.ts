import fs from "fs";
import path from "path";
import type { Context } from "hono";
import yaml from "yaml";
import type { AnyLLMConfig } from "../types/config.js";
import type { ContextEnv } from "../types/hono.js";
let configCache: AnyLLMConfig | null = null;
let configCacheRaw: string | null = null;
const applyEnvironmentOverrides = (config: AnyLLMConfig): AnyLLMConfig => {
    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (openaiApiKey && config.providers.openai) {
        config.providers.openai.api_key = openaiApiKey;
    }
    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (geminiApiKey) {
        if (!openaiApiKey && !config.providers.openai?.api_key) {
            delete config.providers.openai;
            delete config.models["openai/gpt-4o-mini"];
        }
        config.providers.google = {
            type: "openai",
            base_url: "https://generativelanguage.googleapis.com/v1beta/openai/",
            api_key: geminiApiKey,
        };
        config.models["google/gemini-3.5-flash-lite"] = {
            name: "Gemini 3.5 Flash Lite",
            description: "Google Gemini model via Google AI Studio.",
            providers: [{ provider: "google", model: "gemini-3.5-flash-lite" }],
        };
    }
    const groqApiKey = process.env.GROQ_API_KEY;
    if (groqApiKey) {
        config.providers.groq = {
            type: "openai",
            base_url: "https://api.groq.com/openai/v1",
            api_key: groqApiKey,
        };
        config.models["groq/llama-3.3-70b-versatile"] = {
            name: "Llama 3.3 70B (Groq Free Tier)",
            description: "Fast open-weights model via Groq free tier.",
            providers: [{ provider: "groq", model: "llama-3.3-70b-versatile" }],
        };
    }
    const databaseUrl = process.env.DATABASE_URL;
    const authSecret = process.env.BETTER_AUTH_SECRET;
    if (databaseUrl && authSecret) {
        const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
        const baseUrl =
            process.env.BETTER_AUTH_URL ??
            (vercelHost ? `https://${vercelHost}` : `http://${config.server.host}:${config.server.port}`);
        const trustedOrigins = Array.from(new Set([
            baseUrl,
            ...(baseUrl.includes("127.0.0.1") ? [baseUrl.replace("127.0.0.1", "localhost")] : []),
            ...(baseUrl.includes("localhost") ? [baseUrl.replace("localhost", "127.0.0.1")] : []),
            ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
        ]));
        const googleClientId = process.env.GOOGLE_CLIENT_ID;
        const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
        config.auth = {
            enabled: true,
            database_url: databaseUrl,
            better_auth: {
                secret: authSecret,
                url: baseUrl,
                trusted_origins: trustedOrigins,
                social_providers: googleClientId && googleClientSecret
                    ? { google: { clientId: googleClientId, clientSecret: googleClientSecret } }
                    : undefined,
            },
            email: {
                resend: { api_key: process.env.RESEND_API_KEY ?? "" },
                from_email: process.env.EMAIL_FROM ?? "",
                reply_to_email: process.env.EMAIL_REPLY_TO ?? "",
            },
        };
    }
    return config;
};
export const loadConfigFromCloudflareKV = async (c: Context<ContextEnv>): Promise<void> => {
    if (!c.env?.ANYLLM_CONFIG_KV || !c.env?.ANYLLM_CONFIG_KV_KEY) {
        return;
    }
    const configFromKV = await c.env.ANYLLM_CONFIG_KV.get(c.env.ANYLLM_CONFIG_KV_KEY);
    if (configFromKV && configFromKV !== configCacheRaw) {
        configCacheRaw = configFromKV;
        configCache = applyEnvironmentOverrides(JSON.parse(configFromKV) as AnyLLMConfig);
    }
};
export const getConfig = (c?: Context<ContextEnv>): AnyLLMConfig => {
    if (configCache) {
        return configCache;
    }
    const configFromEnv = c?.env?.ANYLLM_CONFIG ?? process.env.ANYLLM_CONFIG;
    if (configFromEnv) {
        console.log("Loading config from env...");
        configCache = applyEnvironmentOverrides(yaml.parse(Buffer.from(configFromEnv, "base64").toString("utf8")) as AnyLLMConfig);
        return configCache;
    }
    if (process.argv.length >= 3 && fs.existsSync(process.argv[2])) {
        console.log(`Loading config from file "${process.argv[2]}"...`);
        configCache = applyEnvironmentOverrides(yaml.parse(fs.readFileSync(process.argv[2], "utf8")) as AnyLLMConfig);
        return configCache;
    }
    const candidates = [
        path.resolve(process.cwd(), "config/config.yaml"),
        path.resolve(process.cwd(), "config/config.default.example.yaml"),
        new URL("../../config/config.default.example.yaml", import.meta.url).pathname,
    ];
    for (const candidate of candidates) {
        if (fs.existsSync(candidate)) {
            console.log(`Loading config from "${candidate}"...`);
            configCache = applyEnvironmentOverrides(yaml.parse(fs.readFileSync(candidate, "utf8")) as AnyLLMConfig);
            return configCache;
        }
    }
    console.log("Loading inline fallback config...");
    configCache = applyEnvironmentOverrides({
        server: { host: "0.0.0.0", port: 3000, logging: "prod" },
        auth: { enabled: false },
        responses_store: { type: "in_memory" },
        access_keys: [],
        providers: {},
        models: {},
    } as AnyLLMConfig);
    return configCache;
};
