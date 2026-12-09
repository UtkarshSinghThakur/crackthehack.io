/**
 * crackthehack.in - likes Worker (Cloudflare Workers + KV)
 *
 * Endpoints (mirror Abacus so the front-end swap is trivial):
 *   GET /get/<slug>   -> { "value": N }   (read only, no increment)
 *   GET /hit/<slug>   -> { "value": N }   (increment by 1, returns new total)
 *   POST /hit/<slug>  -> same as GET /hit (either verb works)
 *
 * Requires a KV namespace bound as  LIKES  (see wrangler.toml / dashboard steps).
 * Keys are stored as  like:<slug>.
 */
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",            // public counter; same trust model as a hit-counter
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
    };
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    const url = new URL(request.url);
    const parts = url.pathname.split("/").filter(Boolean); // ["get"|"hit", "<slug>"]
    const action = parts[0];
    const slug = parts[1] || "";

    // basic validation: letters, digits, _ . - ; up to 64 chars
    if (!/^[A-Za-z0-9._-]{1,64}$/.test(slug)) {
      return json({ error: "bad slug" }, 400, cors);
    }
    const key = "like:" + slug;

    if (action === "get") {
      const v = parseInt((await env.LIKES.get(key)) || "0", 10) || 0;
      return json({ value: v }, 200, cors);
    }

    if (action === "hit") {
      let v = parseInt((await env.LIKES.get(key)) || "0", 10) || 0;
      v += 1;
      await env.LIKES.put(key, String(v));
      return json({ value: v }, 200, cors);
    }

    return json({ error: "not found" }, 404, cors);
  },
};

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", ...cors },
  });
}
