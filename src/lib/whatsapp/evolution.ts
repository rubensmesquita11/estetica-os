// Integração com a Evolution API (WhatsApp não-oficial, self-hosted e barata).
// Docs: https://doc.evolution-api.com — trocar pela API oficial da Meta depois
// só exige reescrever este arquivo (enviarTexto + extrairMensagem).
import type { WhatsappConnection } from "@/lib/types";

export async function enviarTexto(
  conn: WhatsappConnection,
  telefone: string,
  texto: string,
): Promise<{ id: string | null }> {
  if (!conn.api_url || !conn.api_key || !conn.instance) {
    throw new Error("WhatsApp não configurado.");
  }
  const url = `${conn.api_url.replace(/\/$/, "")}/message/sendText/${encodeURIComponent(conn.instance)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: conn.api_key },
    // "delay" simula digitação — deixa a conversa mais humana e reduz risco de bloqueio.
    body: JSON.stringify({ number: telefone, text: texto, delay: 1200 }),
  });
  if (!res.ok) {
    throw new Error(`Evolution API ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as { key?: { id?: string } };
  return { id: data.key?.id ?? null };
}

export interface MensagemRecebida {
  telefone: string;
  nome: string | null;
  texto: string;
  whatsappId: string | null;
  fromMe: boolean;
}

// Extrai uma mensagem de texto do evento "messages.upsert" da Evolution API.
// Retorna null para tudo que não interessa (grupos, status, mídia sem legenda...).
export function extrairMensagem(payload: unknown): MensagemRecebida | null {
  const p = payload as {
    event?: string;
    data?: {
      key?: { remoteJid?: string; remoteJidAlt?: string; senderPn?: string; fromMe?: boolean; id?: string };
      pushName?: string;
      message?: {
        conversation?: string;
        extendedTextMessage?: { text?: string };
        imageMessage?: { caption?: string };
        videoMessage?: { caption?: string };
      };
    };
  };
  const evento = (p.event ?? "").toLowerCase().replace("_", ".");
  if (evento !== "messages.upsert" || !p.data?.key) return null;

  const { key, message, pushName } = p.data;
  let jid = key.remoteJid ?? "";
  // Contas novas do WhatsApp usam @lid (ID oculto); o número real vem em outro campo.
  if (jid.endsWith("@lid")) jid = key.remoteJidAlt ?? key.senderPn ?? "";
  if (!jid.endsWith("@s.whatsapp.net")) return null; // ignora grupos, status e broadcast

  const texto =
    message?.conversation ??
    message?.extendedTextMessage?.text ??
    message?.imageMessage?.caption ??
    message?.videoMessage?.caption ??
    "";
  if (!texto.trim()) return null;

  return {
    telefone: jid.split("@")[0],
    nome: key.fromMe ? null : (pushName ?? null),
    texto: texto.trim(),
    whatsappId: key.id ?? null,
    fromMe: !!key.fromMe,
  };
}

// Aponta o webhook da instância para o nosso endpoint (Evolution API v2).
export async function configurarWebhook(conn: WhatsappConnection, webhookUrl: string) {
  if (!conn.api_url || !conn.api_key || !conn.instance) throw new Error("WhatsApp não configurado.");
  const url = `${conn.api_url.replace(/\/$/, "")}/webhook/set/${encodeURIComponent(conn.instance)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: conn.api_key },
    body: JSON.stringify({
      webhook: { enabled: true, url: webhookUrl, byEvents: false, base64: false, events: ["MESSAGES_UPSERT"] },
    }),
  });
  if (!res.ok) throw new Error(`Evolution API ${res.status}: ${await res.text()}`);
}
