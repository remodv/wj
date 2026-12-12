"use strict";
(() => {
const TYPE = { pdf: "ملف PDF", image: "صورة", audio: "ملف صوتي", video: "فيديو", zip: "أرشيف ZIP", "7z": "أرشيف 7z" };
// PDF.js 4.x is shipped as ES modules. Pinned version; loaded on first preview only.
const PDFJS_ROOT = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/";
let pdfLibPromise = null;
function loadPdfLib() {
  if (!pdfLibPromise) {
    pdfLibPromise = import(PDFJS_ROOT + "build/pdf.min.mjs").then(lib => {
      lib.GlobalWorkerOptions.workerSrc = PDFJS_ROOT + "build/pdf.worker.min.mjs";
      return lib;
    });
    pdfLibPromise.catch(() => { pdfLibPromise = null; });
  }
  return pdfLibPromise;
}

const el = (t, a = {}, ...k) => {
  const e = document.createElement(t);
  for (const [x, v] of Object.entries(a)) {
    if (x === "text") e.textContent = v;
    else if (x.startsWith("on")) e.addEventListener(x.slice(2), v);
    else e.setAttribute(x, v);
  }
  k.flat().forEach(c => { if (c != null && c !== false) e.append(c); });
  return e;
};
const ic = n => el("span", { class: "material-icons-round", "aria-hidden": "true", text: n });
const stripExt = n => n.replace(/\.[^.]+$/, "");
const fileUrl = f => `${SB_URL}/storage/v1/object/public/files/${f.storage_path.split("/").map(encodeURIComponent).join("/")}`;
const byOrder = (a, b) => (b.d.pinned - a.d.pinned) || (a.d.sort_order - b.d.sort_order);

let folders = [], files = [], cur = null, crumbEl, listEl, stateEl, offlineEl, layer, toastEl, mounted = false;

/* ---------- layer: modal + toast, attached to body ---------- */
function ensureLayer() {
  if (layer) return;
  layer = el("div", { class: "wjf wjf-layer" });
  toastEl = el("div", { class: "toast", role: "status" });
  layer.append(toastEl);
  document.body.append(layer);
  buildPv();
}
function toast(msg, err) {
  ensureLayer();
  toastEl.textContent = msg;
  toastEl.className = "toast on" + (err ? " err" : "");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => toastEl.className = "toast" + (err ? " err" : ""), 2400);
}

/* ---------- list ---------- */
function here() {
  if (cur) {
    const folder = folders.find(f => f.id === cur);
    return { folder, items: files.filter(f => f.folder_id === cur).map(d => ({ kind: "file", d })).sort(byOrder) };
  }
  return {
    folder: null,
    items: [...folders.map(d => ({ kind: "folder", d })), ...files.filter(f => !f.folder_id).map(d => ({ kind: "file", d }))].sort(byOrder)
  };
}

function card({ kind, d }, i) {
  const style = `--i:${i}`;
  if (kind === "folder") {
    const n = files.filter(f => f.folder_id === d.id).length;
    return el("li", { class: "card folder" + (d.pinned ? " pinned" : ""), style },
      el("button", { class: "open", type: "button", onclick: () => { cur = d.id; render(); } },
        ic("folder"),
        el("div", { class: "txt" }, el("h3", { text: d.name }), el("small", { text: `${n} ${n === 1 ? "ملف" : "ملفات"}` }))),
      d.pinned ? ic("push_pin") : null);
  }
  return el("li", { class: "card file" + (d.pinned ? " pinned" : ""), style },
    el("div", { class: "txt" }, el("h3", { text: stripExt(d.name) }), el("small", { text: TYPE[d.file_type] || "" })),
    el("div", { class: "acts" },
      d.pinned ? ic("push_pin") : null,
      d.file_type === "pdf" ? el("button", { class: "icon", type: "button", "aria-label": "معاينة", onclick: () => openPdf(d) }, ic("visibility")) : null,
      el("button", { class: "icon", type: "button", "aria-label": "تحميل", onclick: () => download(d) }, ic("download"))));
}

function skeleton() {
  return Array.from({ length: 5 }, (_, i) => el("li", { class: "sk", style: `animation-delay:${i * 90}ms` }));
}

function render() {
  const { folder, items } = here();
  crumbEl.replaceChildren(...(folder
    ? [el("button", { class: "back", type: "button", onclick: () => { cur = null; render(); } }, ic("arrow_forward"), "الرئيسية"), el("b", { text: folder.name })]
    : [el("b", { text: "الرئيسية" })]));
  listEl.replaceChildren(...items.map(card));
  stateEl.hidden = items.length > 0;
  stateEl.replaceChildren();
  if (!items.length) {
    stateEl.append(ic(folder ? "folder_open" : "library_books"), el("div", { text: folder ? "هذا المجلد فارغ حالياً" : "لا توجد ملفات بعد" }));
  }
}

function showLoader(name) {
  ensureLayer();
  const fill = el("i");
  const pct = el("small", { text: "" });
  const box = el("div", { class: "wjf wjf-pv open dl-layer" },
    el("div", { class: "sheet small dl-card", role: "status", "aria-live": "polite" },
      el("span", { class: "spin big" }),
      el("h2", { text: "جارٍ جلب الملف…" }),
      el("p", { class: "dl-name", text: stripExt(name) }),
      el("div", { class: "bar" }, fill),
      pct));
  layer.append(box);
  return {
    set(p) {
      if (p == null) { fill.style.width = "35%"; fill.classList.add("indet"); pct.textContent = ""; return; }
      fill.style.width = (p * 100).toFixed(0) + "%";
      pct.textContent = Math.round(p * 100) + "%";
    },
    close() { box.classList.remove("open"); setTimeout(() => box.remove(), 250); }
  };
}

async function download(f) {
  if (!navigator.onLine) { toast("لا يوجد اتصال بالإنترنت، لا يمكن تحميل الملف", true); return; }
  const o = showLoader(f.name);
  try {
    const r = await fetch(fileUrl(f));
    if (!r.ok) throw new Error(r.status);
    const total = Number(r.headers.get("content-length")) || f.size_bytes || 0;
    const reader = r.body ? r.body.getReader() : null;
    let blob;
    if (reader) {
      const chunks = []; let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); got += value.length;
        o.set(total ? Math.min(1, got / total) : null);
      }
      blob = new Blob(chunks);
    } else {
      o.set(null);
      blob = await r.blob();
    }
    const url = URL.createObjectURL(blob);
    const a = el("a", { href: url, download: f.name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    o.close();
    toast("تم تجهيز الملف");
  } catch {
    o.close();
    toast("تعذّر تحميل الملف، حاول مرة أخرى", true);
  }
}

/* ---------- PDF viewer ---------- */
let pv, stage, canvas, skel, pvTitle, pvCount, pvPrev, pvNext, doc = null, page = 1;
let z = 1, S = 1, X = 0, Y = 0, cw = 0, ch = 0, token = 0, closeTimer = 0;
const ptrs = new Map();
let pinch = null, drag = null, lastTap = { t: 0, x: 0, y: 0 };

function buildPv() {
  stage = el("div", { class: "stage" });
  canvas = el("canvas");
  skel = el("div", { class: "skel" }, el("div", { class: "pulse" }), el("span", { text: "جارٍ تجهيز المعاينة…" }));
  stage.append(canvas, skel);
  pvTitle = el("h2", { id: "pv-title" });
  pvCount = el("span", { class: "count" });
  pvPrev = el("button", { class: "btn", type: "button", onclick: () => turn(-1) }, ic("chevron_right"), "السابقة");
  pvNext = el("button", { class: "btn", type: "button", onclick: () => turn(1) }, "التالية", ic("chevron_left"));
  const close = el("button", { class: "icon", type: "button", "aria-label": "إغلاق", onclick: closePdf }, ic("close"));
  const sheet = el("div", { class: "sheet", role: "dialog", "aria-modal": "true", "aria-labelledby": "pv-title" },
    el("div", { class: "sheet-head" }, pvTitle, close),
    stage,
    el("div", { class: "sheet-foot" }, pvNext, pvCount, pvPrev),
    el("div", { class: "actions" }, el("button", { class: "btn ghost", type: "button", onclick: closePdf }, "إغلاق")));
  pv = el("div", { class: "wjf wjf-pv", hidden: "" }, sheet);
  pv.addEventListener("click", e => { if (e.target === pv) closePdf(); });
  layer.append(pv);

  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("pointercancel", onUp);
  stage.addEventListener("wheel", onWheel, { passive: false });
  document.addEventListener("keydown", e => {
    if (!pv || pv.hidden) return;
    if (e.key === "Escape") closePdf();
    if (e.key === "ArrowLeft") turn(-1);
    if (e.key === "ArrowRight") turn(1);
  });
}

const rect = () => stage.getBoundingClientRect();
const pt = e => { const r = rect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
const mid = () => { const [a, b] = [...ptrs.values()].map(pt); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
const dist = () => { const [a, b] = [...ptrs.values()].map(pt); return Math.hypot(a.x - b.x, a.y - b.y); };

function clampXY() {
  const sw = stage.clientWidth, sh = stage.clientHeight, W = cw * S, H = ch * S;
  X = W <= sw ? (sw - W) / 2 : Math.min(0, Math.max(sw - W, X));
  Y = H <= sh ? (sh - H) / 2 : Math.min(0, Math.max(sh - H, Y));
}
function apply() { canvas.style.transform = `translate(${X}px,${Y}px) scale(${S})`; }

function onDown(e) {
  ptrs.set(e.pointerId, e);
  stage.setPointerCapture(e.pointerId);
  if (ptrs.size === 1) drag = { start: pt(e), moved: 0, X0: X, Y0: Y, t: Date.now() };
  if (ptrs.size === 2) {
    pinch = { d0: dist(), S0: S, X0: X, Y0: Y, m0: mid() };
    drag = null;
  }
}
function onMove(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, e);
  if (pinch && ptrs.size >= 2) {
    const r = dist() / pinch.d0;
    const newS = Math.min(4 / z, Math.max(1 / z, pinch.S0 * r));
    const k = newS / pinch.S0, m = mid();
    X = m.x - (pinch.m0.x - pinch.X0) * k;
    Y = m.y - (pinch.m0.y - pinch.Y0) * k;
    S = newS;
    pinch.last = m;
    clampXY(); apply();
  } else if (drag && ptrs.size === 1) {
    const p = pt(e);
    const dx = p.x - drag.start.x, dy = p.y - drag.start.y;
    drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    X = drag.X0 + dx; Y = drag.Y0 + dy;
    clampXY(); apply();
  }
}
function onUp(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (pinch) {
    if (ptrs.size < 2) {
      const at = pinch.last || pinch.m0;
      pinch = null;
      const target = Math.min(4, Math.max(1, z * S));
      if (Math.abs(target - z) > 0.02) {
        const u = (at.x - X) / (cw * S), v = (at.y - Y) / (ch * S);
        z = target;
        renderPage({ mx: at.x, my: at.y, u, v });
      } else { S = 1; clampXY(); apply(); }
    }
    return;
  }
  if (drag && ptrs.size === 0) {
    const quick = drag.moved < 10 && Date.now() - drag.t < 300;
    if (quick) {
      const p = pt(e);
      const isDouble = Date.now() - lastTap.t < 320 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 40;
      lastTap = { t: isDouble ? 0 : Date.now(), x: p.x, y: p.y };
      if (isDouble) {
        if (z > 1) renderPage(null, 1);
        else {
          const u = (p.x - X) / (cw * S), v = (p.y - Y) / (ch * S);
          renderPage({ mx: p.x, my: p.y, u, v }, 2.5);
        }
      }
    }
    drag = null;
  }
}
function onWheel(e) {
  e.preventDefault();
  const f = e.deltaY < 0 ? 1.12 : 0.9;
  const target = Math.min(4, Math.max(1, z * f));
  if (Math.abs(target - z) < 0.01) return;
  const p = pt(e);
  const u = (p.x - X) / (cw * S), v = (p.y - Y) / (ch * S);
  renderPage({ mx: p.x, my: p.y, u, v }, target);
}

async function renderPage(anchor, newZ) {
  if (newZ) z = newZ;
  const my = ++token;
  stage.classList.add("busy");
  const pg = await doc.getPage(page);
  if (my !== token) return;
  const sw = stage.clientWidth;
  const base = (sw - 24) / pg.getViewport({ scale: 1 }).width;
  const vp = pg.getViewport({ scale: Math.max(0.2, base) * z });
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const c = el("canvas");
  c.width = Math.floor(vp.width * dpr);
  c.height = Math.floor(vp.height * dpr);
  c.style.width = vp.width + "px";
  c.style.height = vp.height + "px";
  const ctx = c.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  try { await pg.render({ canvasContext: ctx, viewport: vp }).promise; } catch { stage.classList.remove("busy"); return; }
  if (my !== token) return;
  canvas.replaceWith(c);
  canvas = c;
  cw = vp.width; ch = vp.height; S = 1;
  if (anchor) { X = anchor.mx - anchor.u * cw; Y = anchor.my - anchor.v * ch; }
  else { X = (stage.clientWidth - cw) / 2; Y = 0; }
  clampXY(); apply();
  skel.hidden = true;
  stage.classList.remove("busy");
  pvCount.textContent = `${page} / ${doc.numPages}`;
  pvPrev.disabled = page <= 1;
  pvNext.disabled = page >= doc.numPages;
}

function turn(d) {
  if (!doc) return;
  const next = page + d;
  if (next < 1 || next > doc.numPages) return;
  page = next; z = 1;
  renderPage(null);
}

async function openPdf(f) {
  ensureLayer();
  clearTimeout(closeTimer);
  pvTitle.textContent = stripExt(f.name);
  pvCount.textContent = "";
  skel.hidden = false;
  canvas.style.transform = "";
  canvas.style.width = "0px"; canvas.style.height = "0px";
  pv.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => pv.classList.add("open")));
  try {
    const pdfjsLib = await loadPdfLib();
    doc = await pdfjsLib.getDocument({
      url: fileUrl(f),
      cMapUrl: PDFJS_ROOT + "cmaps/",
      cMapPacked: true,
      standardFontDataUrl: PDFJS_ROOT + "standard_fonts/",
      // Security: disable eval-based code paths in PDF.js (mitigates CVE-2024-4367).
      isEvalSupported: false
    }).promise;
    page = 1; z = 1;
    await renderPage(null);
  } catch {
    toast("تعذّر فتح المعاينة، يمكنك التحميل بدلاً منها", true);
    closePdf();
  }
}

