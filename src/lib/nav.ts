// Itens de navegação do painel.
export interface NavItem {
  href: string;
  label: string;
  icon: string;
}

export const NAV: NavItem[] = [
  { href: "/app/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/app/leads", label: "Leads e conversas", icon: "💬" },
  { href: "/app/prospeccao", label: "Prospecção ativa", icon: "🚀" },
  { href: "/app/agente", label: "Agente de IA", icon: "🤖" },
  { href: "/app/simulador", label: "Simulador", icon: "🧪" },
  { href: "/app/whatsapp", label: "WhatsApp", icon: "📱" },
];
