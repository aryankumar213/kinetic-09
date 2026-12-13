import crypto from "crypto";

export const DEFAULT_USD_TO_INR_RATE = 85;

function cleanEnv(val?: string): string {
  return (val ?? "").trim().replace(/^["']|["']$/g, "");
}

export function isRazorpayConfigured(): boolean {
  const keyId = cleanEnv(process.env.RAZORPAY_KEY_ID);
  const keySecret = cleanEnv(process.env.RAZORPAY_KEY_SECRET);
  return Boolean(keyId && keySecret && keyId.startsWith("rzp_"));
}

export function getRazorpayKeyMode(): "test" | "live" | "none" {
  const keyId = cleanEnv(process.env.RAZORPAY_KEY_ID);
  if (keyId.startsWith("rzp_test_")) return "test";
  if (keyId.startsWith("rzp_live_")) return "live";
  return "none";
}

export function getRazorpayKeyId(): string | null {
  return cleanEnv(process.env.RAZORPAY_KEY_ID) || null;
}

export function usdCentsToInrPaise(
  usdCents: number,
  rate = DEFAULT_USD_TO_INR_RATE
): number {
  return Math.max(100, Math.round(usdCents * rate));
}

export function formatInrFromUsdCents(
  usdCents: number,
  rate = DEFAULT_USD_TO_INR_RATE
): string {
  const inrRupees = Math.round((usdCents / 100) * rate);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(inrRupees);
}

export async function createRazorpayOrder(params: {
  amountSubunits: number;
  currency: "INR" | "USD";
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; amount: number; currency: string }> {
  const keyId = cleanEnv(process.env.RAZORPAY_KEY_ID);
  const keySecret = cleanEnv(process.env.RAZORPAY_KEY_SECRET);
  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials are not configured.");
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amountSubunits,
      currency: params.currency,
      receipt: params.receipt,
      notes: params.notes ?? {},
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    let detail = errText;
    try {
      const parsed = JSON.parse(errText) as {
        error?: { description?: string; reason?: string; code?: string };
      };
      if (parsed.error?.description) {
        detail = parsed.error.description;
      }
    } catch {
      // keep raw text
    }
    throw new Error(`Razorpay API error (${res.status}): ${detail}`);
  }

  return (await res.json()) as { id: string; amount: number; currency: string };
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  secret?: string;
}): boolean {
  const secret = params.secret ?? process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!secret) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(params.razorpaySignature.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret?: string;
}): boolean {
  const secret =
    params.webhookSecret ?? process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(params.rawBody)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(params.signature.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
