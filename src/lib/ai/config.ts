import { prisma } from "@/lib/db";

export type MimoConfig = {
  provider: "mimo";
  baseUrl: string;
  model: string;
  apiKey: string;
  apiKeyEnv: "MIMO_API_KEY";
  maxTokens: number;
};

export function normalizeMimoModel(model: string) {
  return model.trim().toLowerCase();
}

export function getMimoConfigStatus() {
  const missing: string[] = [];
  if (!process.env.MIMO_API_KEY) missing.push("MIMO_API_KEY");
  if (!process.env.MIMO_BASE_URL) missing.push("MIMO_BASE_URL");
  if (!process.env.MIMO_MODEL) missing.push("MIMO_MODEL");
  const model = process.env.MIMO_MODEL ? normalizeMimoModel(process.env.MIMO_MODEL) : null;

  return {
    configured: missing.length === 0,
    provider: "mimo",
    baseUrl: process.env.MIMO_BASE_URL ?? null,
    model,
    apiKeyEnv: "MIMO_API_KEY",
    missing,
  };
}

export function getMimoConfig(): MimoConfig {
  const status = getMimoConfigStatus();
  if (!status.configured) {
    throw new Error(`AI coach is not configured. Missing: ${status.missing.join(", ")}`);
  }

  return {
    provider: "mimo",
    baseUrl: process.env.MIMO_BASE_URL!,
    model: normalizeMimoModel(process.env.MIMO_MODEL!),
    apiKey: process.env.MIMO_API_KEY!,
    apiKeyEnv: "MIMO_API_KEY",
    maxTokens: Number(process.env.MIMO_MAX_TOKENS ?? "4096"),
  };
}

export async function syncMimoProviderConfig() {
  const status = getMimoConfigStatus();
  if (!status.configured) {
    return null;
  }

  return prisma.aiProviderConfig.upsert({
    where: { provider: "mimo" },
    update: {
      baseUrl: status.baseUrl!,
      model: status.model!,
      apiKeyEnv: "MIMO_API_KEY",
      isEnabled: true,
    },
    create: {
      provider: "mimo",
      baseUrl: status.baseUrl!,
      model: status.model!,
      apiKeyEnv: "MIMO_API_KEY",
      isEnabled: true,
    },
  });
}
