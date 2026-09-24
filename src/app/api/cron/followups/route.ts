// Cron de follow-up: a Vercel chama esta rota no horário do vercel.json.
// Protegida por CRON_SECRET (a Vercel envia "Authorization: Bearer <CRON_SECRET>").
import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { rodarFollowups } from "@/lib/sdr/engine";

export const maxDuration = 300;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "não autorizado" }, { status: 401 });
  }
  const resultado = await rodarFollowups(createAdminClient());
  return Response.json(resultado);
}
