// Local, stateless contract fixture. No external accounts or persistent writes.
import { createServer } from "node:http";
const users = [
  { id: 1, name: "Ada", email: "ada@example.test" },
  { id: 2, name: "Lin", email: "lin@example.test" },
];
createServer(async (req, res) => {
  const { pathname: p, searchParams: q } = new URL(req.url, "http://localhost");
  const send = (code, obj) => {
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(JSON.stringify(obj));
  };
  if (p === "/health") return send(200, { ready: true });
  if (p === "/login" || p === "/dashboard") {
    res.setHeader("Content-Type", "text/html");
    return res.end(
      p === "/dashboard"
        ? "<h1>Dashboard</h1>"
        : `<form><label>User<input id="username" required></label><label>Passphrase<input type="password" id="password" required></label><button id="login-submit" data-testid="submit">Sign in</button></form><output></output><script>document.querySelector('form').onsubmit=e=>{e.preventDefault();if(username.value==='demo-user'&&password.value==='demo-pass') location.href='/dashboard';else document.querySelector('output').textContent='Invalid credentials'}</script>`,
    );
  }
  if (p === "/users" && req.method === "POST") {
    if (!req.headers["content-type"]?.startsWith("application/json"))
      return send(415, { error: "media" });
    let raw = "",
      u;
    for await (const part of req) raw += part;
    try {
      u = JSON.parse(raw);
    } catch {
      return send(400, { error: "json" });
    }
    if (typeof u?.name !== "string" || !u.name.trim())
      return send(422, { error: "name" });
    if (typeof u.email !== "string" || !/^\S+@\S+\.\S+$/.test(u.email))
      return send(422, { error: "email" });
    if (users.some((v) => v.email === u.email))
      return send(409, { error: "duplicate" });
    return send(201, { id: 3, name: u.name.trim(), email: u.email });
  }
  if (req.method !== "GET") return send(405, { error: "method" });
  if (p === "/users") {
    const limit = q.get("limit") ?? "2";
    if (!/^[12]$/.test(limit)) return send(400, { error: "limit" });
    return send(200, users.slice(0, +limit));
  }
  const u = users.find((u) => p === "/users/" + u.id);
  return u ? send(200, u) : send(404, { error: "missing" });
}).listen(43172, "127.0.0.1");
