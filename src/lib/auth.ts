// Helpers de autenticação para o SERVIDOR.
// Retornam o usuário logado junto do seu perfil e organização.
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export async function getSessionUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

// Perfil completo (com organization_id e cargo). null se não logado / sem perfil.
export async function getProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return (data as Profile) ?? null;
}

// Garante usuário logado com empresa; devolve o organization_id.
export async function exigirOrgId(): Promise<string> {
  const profile = await getProfile();
  if (!profile?.organization_id) redirect("/login");
  return profile.organization_id;
}
