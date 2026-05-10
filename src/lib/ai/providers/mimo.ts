import { getMimoConfig } from "@/lib/ai/config";

type AnthropicMessage = {
  role: "user" | "assistant";
  content: string;
};

type MimoGenerateInput = {
  system: string;
  messages: AnthropicMessage[];
  maxTokens?: number;
};

type MimoResponse = {
  content?: Array<{ type?: string; text?: string }>;
  error?: { message?: string };
};

function getMessagesUrl(baseUrl: string) {
  const trimmed = baseUrl.replace(/\/+$/, "");
  return trimmed.endsWith("/v1/messages") ? trimmed : `${trimmed}/v1/messages`;
}

export async function callMimoAnthropic(input: MimoGenerateInput) {
  const config = getMimoConfig();
  const response = await fetch(getMessagesUrl(config.baseUrl), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: input.maxTokens ?? config.maxTokens,
      system: input.system,
      messages: input.messages,
    }),
  });

  const payload = (await response.json().catch(() => null)) as MimoResponse | null;
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? `MiMo request failed with ${response.status}`);
  }

  const text = payload?.content
    ?.map((item) => item.text)
    .filter((item): item is string => Boolean(item))
    .join("\n")
    .trim();

  if (!text) {
    throw new Error("MiMo response did not include text content.");
  }

  return {
    text,
    model: config.model,
    provider: config.provider,
  };
}
