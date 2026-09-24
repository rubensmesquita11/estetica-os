// Webhook da Evolution API: cada mensagem do WhatsApp chega aqui.
// URL por empresa: /api/whatsapp/webhook?token=<webhook_token>
import { after, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { extrairMensagem } from "@/lib/whatsapp/evolution";
import { processarRecebida, responderComDebounce } from "@/lib/sdr/engine";
import type { WhatsappConnection } from "@/lib/types";

// Espera de digitação (8s) + chamada à IA + envio cabem folgados em 60s.
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) return Response.json({ error: "token ausente" }, { status: 401 });

  const db = createAdminClient();
  const { data: conn } = await db.from("whatsapp_connections").select("*").eq("webhook_token", token).maybeSingle();
  if (!conn) return Response.json({ error: "token inválido" }, { status: 401 });

  const msg = extrairMensagem(await request.json().catch(() => null));
  if (!msg) return Response.json({ ok: true, ignorado: true });

  const r = await processarRecebida(db, conn as WhatsappConnection, msg);

  // Responde 200 na hora (a Evolution não fica esperando) e a IA trabalha depois.
  if (r.responder) {
    after(async () => {
      try {
        await responderComDebounce(db, r.orgId, r.leadId, r.mensagemId);
      } catch (e) {
        console.error("[webhook] falha ao responder lead", r.leadId, e);
      }
    });
  }
  return Response.json({ ok: true });
}