function closePdf() {
  if (!pv || pv.hidden) return;
  token++;
  pv.classList.remove("open");
  ptrs.clear(); pinch = null; drag = null;
  closeTimer = setTimeout(() => { pv.hidden = true; }, 260);
  const d = doc; doc = null;
  if (d) setTimeout(() => d.destroy(), 300);
}

/* ---------- data ---------- */
async function api(p) {
  const r = await fetch(`${SB_URL}/rest/v1/${p}`, { headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY } });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

async function load() {
  stateEl.hidden = true;
  listEl.replaceChildren(...skeleton());
  try {
    [folders, files] = await Promise.all([api("folders?select=*&order=sort_order"), api("files?select=*&order=sort_order")]);
    render();
  } catch {
    listEl.replaceChildren();
    stateEl.hidden = false;
    stateEl.replaceChildren(ic(navigator.onLine ? "cloud_off" : "wifi_off"), el("div", { text: navigator.onLine ? "تعذّر تحميل الملفات، تحقق من الاتصال" : "لا يوجد اتصال بالإنترنت" }),
      el("button", { class: "btn", type: "button", style: "margin-top:12px", onclick: load }, ic("refresh"), "إعادة المحاولة"));
  }
}

function mount(root) {
  if (mounted || !root) return;
  mounted = true;
  root.classList.add("wjf");
  crumbEl = el("nav", { class: "crumb" });
  listEl = el("ul", { class: "grid" });
  stateEl = el("div", { class: "state" });
  offlineEl = el("div", { class: "offline", role: "alert" }, ic("wifi_off"), el("span", { text: "لا يوجد اتصال بالإنترنت. تعذّر تحديث الملفات وتحميلها حتى يعود الاتصال." }));
  offlineEl.hidden = navigator.onLine;
  root.append(offlineEl, crumbEl, listEl, stateEl);
  window.addEventListener("offline", () => { offlineEl.hidden = false; });
  window.addEventListener("online", () => { offlineEl.hidden = true; load(); });
  ensureLayer();
  load();
}

window.WJFiles = { mount, toast };
})();
