"use strict";
const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const BUCKET = "files";
const MAX_MB = 40;
const TYPE_BY_EXT = { pdf: "pdf", jpg: "image", jpeg: "image", png: "image", gif: "image", webp: "image", mp3: "audio", m4a: "audio", wav: "audio", ogg: "audio", aac: "audio", mp4: "video", webm: "video", mov: "video", mkv: "video", zip: "zip", "7z": "7z" };
const TYPE_LABEL = { pdf: "ملف PDF", image: "صورة", audio: "ملف صوتي", video: "فيديو", zip: "أرشيف ZIP", "7z": "أرشيف 7z" };
const RPC = {
  subs: { label: "مادة", save: "admin_save_subject", del: "admin_delete_subject" },
  roles: { label: "منصب", save: "admin_save_role", del: "admin_delete_role" },
  pubs: { label: "ناشر", save: "admin_save_supervisor", del: "admin_delete_supervisor" }
};
const MSG = { saved: "تم الحفظ", deleted: "تم الحذف", duplicate: "هذا الاسم موجود مسبقاً", wrong: "ليست لديك صلاحية", locked: "محاولات كثيرة، حاول لاحقاً", bad_data: "البيانات غير صالحة" };

const $ = id => document.getElementById(id);
const sb = supabase.createClient(SB_URL, SB_KEY, { auth: { storageKey: "wj-admin-auth", persistSession: true, autoRefreshToken: true } });
const PW = ""; // التحقق يتم عبر جلسة المدير، لا كلمة مرور
let subjects = [], roles = [], supers = [], folders = [], files = [], cur = null, dataKind = "subs";

function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  }
  kids.flat().forEach(c => { if (c != null && c !== false) e.append(c); });
  return e;
}
const ic = n => h("span", { class: "material-icons-round", "aria-hidden": "true", text: n });
const stripExt = n => n.replace(/\.[^.]+$/, "");

function toast(msg, err) {
  const t = $("toast");
  t.textContent = msg; t.className = "toast on" + (err ? " err" : "");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.className = "toast", 2400);
}

/* ---------- dialogs ---------- */
const textF = (key, label, value = "", extra = {}) => {
  const input = h("input", { type: "text", value, ...extra });
  return { key, node: h("label", { class: "field" }, h("span", { text: label }), input), value: () => input.value.trim() };
};
const selF = (key, label, options, value = "") => {
  const sel = h("select", {}, options.map(o => h("option", { value: o.value, text: o.label })));
  sel.value = value;
  return { key, node: h("label", { class: "field" }, h("span", { text: label }), sel), value: () => sel.value };
};
function dialog({ title, fields = [], ok = "حفظ", danger = false, validate }) {
  return new Promise(resolve => {
    const err = h("p", { class: "err" });
    let done = () => {};
    const form = h("form", { class: "sheet small" },
      h("h2", { text: title }),
      ...fields.map(f => f.node),
      err,
      h("div", { class: "actions" },
        h("button", { class: "btn ghost", type: "button", onclick: () => done(null) }, "إلغاء"),
        h("button", { class: "btn " + (danger ? "danger" : "pri"), type: "submit" }, ok)));
    const bg = h("div", { class: "wjf wjf-pv open" }, form);
    done = v => { bg.remove(); resolve(v); };
    bg.addEventListener("click", e => { if (e.target === bg) done(null); });
    form.addEventListener("submit", e => {
      e.preventDefault();
      const vals = Object.fromEntries(fields.map(f => [f.key, f.value()]));
      const msg = validate ? validate(vals) : "";
      if (msg) { err.textContent = msg; return; }
      done(vals);
    });
    document.body.append(bg);
    const first = form.querySelector("input,select");
    if (first) first.focus();
  });
}

/* ---------- auth ---------- */
function showLogin(msg = "") {
  $("login").hidden = false; $("app").hidden = true; $("logout").hidden = true;
  $("login-err").textContent = msg;
}

async function enter(user) {
  if (user.id !== ADMIN_UID) {
    await sb.auth.signOut();
    showLogin("هذا الحساب ليس حساب المدير");
    return;
  }
  $("login").hidden = true; $("app").hidden = false; $("logout").hidden = false;
  tab("sched");
}

