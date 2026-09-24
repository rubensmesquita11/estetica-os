import { db, must } from "../db.js";
import { stripe } from "./billing.js";
import { getProfile } from "../limits.js";

/**
 * LGPD: apaga de verdade a conta, os dados (cascata a partir de auth.users)
 * e os arquivos no Storage que só este aluno usava.
 */
export async function deleteAccount(userId: string) {
  const profile = await getProfile(userId);

  if (profile.stripe_subscription_id && stripe()) {
    await stripe()!.subscriptions.cancel(profile.stripe_subscription_id).catch(() => undefined);
  }

  const mine = must(await db().from("materials").select("document_id").eq("uploaded_by", userId)) as { document_id: string }[];
  const docIds = [...new Set(mine.map((m) => m.document_id))];

  const del = await db().auth.admin.deleteUser(userId);
  if (del.error) throw new Error(del.error.message);

  // Documentos que ficaram sem nenhum material apontando para eles.
  const orphans: { id: string; storage_path: string }[] = [];
  for (const id of docIds) {
    const { count } = await db().from("materials").select("id", { count: "exact", head: true }).eq("document_id", id);
    if (!count) {
      const d = must(await db().from("documents").select("id, storage_path").eq("id", id).maybeSingle()) as
        | { id: string; storage_path: string }
        | null;
      if (d) orphans.push(d);
    }
  }
  const paths = new Set(orphans.map((o) => o.storage_path));

  // Uploads na pasta do aluno que não viraram documento de outra pessoa.
  const listed = await db().storage.from("materials").list(userId, { limit: 1000 });
  const shared = must(await db().from("documents").select("storage_path").like("storage_path", `${userId}/%`)) as { storage_path: string }[];
  const keep = new Set(shared.map((s) => s.storage_path).filter((p) => !paths.has(p)));
  for (const f of listed.data ?? []) {
    const p = `${userId}/${f.name}`;
    if (!keep.has(p)) paths.add(p);
  }

  if (paths.size) await db().storage.from("materials").remove([...paths]);
  if (orphans.length) must(await db().from("documents").delete().in("id", orphans.map((o) => o.id)));
  return { deletedFiles: paths.size, deletedDocuments: orphans.length, keptSharedFiles: keep.size };
}
