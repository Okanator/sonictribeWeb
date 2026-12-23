// Prijava v urejevalnik z e-poštno kodo (Cloudflare Access), brez GitHub računa.
// Cloudflare Access pred to potjo pošlje kodo na e-pošto; tu preverimo njegov podpisani žeton (JWT)
// in urejevalniku predamo skupni GitHub ključ (GITHUB_TOKEN), ki sme pisati le v ta repozitorij.
// Spremenljivke v Cloudflare Pages: GITHUB_TOKEN (Secret), ACCESS_TEAM (npr. "sonictribe"), ACCESS_AUD,
// neobvezno ALLOWED_EMAILS (seznam, ločen z vejicami).

function page(status, content) {
  const msg = `authorization:github:${status}:${JSON.stringify(content)}`;
  return new Response(
    `<!doctype html><html lang="sl"><body style="font:16px system-ui;padding:24px"><p>${status === "success" ? "Prijava uspešna – okno se bo zaprlo." : "Prijava ni uspela: " + String(content.message).replace(/[<>&]/g, "")}</p><script>
(function () {
  function receive(e) {
    window.opener.postMessage(${JSON.stringify(msg)}, e.origin);
    window.removeEventListener("message", receive, false);
    setTimeout(function () { window.close() }, 300);
  }
  window.addEventListener("message", receive, false);
  window.opener && window.opener.postMessage("authorizing:github", "*");
})();
</script></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );
}

const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0));

async function verify(jwt, env) {
  const [h, p, sig] = jwt.split(".");
  if (!sig) throw new Error("manjka žeton");
  const header = JSON.parse(new TextDecoder().decode(b64u(h)));
  const payload = JSON.parse(new TextDecoder().decode(b64u(p)));
  const certs = await (await fetch(`https://${env.ACCESS_TEAM}.cloudflareaccess.com/cdn-cgi/access/certs`)).json();
  const jwk = (certs.keys || []).find((k) => k.kid === header.kid);
  if (!jwk) throw new Error("neznan ključ");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(sig), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) throw new Error("neveljaven podpis");
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(env.ACCESS_AUD)) throw new Error("napačna aplikacija");
  if (!payload.exp || payload.exp * 1000 < Date.now()) throw new Error("prijava je potekla");
  return payload;
}

export async function onRequestGet({ request, env }) {
  if (!env.GITHUB_TOKEN || !env.ACCESS_TEAM || !env.ACCESS_AUD) return page("error", { message: "prijava z e-pošto še ni nastavljena." });
  const jwt = request.headers.get("Cf-Access-Jwt-Assertion") || ((request.headers.get("Cookie") || "").match(/CF_Authorization=([^;]+)/) || [])[1];
  if (!jwt) return page("error", { message: "dostop ni zaščiten s Cloudflare Access." });
  try {
    const user = await verify(jwt, env);
    const allowed = (env.ALLOWED_EMAILS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (allowed.length && !allowed.includes(String(user.email).toLowerCase())) return page("error", { message: "ta e-naslov nima dostopa." });
    return page("success", { token: env.GITHUB_TOKEN, provider: "github" });
  } catch (e) {
    return page("error", { message: e.message });
  }
}