$("login-form").addEventListener("submit", async e => {
  e.preventDefault();
  const go = $("l-go");
  $("login-err").textContent = "";
  go.setAttribute("aria-busy", "true");
  go.querySelector(".label").replaceChildren(h("span", { class: "spin" }));
  const { data, error } = await sb.auth.signInWithPassword({ email: $("l-email").value.trim(), password: $("l-pass").value });
  go.removeAttribute("aria-busy");
  go.querySelector(".label").textContent = "دخول";
  if (error || !data.user) { $("login-err").textContent = "البريد أو كلمة المرور غير صحيحة"; return; }
  await enter(data.user);
});
$("logout").onclick = async () => { await sb.auth.signOut(); location.reload(); };

/* ---------- tabs ---------- */
function tab(name) {
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("on", b.dataset.tab === name));
  ["sched", "data", "appts", "files"].forEach(n => { $("t-" + n).hidden = n !== name; });
  if (name === "sched") renderSched();
  if (name === "data") renderData();
  if (name === "appts") renderAppts();
  if (name === "files") loadFiles();
}
document.querySelectorAll(".tab").forEach(b => b.addEventListener("click", () => tab(b.dataset.tab)));

async function loadRefs() {
  const [a, b, c] = await Promise.all([
    sb.from("subjects").select("id,name").order("id"),
    sb.from("roles").select("id,name").order("id"),
    sb.from("supervisors").select("id,name,username,role_id,role:roles(name)").order("id")
  ]);
  subjects = a.data || []; roles = b.data || []; supers = c.data || [];
}

/* ---------- schedule ---------- */
let curDay = 0, schedToken = 0, dataToken = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
const skel = (n, hgt = 56) => Array.from({ length: n }, (_, i) => h("div", { class: "sk", style: `height:${hgt}px;animation-delay:${i * 90}ms;margin-bottom:10px` }));

function pickerDialog({ title, options, current }) {
  return new Promise(resolve => {
    const done = v => { bg.remove(); resolve(v); };
    const list = h("div", { class: "optlist" }, options.map(o =>
      h("button", { class: "opt" + (o === current ? " sel" : ""), type: "button", onclick: () => done(o) }, h("span", { text: o }), o === current ? ic("check") : null)));
    const sheet = h("div", { class: "sheet small" }, h("h2", { text: title }), list,
      h("div", { class: "actions" }, h("button", { class: "btn ghost", type: "button", onclick: () => done(null) }, "إلغاء")));
    const bg = h("div", { class: "wjf wjf-pv open" }, sheet);
    bg.addEventListener("click", e => { if (e.target === bg) done(null); });
    document.body.append(bg);
  });
}

function lessonRow(i, value, names) {
  const inp = h("input", { type: "text", id: "l" + i, readonly: true, "aria-label": "الدرس " + i });
  inp.value = value;
  inp.addEventListener("click", async () => {
    if (!inp.hasAttribute("readonly")) return;
    const opts = [...new Set([...names, inp.value])];
    const v = await pickerDialog({ title: `الدرس ${i}: اختر المادة`, options: opts, current: inp.value });
    if (v != null) inp.value = v;
  });
  inp.addEventListener("blur", () => inp.setAttribute("readonly", ""));
  const pen = h("button", { class: "icon", type: "button", "aria-label": "كتابة يدوية", onclick: () => {
    inp.removeAttribute("readonly"); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
  } }, ic("edit"));
  return h("div", { class: "lrow" }, h("span", { class: "num", text: String(i) }), inp, pen);
}

async function renderSched() {
  const days = $("days");
  if (!days.children.length) {
    DAYS.forEach((d, i) => days.append(h("button", { class: "chip" + (i === curDay ? " on" : ""), type: "button", "data-i": String(i), onclick: () => {
      curDay = i;
      [...days.children].forEach(c => c.classList.toggle("on", +c.dataset.i === i));
      renderSched();
    } }, d)));
  }
  const my = ++schedToken;
  $("lessons").replaceChildren(...skel(6));
  $("save-sched").disabled = true;
  const res = await Promise.all([loadRefs(), sb.from("schedule").select("*"), wait(700)]);
  if (my !== schedToken) return;
  const row = (res[1].data || []).find(r => r.day_index === curDay);
  const names = ["لا يوجد", ...subjects.map(s => s.name)];
  $("lessons").replaceChildren(...[1, 2, 3, 4, 5, 6].map(i => lessonRow(i, (row && row["l" + i]) || "لا يوجد", names)));
  $("save-sched").disabled = false;
}

