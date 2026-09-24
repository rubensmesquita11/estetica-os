import { FileUp } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { safeFileName } from "../lib/format";
import { supabase } from "../lib/supabase";
import { Button } from "./ui";

const MAX = 50 * 1024 * 1024;
const MIME: Record<string, string> = {
  pdf: "application/pdf",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

export function Upload({
  subjectId,
  kind,
  label,
  onDone,
}: {
  subjectId: string;
  kind: "slides" | "past_exam";
  label: string;
  onDone: (materialId: string) => void;
}) {
  const { session } = useAuth();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<{ msg: string; upgrade?: boolean } | null>(null);

  async function handle(file: File) {
    setError(null);
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const mime = MIME[ext];
    if (!mime) return setError({ msg: "Envie um arquivo PDF ou PPTX." });
    if (file.size > MAX) return setError({ msg: "O arquivo passa de 50 MB." });

    const path = `${session!.user.id}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
    try {
      setBusy("Enviando arquivo...");
      const up = await supabase.storage.from("materials").upload(path, file, { contentType: mime });
      if (up.error) throw new Error(up.error.message);
      setBusy("Preparando...");
      const r = await api<{ material: { id: string } }>("/materials", {
        body: { subjectId, storagePath: path, fileName: file.name, mime, kind },
      });
      onDone(r.material.id);
    } catch (e) {
      setError({ msg: (e as Error).message, upgrade: e instanceof ApiError && e.code === "limit_reached" });
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept=".pdf,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && handle(e.target.files[0])}
      />
      <Button variant="secondary" className="w-full" loading={!!busy} onClick={() => input.current?.click()}>
        <FileUp className="size-4" /> {busy ?? label}
      </Button>
      {error && (
        <p className="mt-2 rounded-xl bg-red-50 p-2 text-sm text-red-800">
          {error.msg}{" "}
          {error.upgrade && (
            <Link to="/perfil" className="font-semibold underline">
              Ver planos
            </Link>
          )}
        </p>
      )}
    </div>
  );
}
