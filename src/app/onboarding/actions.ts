"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export type OnboardingState = { error?: string } | undefined;

// Cria a empresa, o perfil do dono, o agente SDR e a conexão de WhatsApp (vazia).
// Usa o cliente admin (service_role) porque, neste instante, o usuário ainda
// não tem organization_id — então o RLS normal bloquearia a inserção.
export async function criarEmpresa(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const val = (k: string) => String(formData.get(k) || "").trim();
  const nomeEmpresa = val("nome_empresa");
  const seuNome = val("seu_nome");
  const oferta = val("oferta");
  if (!nomeEmpresa || !seuNome || !oferta)
    return { error: "Preencha o nome da empresa, o seu nome e o que você vende." };

  const admin = createAdminClient();

  // Já existe perfil? Então o onboarding já foi feito.
  const { data: perfilExistente } = await admin
    .from("profiles")
    .select("organization_id")
    .eq("id", user.id)
    .maybeSingle();
  if (perfilExistente?.organization_id) redirect("/app/dashboard");

  const { data: org, error: orgErr } = await admin
    .from("organizations")
    .insert({ nome: nomeEmpresa, site: val("site") || null })
    .select()
    .single();
  if (orgErr || !org) return { error: "Erro ao criar a empresa: " + orgErr?.message };

  const { error: profErr } = await admin.from("profiles").upsert({
    id: user.id,
    organization_id: org.id,
    nome: seuNome,
    email: user.email,
    cargo: "admin",
  });
  if (profErr) return { error: "Erro ao criar seu perfil: " + profErr.message };

  // Agente já nasce com o essencial: a IA funciona no Simulador desde o 1º minuto.
  await admin.from("agents").insert({
    organization_id: org.id,
    oferta,
    publico_ideal: val("publico_ideal") || null,
  });
  await admin.from("whatsapp_connections").insert({ organization_id: org.id });

  revalidatePath("/", "layout");
  redirect("/app/agente?novo=1");
}
