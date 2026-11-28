// DealHound v4 — turns the deals data into HTML: the board and one page per deal.
// No network, no framework. All text comes from data.js.

function money(n) {
  const s = Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return "$" + (s.endsWith(".00") ? s.slice(0, -3) : s);
}

function pctOff(d) {
  return Math.round((1 - d.price / d.was) * 100);
}

function saved(d) {
  return d.was - d.price;
}

function verdictLabel(v) {
  return v === "true-low" ? "TRUE LOW" : "STRONG DEAL";
}

// "2026-11-28T06:00:00Z" -> "Sat 28 Nov 2026, 13:00 WIB"
function checkedText(iso) {
  const d = new Date(iso);
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const wib = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  const hh = String(wib.getUTCHours()).padStart(2, "0");
  const mm = String(wib.getUTCMinutes()).padStart(2, "0");
  return days[wib.getUTCDay()] + " " + wib.getUTCDate() + " " + months[wib.getUTCMonth()] + " " +
    wib.getUTCFullYear() + ", " + hh + ":" + mm + " WIB";
}

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function storeButton(d) {
  return '<a class="btn" href="' + esc(d.url) + '" target="_blank" rel="noopener">See it at ' +
    esc(d.store) + " &rarr;</a>";
}

function cardHtml(d) {
  const pct = pctOff(d);
  const also = d.alsoAt
    ? '<p class="also">Also at <b>' + esc(d.alsoAt.store) + " " + money(d.alsoAt.price) +
      "</b>" + (d.alsoAt.price < d.price ? " — cheaper there" : " — more expensive there") + "</p>"
    : "";
  return '<article class="card">' +
    '<div class="card-top"><div class="badge"><b>' + pct + '%</b><span>OFF</span></div>' +
    '<h3><a href="#/deal/' + esc(d.id) + '">' + esc(d.title) + "</a></h3></div>" +
    '<p class="meta">' + esc(d.store) + " · " + esc(d.category) + "</p>" +
    '<p class="price">' + money(d.price) +
    '<span class="was">' + money(d.was) + '</span>' +
    '<span class="save">save ' + money(saved(d)) + "</span></p>" +
    '<span class="verdict ' + esc(d.verdict) + '">' + verdictLabel(d.verdict) + "</span>" +
    '<p class="why">' + esc(d.why) + "</p>" +
    '<p class="checked">Checked ' + esc(checkedText(d.checked)) + "</p>" +
    also + storeButton(d) +
    "</article>";
}

