// DealHound v4 — routing, search, filters, sorting. Hash routes only, no network.
// Board: #/ — Detail: #/deal/<id>

const DEFAULT_STATE = { q: "", cat: "All", verdict: "all", store: "All stores", minDisc: "any", sort: "best" };
let state = { ...DEFAULT_STATE };

function dealScore(d) {
  // Best deals first: true lows before strong deals, then the biggest discount.
  return (d.verdict === "true-low" ? 0 : 1) * 1000 - pctOff(d);
}

function applyFilters() {
  const q = state.q.trim().toLowerCase();
  let list = DEALS.filter((d) => {
    if (state.cat !== "All" && d.category !== state.cat) return false;
    if (state.verdict !== "all" && d.verdict !== state.verdict) return false;
    if (state.store !== "All stores" && d.store !== state.store) return false;
    if (state.minDisc !== "any" && pctOff(d) < Number(state.minDisc)) return false;
    if (q) {
      const hay = (d.title + " " + d.store + " " + d.category).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  if (state.sort === "best") list = list.slice().sort((a, b) => dealScore(a) - dealScore(b));
  else if (state.sort === "discount") list = list.slice().sort((a, b) => pctOff(b) - pctOff(a));
  else if (state.sort === "saving") list = list.slice().sort((a, b) => saved(b) - saved(a));
  else if (state.sort === "price") list = list.slice().sort((a, b) => a.price - b.price);
  return list;
}

function renderBoard() {
  const view = document.getElementById("view");
  view.innerHTML = boardHtml(applyFilters(), state);
  const q = document.getElementById("q");
  q.addEventListener("input", () => { state.q = q.value; refreshBoard(); });
  document.getElementById("store").addEventListener("change", (e) => { state.store = e.target.value; refreshBoard(); });
  document.getElementById("disc").addEventListener("change", (e) => { state.minDisc = e.target.value; refreshBoard(); });
  document.getElementById("sort").addEventListener("change", (e) => { state.sort = e.target.value; refreshBoard(); });
  view.querySelectorAll("[data-cat]").forEach((b) =>
    b.addEventListener("click", () => { state.cat = b.dataset.cat; renderBoard(); }));
  view.querySelectorAll("[data-verdict]").forEach((b) =>
    b.addEventListener("click", () => { state.verdict = b.dataset.verdict; renderBoard(); }));
  // Keep the cursor at the end of the search box after a re-render.
  if (document.activeElement === q) { /* focus stays on the input */ }
}

function refreshBoard() {
  // Re-render the list without losing the search focus: rebuild only the
  // grid + count when the query changes, full render otherwise.
  const view = document.getElementById("view");
  const active = document.activeElement;
  const wasSearching = active && active.id === "q";
  const pos = wasSearching ? active.selectionStart : 0;
  renderBoard();
  if (wasSearching) {
    const next = document.getElementById("q");
    next.focus();
    next.setSelectionRange(pos, pos);
  }
}

function renderDetail(id) {
  const deal = DEALS.find((d) => d.id === id);
  const view = document.getElementById("view");
  if (!deal) {
    view.innerHTML = '<div class="empty"><h2>Deal not found</h2>' +
      '<p><a href="#/">Back to all deals</a></p></div>';
    return;
  }
  view.innerHTML = detailHtml(deal);
}

function route() {
  const hash = location.hash || "#/";
  const m = hash.match(/^#\/deal\/([a-z0-9-]+)$/);
  if (m) renderDetail(m[1]);
  else renderBoard();
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", route);
route();