$("save-sched").onclick = async () => {
  const btn = $("save-sched");
  const vals = [1, 2, 3, 4, 5, 6].map(i => $("l" + i).value.trim() || "لا يوجد");
  btn.disabled = true;
  const { data, error } = await sb.rpc("save_schedule", { pw: PW, day_idx: curDay, lessons: vals });
  btn.disabled = false;
  if (error || data !== "saved") { toast(MSG[data] || "تعذّر الحفظ", true); return; }
  toast(`تم حفظ جدول يوم ${DAYS[curDay]}`);
};

/* ---------- data ---------- */
async function callRpc(fn, args) {
  const { data, error } = await sb.rpc(fn, args);
  if (error) { toast("تعذّر الاتصال", true); return; }
  if (data === "saved" || data === "deleted") { toast(MSG[data]); renderData(); return; }
  toast(MSG[data] || "بيانات غير صالحة", true);
}

async function renderData() {
  const my = ++dataToken;
  const ul = $("data-list");
  ul.replaceChildren(...skel(4, 64).map(x => h("li", {}, x)));
  await Promise.all([loadRefs(), wait(700)]);
  if (my !== dataToken) return;
  const rows = dataKind === "subs" ? subjects : dataKind === "roles" ? roles : supers;
  ul.replaceChildren(...rows.map((r, i) => h("li", { class: "row", style: `animation-delay:${i * 45}ms` },
    h("div", { class: "txt" },
      h("b", { text: r.name }),
      dataKind === "pubs" ? h("small", { text: [r.username, r.role && r.role.name].filter(Boolean).join(" • ") }) : null),
    h("button", { class: "icon", type: "button", "aria-label": "تعديل", onclick: () => editRow(r) }, ic("edit")),
    h("button", { class: "icon danger", type: "button", "aria-label": "حذف", onclick: () => delRow(r) }, ic("delete")))));
  if (!rows.length) ul.append(h("li", { class: "state", text: "لا توجد عناصر" }));
}
$("data-kind").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  dataKind = b.dataset.k;
  [...$("data-kind").children].forEach(c => c.classList.toggle("on", c === b));
  renderData();
});
$("data-add").onclick = () => editRow(null);

async function editRow(r) {
  const kind = dataKind, m = RPC[kind];
  const fields = [textF("name", "الاسم", r ? r.name : "")];
  if (kind === "pubs") {
    fields.push(textF("username", "اليوزر (تيليجرام)", r ? r.username : "", { dir: "ltr", placeholder: "@username" }));
    fields.push(selF("role", "المنصب", [{ value: "", label: "بدون منصب" }, ...roles.map(x => ({ value: String(x.id), label: x.name }))], r && r.role_id ? String(r.role_id) : ""));
  }
  const v = await dialog({ title: (r ? "تعديل " : "إضافة ") + m.label, fields, validate: x => x.name ? "" : "الاسم مطلوب" });
  if (!v) return;
  const args = { pw: PW, p_id: r ? r.id : null, p_name: v.name };
  if (kind === "pubs") { args.p_username = v.username; args.p_role_id = v.role ? +v.role : null; }
  await callRpc(m.save, args);
}

async function delRow(r) {
  const v = await dialog({ title: `حذف "${r.name}"؟`, ok: "حذف", danger: true });
  if (!v) return;
  await callRpc(RPC[dataKind].del, { pw: PW, p_id: r.id });
}

/* ---------- appointments ---------- */
let apptToken = 0;
const fmtDate = d => { try { return new Date(d + "T00:00:00").toLocaleDateString("ar", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); } catch { return d; } };

async function renderAppts() {
  const my = ++apptToken;
  const ul = $("appt-list");
  ul.replaceChildren(...skel(3, 64).map(x => h("li", {}, x)));
  const [{ data, error }] = await Promise.all([
    sb.from("appointments").select("id,title,appt_date").order("appt_date", { ascending: false }),
    wait(600)
  ]);
  if (my !== apptToken) return;
  if (error) { ul.replaceChildren(h("li", { class: "state", text: "تعذّر تحميل المواعيد: " + (error.message || "") })); return; }
  const rows = data || [];
  ul.replaceChildren(...rows.map((a, i) => h("li", { class: "row", style: `animation-delay:${i * 45}ms` },
    h("div", { class: "txt" }, h("b", { text: a.title }), h("small", { text: fmtDate(a.appt_date) })),
    h("button", { class: "icon", type: "button", "aria-label": "تعديل", onclick: () => editAppt(a) }, ic("edit")),
    h("button", { class: "icon danger", type: "button", "aria-label": "حذف", onclick: () => delAppt(a) }, ic("delete")))));
  if (!rows.length) ul.append(h("li", { class: "state", text: "لا توجد مواعيد بعد" }));
}

