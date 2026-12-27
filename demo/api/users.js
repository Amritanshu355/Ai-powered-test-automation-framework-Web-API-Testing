// Fixed, stateless sample data. No outbound requests or user-provided code.
const people = [
  { id: 1, name: "Ada", email: "ada@example.test" },
  { id: 2, name: "Lin", email: "lin@example.test" },
];
module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).json({ error: "method" });
  const q = new URL(req.url, "http://localhost").searchParams;
  if (q.has("id")) {
    const user = people.find((p) => String(p.id) === q.get("id"));
    return user ? res.json(user) : res.status(404).json({ error: "missing" });
  }
  const limit = q.get("limit") ?? "2";
  if (!/^[12]$/.test(limit)) return res.status(400).json({ error: "limit" });
  res.json(people.slice(0, Number(limit)));
};
