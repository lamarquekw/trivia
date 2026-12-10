import "server-only";

// Small key-value layer for live games.
// Production: Upstash Redis over its REST API (add it from the Vercel Marketplace;
// Vercel sets KV_REST_API_URL / KV_REST_API_TOKEN, or use UPSTASH_REDIS_REST_*).
// Local dev without those variables: an in-memory store (one server process only).

type Cmd = (string | number)[];

export interface KV {
  /** Run several commands in one round trip; returns each command's result. */
  run(cmds: Cmd[]): Promise<unknown[]>;
}

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

class UpstashKV implements KV {
  constructor(
    private base: string,
    private auth: string,
  ) {}
  async run(cmds: Cmd[]) {
    const res = await fetch(`${this.base}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.auth}`, "Content-Type": "application/json" },
      body: JSON.stringify(cmds.map((c) => c.map(String))),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Redis error ${res.status}`);
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    return out.map((r) => {
      if (r.error) throw new Error(r.error);
      return r.result;
    });
  }
}

type Entry = { value: string | Map<string, string>; expires: number };

class MemoryKV implements KV {
  private data = new Map<string, Entry>();

  private live(key: string) {
    const e = this.data.get(key);
    if (e && e.expires < Date.now()) {
      this.data.delete(key);
      return undefined;
    }
    return e;
  }

  private hash(key: string) {
    let e = this.live(key);
    if (!e) {
      e = { value: new Map(), expires: Number.MAX_SAFE_INTEGER };
      this.data.set(key, e);
    }
    return e.value as Map<string, string>;
  }

  private one(cmd: Cmd): unknown {
    const [op, key, ...a] = cmd.map(String);
    switch (op.toUpperCase()) {
      case "GET": {
        const e = this.live(key);
        return typeof e?.value === "string" ? e.value : null;
      }
      case "SET": {
        // SET key value [NX] [EX seconds]
        const nx = a.includes("NX");
        const exIdx = a.indexOf("EX");
        if (nx && this.live(key)) return null;
        const expires = exIdx >= 0 ? Date.now() + Number(a[exIdx + 1]) * 1000 : Number.MAX_SAFE_INTEGER;
        this.data.set(key, { value: a[0], expires });
        return "OK";
      }
      case "HSETNX": {
        const h = this.hash(key);
        if (h.has(a[0])) return 0;
        h.set(a[0], a[1]);
        return 1;
      }
      case "HDEL": {
        const h = this.live(key)?.value as Map<string, string> | undefined;
        return h ? a.filter((f) => h.delete(f)).length : 0;
      }
      case "HLEN":
        return (this.live(key)?.value as Map<string, string> | undefined)?.size ?? 0;
      case "HGETALL": {
        const h = this.live(key)?.value as Map<string, string> | undefined;
        return h ? [...h.entries()].flat() : [];
      }
      case "EXPIRE": {
        const e = this.live(key);
        if (!e) return 0;
        e.expires = Date.now() + Number(a[0]) * 1000;
        return 1;
      }
      default:
        throw new Error(`MemoryKV: unsupported ${op}`);
    }
  }

  async run(cmds: Cmd[]) {
    return cmds.map((c) => this.one(c));
  }
}

const g = globalThis as unknown as { __triviaKv?: KV };
export const kv: KV = (g.__triviaKv ??= url && token ? new UpstashKV(url, token) : new MemoryKV());
export const usingSharedDb = Boolean(url && token);

export function hashToObject(flat: unknown): Record<string, string> {
  const arr = (flat as string[]) ?? [];
  const o: Record<string, string> = {};
  for (let i = 0; i < arr.length; i += 2) o[arr[i]] = arr[i + 1];
  return o;
}
