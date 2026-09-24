// Tipos e rótulos do domínio — usados em todo o app para manter consistência.

export type Cargo = "admin" | "vendedor";

export const CARGO_LABEL: Record<Cargo, string> = {
  admin: "Administrador",
  vendedor: "Vendedor",
};

export interface Organization {
  id: string;
  nome: string;
  site: string | null;
  plano: string;
}

export interface Profile {
  id: string;
  organization_id: string | null;
  nome: string | null;
  email: string | null;
  cargo: Cargo;
}

export type Objetivo = "agendar_reuniao" | "enviar_link" | "transferir_vendedor";

export const OBJETIVO_LABEL: Record<Objetivo, string> = {
  agendar_reuniao: "Agendar reunião / avaliação",
  enviar_link: "Enviar link (compra, agenda, proposta)",
  transferir_vendedor: "Qualificar e passar para um vendedor",
};

export interface Agent {
  id: string;
  organization_id: string;
  nome_agente: string;
  descricao_empresa: string | null;
  oferta: string | null;
  publico_ideal: string | null;
  perguntas_qualificacao: string | null;
  criterios_desqualificacao: string | null;
  objecoes: string | null;
  tom: string | null;
  objetivo: Objetivo;
  link_cta: string | null;
  horario_atendimento: string | null;
  followup_dias: number[] | null;
  ativo: boolean;
}

export interface WhatsappConnection {
  id: string;
  organization_id: string;
  provider: "evolution";
  api_url: string | null;
  api_key: string | null;
  instance: string | null;
  webhook_token: string;
}

export type LeadStatus =
  | "novo"
  | "em_conversa"
  | "qualificado"
  | "reuniao_agendada"
  | "ganho"
  | "perdido"
  | "desqualificado";

export const STATUS: { key: LeadStatus; label: string; classe: string }[] = [
  { key: "novo", label: "Novo", classe: "bg-surface-2 text-foreground" },
  { key: "em_conversa", label: "Em conversa", classe: "bg-info-soft text-info" },
  { key: "qualificado", label: "Qualificado", classe: "bg-primary-soft text-primary" },
  { key: "reuniao_agendada", label: "Reunião agendada", classe: "bg-success-soft text-success" },
  { key: "ganho", label: "Ganho", classe: "bg-success text-white" },
  { key: "perdido", label: "Perdido", classe: "bg-danger-soft text-danger" },
  { key: "desqualificado", label: "Desqualificado", classe: "bg-warning-soft text-warning" },
];

export const STATUS_LABEL = Object.fromEntries(STATUS.map((s) => [s.key, s.label])) as Record<
  LeadStatus,
  string
>;
export const STATUS_CLASSE = Object.fromEntries(STATUS.map((s) => [s.key, s.classe])) as Record<
  LeadStatus,
  string
>;

// Status em que a cadência de follow-up ainda faz sentido.
export const STATUS_ABERTOS: LeadStatus[] = ["novo", "em_conversa", "qualificado"];

export type Temperatura = "frio" | "morno" | "quente";

export const TEMPERATURA: Record<Temperatura, { label: string; classe: string; icon: string }> = {
  frio: { label: "Frio", classe: "bg-info-soft text-info", icon: "🧊" },
  morno: { label: "Morno", classe: "bg-warning-soft text-warning", icon: "🌤️" },
  quente: { label: "Quente", classe: "bg-danger-soft text-danger", icon: "🔥" },
};

export interface Lead {
  id: string;
  organization_id: string;
  nome: string | null;
  telefone: string;
  email: string | null;
  empresa: string | null;
  cargo: string | null;
  origem: string | null;
  status: LeadStatus;
  score: number;
  temperatura: Temperatura;
  resumo: string | null;
  ia_ativa: boolean;
  followups_enviados: number;
  proximo_followup_at: string | null;
  ultima_interacao_at: string | null;
  ultima_resposta_lead_at: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  lead_id: string;
  direcao: "in" | "out";
  autor: "lead" | "ia" | "humano";
  conteudo: string;
  whatsapp_id: string | null;
  created_at: string;
}

export interface Meeting {
  id: string;
  lead_id: string;
  inicio: string | null;
  notas: string | null;
  status: "agendada" | "realizada" | "no_show" | "cancelada";
}

// Só dígitos, com DDI 55 quando vier número nacional (10 ou 11 dígitos).
export function normalizarTelefone(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) return "55" + d;
  return d;
}

export function formatarTelefone(tel: string): string {
  const m = tel.match(/^55(\d{2})(\d{4,5})(\d{4})$/);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : "+" + tel;
}