async function editAppt(a) {
  const v = await dialog({
    title: a ? "تعديل الموعد" : "إضافة موعد",
    fields: [
      textF("title", "عنوان الموعد", a ? a.title : ""),
      textF("date", "تاريخ الموعد", a ? a.appt_date : "", { type: "date" })
    ],
    validate: x => !x.title ? "اكتب عنوان الموعد" : !x.date ? "اختر تاريخ الموعد" : ""
  });
  if (!v) return;
  const args = { p_id: a ? a.id : null, p_title: v.title, p_date: v.date };
  let { data, error } = await sb.rpc("admin_save_appointment", { pw: PW, ...args });
  if (error) ({ data, error } = await sb.rpc("admin_save_appointment", args));
  if (error) { toast("تعذّر الحفظ: " + (error.message || ""), true); return; }
  // The database returns a status string. Report success only for "saved".
  if (data !== "saved") { toast(MSG[data] || "تعذّر الحفظ", true); return; }
  toast(a ? "تم حفظ التعديل" : "تمت إضافة الموعد");
  renderAppts();
}

async function delAppt(a) {
  const v = await dialog({ title: `حذف "${a.title}"؟`, ok: "حذف", danger: true });
  if (!v) return;
  const { data, error } = await sb.rpc("admin_delete_appointment", { pw: PW, p_id: a.id });
  if (error || data !== "deleted") {
    const why = error ? (error.message || "") : (MSG[data] || "");
    toast("تعذّر الحذف" + (why ? ": " + why : ""), true);
    return;
  }
  toast("تم الحذف");
  renderAppts();
}

$("ap-add").onclick = () => editAppt(null);

/* ---------- files ---------- */
async function loadFiles() {
  const [f, g] = await Promise.all([
    sb.from("folders").select("*").order("sort_order"),
    sb.from("files").select("*").order("sort_order")
  ]);
  if (f.error || g.error) { toast("تعذّر التحميل", true); return; }
  folders = f.data || []; files = g.data || [];
  renderFiles();
}

const byOrder = (a, b) => (b.d.pinned - a.d.pinned) || (a.d.sort_order - b.d.sort_order);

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

function nextOrder(folderId) {
  const list = folderId ? files.filter(f => f.folder_id === folderId) : [...folders, ...files.filter(f => !f.folder_id)];
  return list.reduce((m, x) => Math.max(m, x.sort_order), -1) + 1;
}

function renderFiles() {
  const { folder, items } = here();
  $("crumb").replaceChildren(...(folder
    ? [h("button", { class: "back", type: "button", onclick: () => { cur = null; renderFiles(); } }, ic("arrow_forward"), "الرئيسية"), h("b", { text: folder.name })]
    : [h("b", { text: "الرئيسية" })]));
  $("list").replaceChildren(...items.map(adminCard));
  $("state").textContent = items.length ? "" : (folder ? "المجلد فارغ" : "لا توجد ملفات بعد");
}

