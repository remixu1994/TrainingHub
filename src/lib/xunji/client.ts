const BASE_URL = "https://trains.xunjiapp.cn";
const EXPORT_PATH = "/api_trains_for_llm";
const UPSERT_PATH = "/api_upsert_trains_for_llm";

export class XunjiApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "XunjiApiError";
  }
}

export function getXunjiApiStatus() {
  const configured = Boolean(process.env.XUNJI_API_KEY);
  return {
    configured,
    apiKeyEnv: "XUNJI_API_KEY",
    missing: configured ? [] : ["XUNJI_API_KEY"],
    baseUrl: BASE_URL,
  };
}

function getApiKey() {
  const key = process.env.XUNJI_API_KEY;
  if (!key) {
    throw new XunjiApiError("Xunji API is not configured. Missing: XUNJI_API_KEY");
  }
  return key;
}

async function requestXunji(path: string, payload: unknown) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      "Accept-Encoding": "gzip",
    },
    body: JSON.stringify(payload),
  });

  const text = await response.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new XunjiApiError(`Xunji API returned invalid JSON: ${text.slice(0, 160)}`);
  }

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && ("error" in data || "message" in data)
        ? String((data as { error?: unknown; message?: unknown }).error ?? (data as { message?: unknown }).message)
        : `HTTP ${response.status}`;
    throw new XunjiApiError(message);
  }

  if (
    typeof data !== "object" ||
    data === null ||
    (data as { success?: unknown }).success !== true ||
    !Array.isArray((data as { res?: unknown }).res)
  ) {
    const message =
      typeof data === "object" && data !== null && ("error" in data || "message" in data)
        ? String((data as { error?: unknown; message?: unknown }).error ?? (data as { message?: unknown }).message)
        : "Xunji API returned an unsuccessful result";
    throw new XunjiApiError(message);
  }

  const res = (data as { res: unknown[] }).res;
  if (!res.every((item) => typeof item === "string")) {
    throw new XunjiApiError("Xunji API response field res must be an array of strings.");
  }

  return res as string[];
}

export async function fetchXunjiDay(datestr: string) {
  return requestXunji(EXPORT_PATH, { datestr });
}

export async function upsertXunjiLines(res: string[]) {
  return requestXunji(UPSERT_PATH, { res });
}
