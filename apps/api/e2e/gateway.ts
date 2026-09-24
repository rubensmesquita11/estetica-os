import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import http from "node:http";

// Gateway falso do Supabase para o e2e: /rest/v1 vai para o PostgREST real;
// Storage e Auth admin ficam em memória / via psql.

export function signJwt(payload: Record<string, unknown>, secret: string): string {
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const head = b64({ alg: "HS256", typ: "JWT" });
  const body = b64({ exp: Math.floor(Date.now() / 1000) + 3600, ...payload });
  const sig = createHmac("sha256", secret).update(`${head}.${body}`).digest("base64url");
  return `${head}.${body}.${sig}`;
}

export function sql(query: string): string {
  return execFileSync("psql", [process.env.DATABASE_URL!, "-X", "-q", "-t", "-A", "-v", "ON_ERROR_STOP=1", "-c", query], {
    encoding: "utf8",
  }).trim();
}

export const storage = new Map<string, Buffer>();

async function readBody(req: http.IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  return Buffer.concat(chunks);
}

export async function startGateway(pgrstUrl: string): Promise<{ url: string; close: () => void }> {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url!, "http://x");
    const path = url.pathname;
    try {
      if (path.startsWith("/rest/v1/")) {
        const body = await readBody(req);
        const headers: Record<string, string> = {};
        for (const h of ["authorization", "prefer", "content-type", "accept", "range", "accept-profile", "content-profile"]) {
          const v = req.headers[h];
          if (typeof v === "string") headers[h] = v;
        }
        const r = await fetch(pgrstUrl + path.slice("/rest/v1".length) + url.search, {
          method: req.method,
          headers,
          body: ["GET", "HEAD"].includes(req.method!) ? undefined : body,
        });
        const out = Buffer.from(await r.arrayBuffer());
        const pass: Record<string, string> = {};
        r.headers.forEach((v, k) => {
          if (["content-type", "content-range", "preference-applied"].includes(k)) pass[k] = v;
        });
        res.writeHead(r.status, pass).end(out);
        return;
      }

      const storageMatch = path.match(/^\/storage\/v1\/object\/(?:(list)\/)?(?:authenticated\/)?materials\/?(.*)$/);
      if (storageMatch) {
        const [, list, key] = storageMatch;
        if (list) {
          const { prefix = "" } = JSON.parse((await readBody(req)).toString() || "{}");
          const names = [...storage.keys()].filter((k) => k.startsWith(prefix + "/")).map((k) => ({ name: k.slice(prefix.length + 1) }));
          res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(names));
          return;
        }
        if (req.method === "GET") {
          const f = storage.get(decodeURIComponent(key!));
          if (!f) res.writeHead(404, { "content-type": "application/json" }).end(JSON.stringify({ message: "not found" }));
          else res.writeHead(200, { "content-type": "application/octet-stream" }).end(f);
          return;
        }
        if (req.method === "DELETE") {
          const { prefixes = [] } = JSON.parse((await readBody(req)).toString() || "{}");
          for (const p of prefixes as string[]) storage.delete(p);
          res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(prefixes.map((name: string) => ({ name }))));
          return;
        }
        if (req.method === "POST" || req.method === "PUT") {
          storage.set(decodeURIComponent(key!), await readBody(req));
          res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ Key: key }));
          return;
        }
      }

      const del = path.match(/^\/auth\/v1\/admin\/users\/([0-9a-f-]+)$/);
      if (del && req.method === "DELETE") {
        sql(`delete from auth.users where id = '${del[1]}'`);
        res.writeHead(200, { "content-type": "application/json" }).end("{}");
        return;
      }

      res.writeHead(404, { "content-type": "application/json" }).end(JSON.stringify({ message: `rota falsa ausente: ${req.method} ${path}` }));
    } catch (e) {
      res.writeHead(500).end(String(e));
    }
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as { port: number };
  return { url: `http://127.0.0.1:${port}`, close: () => server.close() };
}
