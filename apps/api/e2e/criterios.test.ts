import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import Stripe from "stripe";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makePdf } from "../src/test/fixtures.js";
import { signJwt, sql, startGateway, storage } from "./gateway.js";

// Critérios de pronto do MVP, rodando contra Postgres + PostgREST reais.

const DEMO_CLASS = "00000000-0000-4000-8000-0000000000c1";
let app: FastifyInstance;
let gw: { url: string; close: () => void };
let aiCalls = 0;

const users = { alice: randomUUID(), carol: randomUUID(), bob: randomUUID() };

async function call(user: string, method: "GET" | "POST" | "DELETE", url: string, payload?: unknown) {
  const r = await app.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer tok:${user}` } });
  return { status: r.statusCode, body: r.json() };
}

function subject(owner: string, name: string, classId: string | null = null): string {
  return sql(
    `insert into public.subjects (owner_id, class_id, name, professor, exam_date) values ('${owner}', ${classId ? `'${classId}'` : "null"}, '${name}', 'Prof. X', current_date + 10) returning id`,
  );
}

// Mesmo conteúdo → mesmos bytes (como um arquivo real reenviado).
const pdfCache = new Map<string, Buffer>();
async function upload(user: string, subjectId: string, pages: string[], kind: "slides" | "past_exam" = "slides", name = "aula.pdf") {
  const path = `${user}/${randomUUID()}-${name}`;
  const key = pages.join("\u0000");
  if (!pdfCache.has(key)) pdfCache.set(key, Buffer.from(await makePdf(pages)));
  storage.set(path, pdfCache.get(key)!);
  return call(user, "POST", "/materials", { subjectId, storagePath: path, fileName: name, mime: "application/pdf", kind });
}

async function waitReady(documentId: string, timeoutMs = 120_000) {
  const t = Date.now();
  for (;;) {
    const status = sql(`select status || '|' || coalesce(error, '') from public.documents where id = '${documentId}'`);
    if (status.startsWith("ready")) return Date.now() - t;
    if (status.startsWith("error")) throw new Error(`documento falhou: ${status}`);
    if (Date.now() - t > timeoutMs) throw new Error(`timeout: ${status}`);
    await new Promise((r) => setTimeout(r, 100));
  }
}

const slides = Array.from({ length: 40 }, (_, i) =>
  [
    `Slide ${i + 1}: ${["Asma", "DPOC", "Pneumonia", "Tuberculose"][i % 4]} topico ${i}`,
    `Conteudo detalhado sobre fisiopatologia e clinica numero ${i}.`,
    `Tratamento de escolha e criterios diagnosticos do slide ${i + 1}.`,
  ].join("\n"),
);

beforeAll(async () => {
  gw = await startGateway(process.env.PGRST_URL!);
  Object.assign(process.env, {
    SUPABASE_URL: gw.url,
    SUPABASE_SERVICE_ROLE_KEY: signJwt({ role: "service_role" }, process.env.JWT_SECRET!),
    AI_MOCK: "true",
    STRIPE_SECRET_KEY: "sk_test_e2e",
    STRIPE_WEBHOOK_SECRET: "whsec_e2e",
    WEB_URL: "http://localhost:5173",
  });
  const { authHooks } = await import("../src/auth.js");
  authHooks.verify = async (token) => (token.startsWith("tok:") ? { id: token.slice(4), email: "x@teste.com" } : null);
  const { aiHooks } = await import("../src/ai/client.js");
  const orig = aiHooks.onUsage;
  aiHooks.onUsage = async (u, r) => {
    aiCalls++;
    return orig(u, r);
  };
  const { buildApp } = await import("../src/app.js");
  app = await buildApp({ webUrl: "http://localhost:5173", logger: false });

  for (const [name, id] of Object.entries(users)) sql(`insert into auth.users (id, email) values ('${id}', '${name}@teste.com')`);
  sql(`insert into public.class_members (class_id, user_id) values ('${DEMO_CLASS}', '${users.alice}'), ('${DEMO_CLASS}', '${users.carol}')`);
  sql(`update public.profiles set plan = 'pro' where id in ('${users.alice}', '${users.carol}')`);
});

afterAll(async () => {
  await app?.close();
  gw?.close();
});

describe("critérios de pronto", () => {
  let aliceSubject: string;
  let documentId: string;

  it("PDF de 40 slides → resumo com citações, ≥30 flashcards e ≥15 questões em < 2 min", async () => {
    aliceSubject = subject(users.alice, "Pneumologia", DEMO_CLASS);
    const r = await upload(users.alice, aliceSubject, slides);
    expect(r.status).toBe(200);
    expect(r.body.reused).toBe(false);
    documentId = r.body.document.id;

    const ms = await waitReady(documentId);
    expect(ms).toBeLessThan(120_000);
    expect(Number(sql(`select count(*) from public.document_chunks where document_id = '${documentId}'`))).toBe(40);
    expect(Number(sql(`select jsonb_array_length(content->'topics') from public.summaries where document_id = '${documentId}'`))).toBeGreaterThan(0);
    expect(sql(`select bool_and(jsonb_array_length(t->'sources') > 0) from public.summaries, jsonb_array_elements(content->'topics') t where document_id = '${documentId}'`)).toBe("t");
    expect(Number(sql(`select count(*) from public.flashcards where document_id = '${documentId}'`))).toBeGreaterThanOrEqual(30);
    expect(Number(sql(`select count(*) from public.questions where document_id = '${documentId}'`))).toBeGreaterThanOrEqual(15);
    expect(sql(`select source_ref from public.flashcards where document_id = '${documentId}' limit 1`)).toMatch(/^\[aula, slide \d+\]$/);
  });

  it("aluno da mesma turma reaproveita o material sem nova chamada de IA", async () => {
    const before = aiCalls;
    const carolSubject = subject(users.carol, "Pneumo da Carol", DEMO_CLASS);
    const r = await upload(users.carol, carolSubject, slides);
    expect(r.body.reused).toBe(true);
    expect(r.body.document.id).toBe(documentId);
    expect(aiCalls).toBe(before);
    // e o plano diário da carol já traz cards desse material
    const today = await call(users.carol, "GET", "/today");
    expect(today.body.items.length).toBeGreaterThan(0);
  });

  let wrongQuestion: string;
  it("2 provas antigas → perfil do professor e simulado de 20 questões no estilo", async () => {
    const p1 = await upload(users.alice, aliceSubject, ["1) Asma: qual o tratamento de manutencao?\n2) DPOC: criterio espirometrico", "3) Pneumonia: CURB-65 do caso clinico"], "past_exam", "prova2024.pdf");
    const p2 = await upload(users.alice, aliceSubject, ["1) Tuberculose: esquema RIPE\n2) Asma: crise grave no pronto-socorro", "3) Pneumonia: agente mais comum"], "past_exam", "prova2025.pdf");
    await waitReady(p1.body.document.id);
    await waitReady(p2.body.document.id);

    const profile = JSON.parse(sql(`select profile from public.professor_profiles where subject_id = '${aliceSubject}'`));
    expect(profile.topics.length).toBeGreaterThan(0);
    expect(Math.round(profile.topics.reduce((s: number, t: { pct: number }) => s + t.pct, 0))).toBe(100);
    expect(sql(`select exam_count from public.professor_profiles where subject_id = '${aliceSubject}'`)).toBe("2");

    const exam = await call(users.alice, "POST", "/exams", { subjectId: aliceSubject, mode: "professor", count: 20 });
    expect(exam.status).toBe(200);
    const got = await call(users.alice, "GET", `/exams/${exam.body.id}`);
    expect(got.body.questions).toHaveLength(20);
    // sem gabarito antes de entregar
    expect(got.body.questions.find((q: { options: unknown[] | null }) => q.options)?.options[0].explanation).toBeUndefined();

    const answers = Object.fromEntries(got.body.questions.map((q: { id: string; format: string }) => [q.id, q.format === "mcq" ? "A" : "Resposta discursiva do aluno"]));
    const result = await call(users.alice, "POST", `/exams/${exam.body.id}/submit`, { answers });
    expect(result.status).toBe(200);
    expect(result.body.total).toBe(20);
    expect(result.body.predicted).not.toBeNull();
    wrongQuestion = result.body.items.find((i: { isCorrect: boolean }) => !i.isCorrect).questionId;
  });

  it("erro → 'Me explica' abre o tutor com a questão e cita o slide", async () => {
    const r = await call(users.alice, "POST", "/chat", {
      subjectId: aliceSubject,
      message: "Me explica onde errei",
      mistake: { questionId: wrongQuestion, answer: "A" },
    });
    expect(r.status).toBe(200);
    expect(r.body.reply.length).toBeGreaterThan(10);
    expect(r.body.sources.length).toBeGreaterThan(0);
    expect(r.body.sources[0].ref).toMatch(/slide \d+\]$/);
  });

  it("usuário gratuito é bloqueado no limite; webhook do Stripe libera o Pro", async () => {
    const bobSubject = subject(users.bob, "Farmaco");
    expect((await upload(users.bob, bobSubject, ["Farmaco aula 1: betabloqueadores e seus efeitos"], "slides", "a.pdf")).status).toBe(200);
    expect((await upload(users.bob, bobSubject, ["Farmaco aula 2: diureticos de alca e tiazidicos"], "slides", "b.pdf")).status).toBe(200);
    const blocked = await upload(users.bob, bobSubject, ["Farmaco aula 3: anticoagulantes orais"], "slides", "c.pdf");
    expect(blocked.status).toBe(402);
    expect(blocked.body.code).toBe("limit_reached");

    const event = {
      id: "evt_1",
      object: "event",
      type: "checkout.session.completed",
      data: { object: { object: "checkout.session", mode: "subscription", subscription: "sub_123", client_reference_id: users.bob, metadata: { userId: users.bob, interval: "month" }, payment_status: "paid" } },
    };
    const payload = JSON.stringify(event);
    const header = new Stripe("sk_test_e2e").webhooks.generateTestHeaderString({ payload, secret: "whsec_e2e" });
    const bad = await app.inject({ method: "POST", url: "/billing/webhook", payload, headers: { "content-type": "application/json", "stripe-signature": "t=1,v1=errado" } });
    expect(bad.statusCode).toBe(400);
    const ok = await app.inject({ method: "POST", url: "/billing/webhook", payload, headers: { "content-type": "application/json", "stripe-signature": header } });
    expect(ok.statusCode).toBe(200);
    expect(sql(`select plan from public.profiles where id = '${users.bob}'`)).toBe("pro");

    expect((await upload(users.bob, bobSubject, ["Farmaco aula 3: anticoagulantes orais"], "slides", "c.pdf")).status).toBe(200);

    const me = await call(users.bob, "GET", "/me");
    expect(me.body.plan).toBe("pro");
  });

  it("aluno não acessa matéria/questão de outro fora da turma pela API", async () => {
    const r = await call(users.bob, "POST", "/chat", { subjectId: aliceSubject, message: "oi" });
    expect(r.status).toBe(403);
    const q = await call(users.bob, "POST", `/questions/${wrongQuestion}/answer`, { answer: "A" });
    expect(q.status).toBe(403);
    const noAuth = await app.inject({ method: "GET", url: "/today" });
    expect(noAuth.statusCode).toBe(401);
  });

  it("flashcard: revisão SM-2 grava e dá XP", async () => {
    const card = sql(`select id from public.flashcards where document_id = '${documentId}' limit 1`);
    const r = await call(users.alice, "POST", `/flashcards/${card}/review`, { rating: "bom" });
    expect(r.status).toBe(200);
    expect(r.body.intervalDays).toBe(1);
    expect(Number(sql(`select xp from public.profiles where id = '${users.alice}'`))).toBeGreaterThan(0);
  });

  it("excluir conta apaga dados e arquivos", async () => {
    const files = [...storage.keys()].filter((k) => k.startsWith(users.bob)).length;
    expect(files).toBe(3);
    const r = await call(users.bob, "DELETE", "/account", { confirm: "EXCLUIR" });
    expect(r.status).toBe(200);
    expect(sql(`select count(*) from public.profiles where id = '${users.bob}'`)).toBe("0");
    expect([...storage.keys()].filter((k) => k.startsWith(users.bob))).toHaveLength(0);
    expect(sql(`select count(*) from public.documents where storage_path like '${users.bob}/%'`)).toBe("0");
  });
});
