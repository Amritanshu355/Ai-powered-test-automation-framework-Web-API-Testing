import { test, expect } from "@playwright/test";
const user = { name: "Kai", email: "kai@example.test" };
test("list returns JSON and distinct records", async ({ request }) => {
  const r = await request.get("/users");
  expect(r.status()).toBe(200);
  expect(r.headers()["content-type"]).toContain("application/json");
  expect((await r.json()).map((x: { id: number }) => x.id)).toEqual([1, 2]);
});
for (const [id, name] of [
  [1, "Ada"],
  [2, "Lin"],
] as const)
  test("read user " + id, async ({ request }) => {
    const r = await request.get("/users/" + id);
    expect(r.status()).toBe(200);
    expect(await r.json()).toEqual({
      id,
      name,
      email: name.toLowerCase() + "@example.test",
    });
  });
for (const path of ["/users/0", "/users/99", "/users/abc", "/missing"])
  test("missing " + path, async ({ request }) => {
    expect((await request.get(path)).status()).toBe(404);
  });
for (const limit of ["1", "2", "0", "-1", "1.5", "many", ""])
  test("page limit " + JSON.stringify(limit), async ({ request }) => {
    const r = await request.get("/users?limit=" + limit);
    if (["1", "2"].includes(limit)) {
      expect(r.status()).toBe(200);
      expect(await r.json()).toHaveLength(+limit);
    } else expect(r.status()).toBe(400);
  });
for (const [title, data, error] of [
  ["blank name", { ...user, name: " " }, "name"],
  ["missing name", { email: user.email }, "name"],
  ["numeric name", { ...user, name: 3 }, "name"],
  ["missing email", { name: "Kim" }, "email"],
  ["invalid email", { ...user, email: "invalid" }, "email"],
  ["duplicate email", { ...user, email: "ada@example.test" }, "duplicate"],
] as const)
  test(title, async ({ request }) => {
    const r = await request.post("/users", { data });
    expect(r.status()).toBe(error === "duplicate" ? 409 : 422);
    expect(await r.json()).toEqual({ error });
  });
test("create trims names and ignores client supplied IDs", async ({
  request,
}) => {
  const r = await request.post("/users", {
    data: { ...user, name: " Kai ", id: 42 },
  });
  expect(r.status()).toBe(201);
  expect(await r.json()).toEqual({ ...user, id: 3 });
});
test("reject malformed JSON", async ({ request }) =>
  expect(
    (
      await request.post("/users", {
        headers: { "content-type": "application/json" },
        data: Buffer.from("{"),
      })
    ).status(),
  ).toBe(400));
test("reject plain text", async ({ request }) =>
  expect((await request.post("/users", { data: "plain" })).status()).toBe(415));
test("reject unsupported methods", async ({ request }) =>
  expect((await request.delete("/users")).status()).toBe(405));
