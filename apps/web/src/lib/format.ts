export function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

export function examLabel(days: number | null): string {
  if (days === null) return "sem data de prova";
  if (days < 0) return "prova já passou";
  if (days === 0) return "prova é hoje";
  if (days === 1) return "prova amanhã";
  return `faltam ${days} dias`;
}

export const FORMAT_LABEL: Record<string, string> = { mcq: "Múltipla escolha", short: "Discursiva", case: "Caso clínico" };
export const COBRANCA_LABEL: Record<string, string> = {
  decoreba: "Decoreba",
  raciocinio: "Raciocínio",
  caso_clinico: "Caso clínico",
  pegadinha: "Pegadinha",
};
export const DIFFICULTY_LABEL: Record<string, string> = { facil: "Fácil", media: "Média", dificil: "Difícil" };

export function safeFileName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .slice(-80);
}