function adminCard(it) {
  const { kind, d } = it;
  const li = h("li", { class: "card " + (kind === "folder" ? "folder" : "file") + (d.pinned ? " pinned" : ""), "data-key": (kind === "folder" ? "f:" : "x:") + d.id, "data-pinned": String(!!d.pinned) });
  const group = here().items.filter(x => !!x.d.pinned === !!d.pinned);
  const pos = group.findIndex(x => x.d.id === d.id);
  const mv = h("div", { class: "mv" },
    h("button", { class: "mvb", type: "button", "aria-label": "تحريك للأعلى", disabled: pos <= 0, onclick: () => moveItem(it, -1) }, ic("keyboard_arrow_up")),
    h("button", { class: "mvb", type: "button", "aria-label": "تحريك للأسفل", disabled: pos >= group.length - 1, onclick: () => moveItem(it, 1) }, ic("keyboard_arrow_down")));
  const title = kind === "folder"
    ? h("button", { class: "open", type: "button", onclick: () => { cur = d.id; renderFiles(); } },
        ic("folder"),
        h("div", { class: "txt" }, h("h3", { text: d.name }), h("small", { text: `${files.filter(f => f.folder_id === d.id).length} ملف` })))
    : h("div", { class: "txt" }, h("h3", { text: stripExt(d.name) }), h("small", { text: TYPE_LABEL[d.file_type] || "" }));
  li.append(mv, title, h("div", { class: "acts" },
    h("button", { class: "icon" + (d.pinned ? " on" : ""), type: "button", "aria-pressed": String(!!d.pinned), "aria-label": d.pinned ? "إلغاء التثبيت" : "تثبيت", onclick: () => togglePin(it) }, ic("push_pin")),
    h("button", { class: "icon", type: "button", "aria-label": "تعديل", onclick: () => editItem(it) }, ic("edit")),
    h("button", { class: "icon danger", type: "button", "aria-label": "حذف", onclick: () => deleteItem(it) }, ic("delete"))));
  return li;
}

async function moveItem(it, dir) {
  const items = here().items;
  const group = items.filter(x => !!x.d.pinned === !!it.d.pinned);
  const i = group.findIndex(x => x.d.id === it.d.id), k = i + dir;
  if (k < 0 || k >= group.length) return;
  [group[i], group[k]] = [group[k], group[i]];
  const pinned = items.filter(x => x.d.pinned), rest = items.filter(x => !x.d.pinned);
  const ordered = it.d.pinned ? [...group, ...rest] : [...pinned, ...group];
  const res = await Promise.all(ordered.map((x, n) =>
    sb.from(x.kind === "folder" ? "folders" : "files").update({ sort_order: n }).eq("id", x.d.id)));
  if (res.some(r => r.error)) toast("تعذّر حفظ الترتيب", true);
  await loadFiles();
}

async function togglePin(it) {
  const t = it.kind === "folder" ? "folders" : "files";
  const { error } = await sb.from(t).update({ pinned: !it.d.pinned }).eq("id", it.d.id);
  if (error) { toast("تعذّر التحديث", true); return; }
  await loadFiles();
}

async function editItem(it) {
  const isF = it.kind === "folder", d = it.d;
  const fields = [textF("name", isF ? "اسم المجلد" : "اسم الملف", d.name)];
  if (!isF) fields.push(selF("folder", "المسار", [{ value: "", label: "الجذر" }, ...folders.map(f => ({ value: f.id, label: f.name }))], d.folder_id || ""));
  const v = await dialog({ title: isF ? "تعديل المجلد" : "تعديل الملف", fields, validate: x => x.name ? "" : "الاسم مطلوب" });
  if (!v) return;
  if (isF) {
    if (v.name !== d.name) {
      const { error } = await sb.from("folders").update({ name: v.name }).eq("id", d.id);
      if (error) { toast("تعذّر الحفظ", true); return; }
    }
  } else {
    const patch = { name: v.name };
    const target = v.folder || null;
    if (target !== (d.folder_id || null)) {
      patch.folder_id = target;
      patch.pinned = false;
      patch.sort_order = nextOrder(target);
    }
    const { error } = await sb.from("files").update(patch).eq("id", d.id);
    if (error) { toast("تعذّر الحفظ", true); return; }
  }
  toast("تم الحفظ");
  await loadFiles();
}

