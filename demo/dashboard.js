layout(
  "Tracebench",
  "logo",
  "Ai-powered-test-automation-framework-Web-API-Testing",
  [
    ["overview", "Live checks", "home"],
    ["history", "Run history", "history"],
    ["lab", "Selector lab", "flask"],
    ["report", "Playwright report", "list"],
  ],
);
$("source").href = $("repo").href + "/actions";
$("source").textContent = "GitHub Actions ↗";
let filtered = [],
  view = "overview",
  run,
  historyList = [],
  snapshot,
  busy = false,
  limit = 12,
  chartHistory = false;
try {
  historyList = JSON.parse(localStorage.getItem("tb-runs-v2") || "[]");
} catch {}
const rules = [
  [
    "List users",
    "",
    200,
    (x) => Array.isArray(x) && x.length === 2,
    "Two sample records",
  ],
  [
    "User schema",
    "?id=1",
    200,
    (x) =>
      x.id === 1 &&
      typeof x.name === "string" &&
      x.email.endsWith("@example.test"),
    "ID, name and test domain",
  ],
  [
    "Single result",
    "?limit=1",
    200,
    (x) => x.length === 1 && x[0].id === 1,
    "Exactly one record",
  ],
  [
    "Missing user",
    "?id=999",
    404,
    (x) => x.error === "missing",
    "Unknown ID returns missing",
  ],
  [
    "Invalid limit",
    "?limit=0",
    400,
    (x) => x.error === "limit",
    "Zero is out of range",
  ],
  [
    "Second user",
    "?id=2",
    200,
    (x) => x.name === "Lin",
    "Second record matches the seed",
  ],
];
function validate(scenario) {
  const sandbox = document.createElement("div");
  sandbox.inert = true;
  sandbox.style.cssText = "position:fixed;left:-500px;top:0";
  const total = scenario === "Missing" ? 0 : scenario === "Duplicate" ? 2 : 1;
  for (let i = 0; i < total; i++) {
    const b = document.createElement("button");
    b.dataset.testid = "submit";
    b.textContent = "Sign in";
    b.hidden = scenario === "Hidden";
    sandbox.append(b);
  }
  document.body.append(sandbox);
  const controls = sandbox.querySelectorAll('[data-testid="submit"]');
  const visible =
    controls.length === 1 && controls[0].getClientRects().length > 0;
  sandbox.remove();
  return {
    ok: visible,
    detail:
      controls.length + " matches · " + (visible ? "accepted" : "rejected"),
  };
}
function lab() {
  openPanel(
    "Selector lab",
    '<p>Try a replacement for a missing login selector. The browser checks the proposed target in a temporary form. This lab uses a fixed suggestion, without a model call.</p><div class="notice mono">#login-submit → [data-testid="submit"]</div><div class="flex"><select id="scenario" aria-label="Scenario"><option>Unique</option><option>Duplicate</option><option>Missing</option><option>Hidden</option></select><button class="primary" id="validate">Validate</button></div><p id="decision" role="status"></p>',
  );
  $("validate").onclick = () => {
    const x = validate($("scenario").value);
    text("decision", x.detail);
    $("decision").className = x.ok ? "good" : "bad";
  };
  $("scenario").onchange = () => text("decision", "");
}
async function execute() {
  if (busy) return;
  busy = true;
  run = { date: new Date().toISOString(), rows: [], duration: 0 };
  view = "overview";
  chartHistory = false;
  location.hash = "overview";
  reset();
  render();
  const start = performance.now();
  for (const [name, query, status, verify, expected] of rules) {
    const t = performance.now();
    let detail = "",
      ok = false;
    try {
      const r = await fetch("/api/users" + query, {
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      const x = await r.json();
      ok = r.status === status && verify(x);
      detail =
        "GET /api/users" +
        query +
        " · HTTP " +
        r.status +
        " · expected " +
        status +
        " · " +
        expected;
    } catch (e) {
      detail = "Unable to validate the API response. " + e.message;
    }
    run.rows.push({
      name,
      suite: "API",
      status: ok ? "passed" : "failed",
      ms: Math.round(performance.now() - t),
      detail,
    });
    run.duration = performance.now() - start;
    if (view === "overview") render();
  }
  for (const s of ["Unique", "Duplicate", "Missing", "Hidden"]) {
    const t = performance.now(),
      x = validate(s);
    run.rows.push({
      name: s + " selector",
      suite: "DOM",
      status: x.ok === (s === "Unique") ? "passed" : "failed",
      ms: +(performance.now() - t).toFixed(2),
      detail: x.detail + " · Only unique, visible controls may pass.",
    });
  }
  run.duration = Math.round(performance.now() - start);
  busy = false;
  historyList.unshift(run);
  historyList = historyList.slice(0, 20);
  try {
    localStorage.setItem("tb-runs-v2", JSON.stringify(historyList));
  } catch {}
  render();
}
function reset() {
  limit = 12;
  $("search").value = "";
  $("filter").replaceChildren();
  for (const s of view === "report"
    ? ["All suites", "API", "Browser", "Recovery", "Router", "Failed"]
    : ["All suites", "API", "DOM", "Failed"])
    $("filter").add(new Option(s, s));
}
function showRow(x) {
  openPanel(
    x.name,
    '<div class="flex"><span class="tag">' +
      esc(x.suite) +
      "</span>" +
      esc(x.status) +
      " · " +
      esc(x.ms) +
      ' ms</div><div class="notice">' +
      esc(
        x.detail ||
          "Recorded Playwright result. Open the GitHub Actions artifacts for traces from CI.",
      ) +
      "</div>" +
      (x.status === "failed"
        ? "<p>Inspect the expected response or selector above. Rerun the checks to determine whether this is reproducible.</p>"
        : ""),
  );
}
function render() {
  const report = view === "report",
    past = view === "history",
    data = report ? snapshot : run;
  active(view);
  $("play").disabled = busy;
  $("play").innerHTML = icon("play") + (busy ? "Running…" : "Run checks");
  text(
    "live",
    report
      ? "Saved report"
      : busy
        ? "Running checks"
        : past
          ? "Local history"
          : "Live runner",
  );
  text(
    "title",
    report ? "Playwright report" : past ? "Run history" : "Test overview",
  );
  text(
    "subtitle",
    report
      ? "Saved Playwright run · " + new Date(data.date).toUTCString()
      : past
        ? "Last 20 runs stored in this browser. Select a run to compare results."
        : "Fresh requests to the demo API and selector checks in this browser.",
  );
  text(
    "note",
    report
      ? "Local fixture · Simulated AI responses"
      : "No external sites are tested. Click a result to see its assertion.",
  );
  const rows = data.rows,
    pass = rows.filter((x) => x.status === "passed").length,
    fail = rows.length - pass;
  const series = rows.map((x) => x.ms),
    api = rows.filter((x) => x.suite === "API");
  const rate = rows.length ? Math.round((100 * pass) / rows.length) : 0;
  $("metrics").innerHTML =
    metric(
      "Checks",
      rows.length,
      report ? "Playwright" : "Browser run",
      "stack",
    ) +
    metric("Passed", pass, "Assertions met", "check") +
    metric(
      "Total time",
      (data.duration / 1000).toFixed(2) + "s",
      "Wall time",
      "clock",
      series,
    ) +
    metric(
      "API mean",
      api.length
        ? Math.round(api.reduce((a, b) => a + b.ms, 0) / api.length) + " ms"
        : "—",
      "Per request",
      "pulse",
      api.map((x) => x.ms),
    );
  text(
    "state",
    report ? "Snapshot" : busy ? "Running" : fail ? "Review" : "Complete",
  );
  text("rate", rows.length ? rate + "%" : "—");
  text("passed", pass);
  text("failed", fail);
  text("total", rows.length + " checks");
  $("ring").style.setProperty("--pct", rate + "%");
  const prev = (past || chartHistory) && !report;
  $("past").hidden = report || past;
  $("current").hidden = past || report;
  $("current").classList.toggle("on", !prev);
  $("past").classList.toggle("on", prev);
  const points = prev
    ? historyList
        .slice(0, 12)
        .reverse()
        .map((x) => ({
          name: clock(x.date) + " UTC",
          ms: x.duration,
          status: x.rows.some((y) => y.status === "failed")
            ? "failed"
            : "passed",
        }))
    : rows;
  const peak = Math.max(0, ...points.map((x) => x.ms));
  text("peak", "Peak " + peak + " ms");
  text("axis", prev ? "Recent runs · oldest first" : "Milliseconds per check");
  $("bars").innerHTML = points
    .map(
      (x, i) =>
        '<button class="' +
        (x.status === "failed" ? "fail" : "") +
        '" aria-label="' +
        esc(x.name) +
        " " +
        x.ms +
        ' milliseconds" style="height:' +
        Math.max(2, (x.ms / Math.max(peak, 1)) * 84) +
        '%">' +
        (points.length < 13 ? "<span>" + Math.round(x.ms) + "</span>" : "") +
        "</button>",
    )
    .join("");
  text(
    "focus",
    points.length ? "Select a bar for timing details." : "Waiting for results…",
  );
  [...$("bars").children].forEach(
    (b, i) =>
      (b.onclick = () =>
        text("focus", points[i].name + " · " + points[i].ms + " ms")),
  );
  $("search").hidden = $("filter").hidden = past;
  text("tableTitle", past ? "Saved browser runs" : "Check results");
  $("head").innerHTML = (
    past
      ? ["Started (UTC)", "Passed", "Failed", "Duration"]
      : ["Check", "Suite", "Result", "Duration"]
  )
    .map((x) => "<th>" + x + "</th>")
    .join("");
  const q = $("search").value.toLowerCase(),
    f = $("filter").value;
  filtered = past
    ? historyList
    : rows.filter(
        (x) =>
          x.name.toLowerCase().includes(q) &&
          (f === "All suites" ||
            x.suite === f ||
            (f === "Failed" && x.status === "failed")),
      );
  $("rows").innerHTML = filtered
    .slice(0, limit)
    .map((x, i) => {
      const btn = '<td><button data-row="' + i + '">';
      if (past) {
        const fails = x.rows.filter((y) => y.status === "failed").length;
        return (
          "<tr>" +
          btn +
          esc(x.date.slice(0, 19).replace("T", " ")) +
          "</button></td><td>" +
          (x.rows.length - fails) +
          "</td><td>" +
          fails +
          "</td><td>" +
          x.duration +
          " ms</td></tr>"
        );
      }
      return (
        "<tr>" +
        btn +
        esc(x.name) +
        '</button></td><td><span class="tag">' +
        esc(x.suite) +
        '</span></td><td class="' +
        (x.status === "passed" ? "good" : "bad") +
        '"><i class="dot"></i> ' +
        esc(x.status) +
        '</td><td class="mono">' +
        esc(x.ms) +
        " ms</td></tr>"
      );
    })
    .join("");
  bindRows((x) => {
    if (!past) return showRow(x);
    const older = historyList[historyList.indexOf(x) + 1];
    openPanel(
      "Run comparison",
      "<p>" +
        esc(x.date) +
        '</p><div class="notice">' +
        (older
          ? "Duration change from the preceding run: " +
            (x.duration - older.duration) +
            " ms"
          : "First saved run") +
        "</div>" +
        x.rows
          .map(
            (y) =>
              "<p>" +
              esc(y.name) +
              " · " +
              esc(y.status) +
              " · " +
              esc(y.ms) +
              " ms</p>",
          )
          .join(""),
    );
  });
  $("more").hidden = filtered.length <= limit;
  text(
    "count",
    filtered.length
      ? Math.min(limit, filtered.length) + " of " + filtered.length + " records"
      : "No matching checks",
  );
}
$("past").onclick = () => {
  chartHistory = true;
  render();
};
$("current").onclick = () => {
  chartHistory = false;
  render();
};
$("filter").onchange = $("search").oninput = () => {
  limit = 12;
  render();
};
$("more").onclick = () => {
  limit += 12;
  render();
};
$("play").onclick = execute;
$("help").onclick = () =>
  openPanel(
    "Explore Tracebench",
    "<p>Run checks sends six fixed requests to the sample API and exercises four DOM scenarios. No credentials are required.</p><p>Inspect a row, compare runs in History or try the selector lab. The separate Playwright report comes from a saved test run.</p>",
  );
async function route() {
  const id = location.hash.slice(1);
  if (id === "lab") {
    lab();
    history.replaceState(null, "", "#" + view);
    return;
  }
  if (id === "report" && !snapshot) {
    try {
      snapshot = await get("/results.json");
    } catch {
      text("notice", "Unable to load the saved report.");
      return;
    }
  }
  view = ["history", "report"].includes(id) ? id : "overview";
  reset();
  render();
}
window.onhashchange = route;
const initial = location.hash;
if (initial && initial !== "#overview") {
  run = historyList[0] || {
    date: new Date().toISOString(),
    rows: [],
    duration: 0,
  };
  reset();
  render();
  route();
} else execute();
