import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
if (!url || !anon) console.error("Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY");

// Só a anon key vai para o navegador; o RLS protege os dados.
export const supabase = createClient(url ?? "http://localhost", anon ?? "anon");
