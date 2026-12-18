import fs from "fs";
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
        const baseUrl = process.env.BETTER_AUTH_URL ?? `http://${config.server.host}:${config.server.port}`;
        const googleClientId = process.env.GOOGLE_CLIENT_ID;
        const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
        config.auth = {
            enabled: true,
            database_url: databaseUrl,
            better_auth: {
                secret: authSecret,
                url: baseUrl,
                trusted_origins: [baseUrl],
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
    if (!c.env.ANYLLM_CONFIG_KV || !c.env.ANYLLM_CONFIG_KV_KEY) {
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
    const configFromEnv = c?.env.ANYLLM_CONFIG ?? process.env.ANYLLM_CONFIG;
    if (configFromEnv) {
        console.log("Loading config from env...");
        configCache = applyEnvironmentOverrides(yaml.parse(Buffer.from(configFromEnv, "base64").toString("utf8")) as AnyLLMConfig);
        return configCache;
    }
    if (process.argv.length < 3) {
        console.log("Loading default config...");
        configCache = applyEnvironmentOverrides(yaml.parse(fs.readFileSync(new URL("../../config/config.default.example.yaml", import.meta.url)
            .pathname, "utf8")) as AnyLLMConfig);
        return configCache;
    }
    console.log(`Loading config from file "${process.argv[2]}"...`);
    configCache = applyEnvironmentOverrides(yaml.parse(fs.readFileSync(process.argv[2], "utf8")) as AnyLLMConfig);
    return configCache;
};