async function deleteItem(it) {
  const d = it.d;
  if (it.kind === "folder") {
    // اقرأ مسارات الملفات من قاعدة البيانات مباشرة، لا من النسخة المحلية
    const { data: rows, error: readErr } = await sb.from("files")
      .select("storage_path").eq("folder_id", d.id);
    if (readErr) { toast("تعذّر قراءة الملفات", true); return; }

    const v = await dialog({
      title: `حذف المجلد "${d.name}"؟`,
      fields: [textF("confirm", `اكتب اسم المجلد للتأكيد. سيُحذف معه ${rows.length} ملف نهائياً`, "")],
      ok: "حذف نهائي", danger: true,
      validate: x => x.confirm === d.name ? "" : "الاسم غير مطابق"
    });
    if (!v) return;

    // احذف الملفات من التخزين أولاً، والمجلد لا يُحذف إن فشل ذلك
    const paths = rows.map(r => r.storage_path);
    if (paths.length) {
      const { error } = await sb.storage.from(BUCKET).remove(paths);
      if (error) { toast("تعذّر حذف الملفات من التخزين", true); return; }
    }
    const { error } = await sb.from("folders").delete().eq("id", d.id);
    if (error) { toast("تعذّر الحذف", true); return; }
    if (cur === d.id) cur = null;
  } else {
    const v = await dialog({ title: `حذف "${stripExt(d.name)}"؟`, ok: "حذف", danger: true });
    if (!v) return;
    const { error: se } = await sb.storage.from(BUCKET).remove([d.storage_path]);
    if (se) { toast("تعذّر الحذف من التخزين", true); return; }
    const { error } = await sb.from("files").delete().eq("id", d.id);
    if (error) { toast("تعذّر الحذف", true); return; }
  }
  toast("تم الحذف");
  await loadFiles();
}

$("f-folder").onclick = async () => {
  const v = await dialog({ title: "مجلد جديد", fields: [textF("name", "اسم المجلد", "")], validate: x => x.name ? "" : "الاسم مطلوب" });
  if (!v) return;
  const { error } = await sb.from("folders").insert({ name: v.name, sort_order: nextOrder(null) });
  if (error) { toast("تعذّر الإنشاء", true); return; }
  toast("تم إنشاء المجلد");
  await loadFiles();
};

$("f-upload").onclick = () => $("f-input").click();
$("f-input").addEventListener("change", async e => {
  const picked = [...e.target.files];
  e.target.value = "";
  const base = nextOrder(cur);
  for (let i = 0; i < picked.length; i++) await uploadOne(picked[i], base + i);
  await loadFiles();
});

async function uploadRaw(path, file, onProgress) {
  const { data, error } = await sb.auth.getSession();
  if (error) throw error;
  const token = data && data.session ? data.session.access_token : null;
  if (!token) throw new Error("no session");

  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("POST", `${SB_URL}/storage/v1/object/${BUCKET}/${path}`);
    x.setRequestHeader("apikey", SB_KEY);
    x.setRequestHeader("Authorization", "Bearer " + token);
    x.setRequestHeader("x-upsert", "false");
    if (file.type) x.setRequestHeader("Content-Type", file.type);
    x.upload.onprogress = e => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    x.onload = () => (x.status < 300 ? resolve() : reject(new Error("status " + x.status)));
    x.onerror = () => reject(new Error("network"));
    x.send(file);
  });
}

async function uploadOne(f, order) {
  const ext = (f.name.split(".").pop() || "").toLowerCase();
  const type = TYPE_BY_EXT[ext];
  if (!type) { toast(`نوع غير مدعوم: ${f.name}`, true); return; }
  if (f.size > MAX_MB * 1024 * 1024) { toast(`الملف أكبر من ${MAX_MB} MB: ${f.name}`, true); return; }
  const fill = h("i");
  const pct = h("small", { text: "0%" });
  const row = h("div", { class: "uprow" },
    h("div", { style: "display:flex;align-items:center;gap:8px" }, ic("upload_file"), h("b", { text: f.name, style: "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" }), pct),
    h("div", { class: "bar" }, fill));
  $("uploads").append(row);
  const path = `${cur || "root"}/${crypto.randomUUID()}.${ext}`;
  try {
    await uploadRaw(path, f, p => { fill.style.width = (p * 100).toFixed(1) + "%"; pct.textContent = Math.round(p * 100) + "%"; });
  } catch {
    row.remove(); toast(`تعذّر رفع ${f.name}`, true); return;
  }
  fill.style.width = "100%"; pct.textContent = "تم";
  const { error } = await sb.from("files").insert({ name: f.name, file_type: type, storage_path: path, size_bytes: f.size, folder_id: cur, sort_order: order });
  if (error) { await sb.storage.from(BUCKET).remove([path]); row.remove(); toast(`تعذّر حفظ ${f.name}`, true); return; }
  setTimeout(() => row.remove(), 900);
}

/* ---------- start ---------- */
(async () => {
  const { data } = await sb.auth.getSession();
  if (data.session) await enter(data.session.user);
  else showLogin();
})();
