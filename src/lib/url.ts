import { headers } from "next/headers";

// URL pública do webhook de uma empresa (usa NEXT_PUBLIC_APP_URL se definida).
export async function urlDoWebhook(token: string) {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const base = process.env.NEXT_PUBLIC_APP_URL ?? `${proto}://${host}`;
  return `${base.replace(/\/$/, "")}/api/whatsapp/webhook?token=${token}`;
}