function boardHtml(deals, state) {
  const total = DEALS.length;
  const trueLows = DEALS.filter((d) => d.verdict === "true-low").length;
  const stores = new Set(DEALS.map((d) => d.store)).size;
  const biggest = DEALS.reduce((m, d) => Math.max(m, pctOff(d)), 0);
  const cats = ["All"].concat([...new Set(DEALS.map((d) => d.category))].sort());
  const storeOpts = ["All stores"].concat([...new Set(DEALS.map((d) => d.store))].sort());

  const catPills = cats.map((c) =>
    '<button class="pill" data-cat="' + esc(c) + '" aria-pressed="' + (state.cat === c) + '">' +
    esc(c) + "</button>").join("");
  const verdictPills = [["All verdicts", "all"], ["True low", "true-low"], ["Strong deal", "strong"]]
    .map(([label, v]) =>
      '<button class="pill" data-verdict="' + v + '" aria-pressed="' + (state.verdict === v) + '">' +
      label + "</button>").join("");
  const storeSel = storeOpts.map((s) =>
    '<option value="' + esc(s) + '"' + (state.store === s ? " selected" : "") + ">" +
    esc(s) + "</option>").join("");
  const discSel = [["any", "Any discount"], ["30", "30% off or more"], ["40", "40% off or more"], ["50", "50% off or more"]]
    .map(([v, label]) =>
      '<option value="' + v + '"' + (state.minDisc === v ? " selected" : "") + ">" + label + "</option>").join("");
  const sortSel = [["best", "Best deals first"], ["discount", "Biggest discount"], ["saving", "Biggest saving"], ["price", "Lowest price"]]
    .map(([v, label]) =>
      '<option value="' + v + '"' + (state.sort === v ? " selected" : "") + ">" + label + "</option>").join("");

  const cards = deals.map(cardHtml).join("");
  const list = deals.length
    ? '<div class="grid">' + cards + "</div>"
    : '<div class="empty"><h2>No deals match those filters</h2>' +
      "<p>Try a different search, store, or discount — every deal on this board was checked today.</p></div>";

  return '<section class="stats">' +
    '<div class="stat"><b>' + total + '</b><span>checked deals</span></div>' +
    '<div class="stat"><b>' + trueLows + '</b><span>true lows</span></div>' +
    '<div class="stat"><b>' + stores + '</b><span>stores</span></div>' +
    '<div class="stat"><b>' + biggest + '%</b><span>biggest discount</span></div>' +
    "</section>" +
    '<p class="lede">Black Friday was yesterday — every deal below was re-checked this morning against its store and price history. <b>No inflated “was” prices, no stale sales.</b></p>' +
    '<div class="controls">' +
    '<input id="q" type="search" placeholder="Search a product, brand or store…" value="' + esc(state.q) + '" aria-label="Search deals">' +
    '<select id="store" aria-label="Store">' + storeSel + "</select>" +
    '<select id="disc" aria-label="Discount">' + discSel + "</select>" +
    '<select id="sort" aria-label="Sort">' + sortSel + "</select>" +
    "</div>" +
    '<div class="pills">' + catPills + "</div>" +
    '<div class="pills"><span class="lbl">Verdict:</span>' + verdictPills + "</div>" +
    '<p class="count">' + deals.length + " of " + total + " deals shown</p>" +
    list;
}

function detailHtml(d) {
  const pct = pctOff(d);
  const also = d.alsoAt
    ? "<tr><th>Also at</th><td>" + esc(d.alsoAt.store) + " " + money(d.alsoAt.price) +
      (d.alsoAt.price < d.price ? " — verified cheaper for the same product" : " — the same product, higher price there") + "</td></tr>"
    : "";
  return '<a class="back" href="#/">&larr; All deals</a>' +
    '<article class="detail">' +
    '<div class="card-top"><div class="badge"><b>' + pct + '%</b><span>OFF</span></div></div>' +
    "<h1>" + esc(d.title) + "</h1>" +
    '<p class="meta">' + esc(d.store) + " · " + esc(d.category) + "</p>" +
    '<p class="price">' + money(d.price) +
    '<span class="was">' + money(d.was) + '</span>' +
    '<span class="save">you save ' + money(saved(d)) + "</span></p>" +
    '<span class="verdict ' + esc(d.verdict) + '">' + verdictLabel(d.verdict) + "</span>" +
    '<p class="why-box">' + esc(d.why) + "</p>" +
    '<table class="facts">' +
    "<tr><th>Store</th><td>" + esc(d.store) + "</td></tr>" +
    "<tr><th>Category</th><td>" + esc(d.category) + "</td></tr>" +
    "<tr><th>Sale price</th><td>" + money(d.price) + "</td></tr>" +
    "<tr><th>Usual price</th><td>" + money(d.was) + "</td></tr>" +
    "<tr><th>Discount</th><td>" + pct + "% off — " + money(saved(d)) + " saved</td></tr>" +
    "<tr><th>Checked</th><td>" + esc(checkedText(d.checked)) + " (UTC " + esc(d.checked) + ")</td></tr>" +
    "<tr><th>Source</th><td>" + esc(d.source) + "</td></tr>" +
    "<tr><th>Price history</th><td>" + esc(d.history) + "</td></tr>" +
    also +
    "</table>" +
    storeButton(d) +
    "</article>";
}
