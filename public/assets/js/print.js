  /* المظهر: نفس مفتاح الموقع الرئيسي، والطباعة دائماً فاتحة */
  function applyTheme(dark) {
    document.documentElement.classList.toggle('dark', dark);
    document.querySelector('#theme-btn .material-icons-round').textContent = dark ? 'light_mode' : 'dark_mode';
  }
  let savedTheme = null; try { savedTheme = localStorage.getItem('theme'); } catch {}
  applyTheme(savedTheme ? savedTheme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  document.getElementById('theme-btn').addEventListener('click', () => {
    const dark = !document.documentElement.classList.contains('dark');
    applyTheme(dark);
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
  });

  /* قائمة المواد المختصرة كما تظهر للطلاب في الجدول المطبوع */
  const SUBJECTS = ['إسلامية', 'عربي', 'E', 'رياضيات', 'أحياء', 'كيمياء', 'فيزياء', 'فنية', 'رياضة'];
  const NONE = 'لا يوجد';
  const PERIODS = ['الدرس الأول', 'الدرس الثاني', 'الدرس الثالث', 'الدرس الرابع', 'الدرس الخامس', 'الدرس السادس'];
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];

  /* بناء الجدول: صف لكل حصة وخانة لكل يوم */
  const grid = document.getElementById('grid');
  PERIODS.forEach((p, r) => {
    const label = document.createElement('div');
    label.className = 'period';
    label.textContent = p;
    grid.append(label);
    DAYS.forEach(d => {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.tabIndex = 0;
      cell.setAttribute('role', 'button');
      cell.setAttribute('aria-haspopup', 'menu');
      cell.setAttribute('aria-label', `${p} - ${d}`);
      const v = document.createElement('span');
      v.className = 'v';
      cell.append(v);
      grid.append(cell);
    });
  });
  const cells = [...document.querySelectorAll('.cell')];
  const valueOf = c => c.querySelector('.v');

  /* قياس العرض على الشاشة: الورقة بمقاس A4 ثابت وتُصغَّر للعرض فقط */
  const PAGE_PX = 210 * 96 / 25.4;
  function setScale() {
    const s = Math.min(1, (window.innerWidth - 32) / PAGE_PX);
    document.documentElement.style.setProperty('--s', s);
  }

  /* يصغّر الخط تدريجياً حتى يتسع النص كاملاً دون اقتطاع أو كسر كلمة */
  function overflows(el) {
    return el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
  }
  function fitOne(el, max, min) {
    let size = max;
    el.style.fontSize = size + 'px';
    while (size > min && overflows(el)) { size -= 1; el.style.fontSize = size + 'px'; }
    return size;
  }
  /* حجم موحّد لكل خلايا الحصص: أصغر حجم يناسب أطول نص مكتوب */
  function fitCells() {
    let target = 28;
    cells.forEach(c => {
      const v = valueOf(c);
      if (v.textContent.trim()) target = Math.min(target, fitOne(v, 28, 12));
    });
    cells.forEach(c => { valueOf(c).style.fontSize = target + 'px'; });
  }
  const banner = document.querySelector('.banner [contenteditable]');
  const fields = document.querySelectorAll('.field [contenteditable]');
  const credit = document.getElementById('credit');
  function fitAll() {
    fitOne(banner, 28, 14);
    fields.forEach(el => fitOne(el, 20, 11));
    fitOne(credit, 17, 11);
    fitCells();
  }

  /* الحقول النصية: نص عادي فقط، وبدون أسطر جديدة */
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.closest('[contenteditable]')) e.preventDefault();
  });
  document.addEventListener('paste', e => {
    if (!e.target.closest('[contenteditable]')) return;
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\s+/g, ' ');
    document.execCommand('insertText', false, text);
  });
  document.addEventListener('input', e => {
    const el = e.target.closest('[contenteditable]');
    if (!el) return;
    if (el === banner) fitOne(banner, 28, 14);
    else if (el === credit) fitOne(credit, 17, 11);
    else if (el.closest('.field')) fitOne(el, 20, 11);
  });

  /* قائمة اختيار المادة */
  const menu = document.getElementById('cell-menu');
  let menuCell = null;
  SUBJECTS.concat(['فارغ', NONE]).forEach(name => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitem');
    b.textContent = name;
    if (name === NONE) b.classList.add('none');
    b.addEventListener('click', () => choose(name));
    menu.append(b);
  });

  function openMenu(cell, x, y) {
    menuCell = cell;
    menu.classList.add('on');
    const r = menu.getBoundingClientRect();
    const left = Math.max(8, Math.min(x, innerWidth - r.width - 8));
    const top = Math.max(8, Math.min(y, innerHeight - r.height - 8));
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    menu.querySelector('button').focus();
  }
  function hideMenu(refocus) {
    const was = menuCell;
    menu.classList.remove('on');
    menuCell = null;
    if (refocus && was) was.focus();
  }
  function choose(name) {
    if (!menuCell) return;
    const v = valueOf(menuCell);
    if (name === NONE) {
      v.textContent = '✘';
      menuCell.classList.add('no-class');
    } else if (name === 'فارغ') {
      v.textContent = '';
      menuCell.classList.remove('no-class');
    } else {
      v.textContent = name;
      menuCell.classList.remove('no-class');
    }
    const cell = menuCell;
    hideMenu(false);
    fitCells();
    cell.focus();
  }

  cells.forEach(c => {
    c.addEventListener('click', e => {
      e.stopPropagation();
      if (menuCell === c) { hideMenu(true); return; }
      const r = c.getBoundingClientRect();
      openMenu(c, r.left, r.bottom + 6);
    });
    c.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const r = c.getBoundingClientRect();
        openMenu(c, r.left, r.bottom + 6);
      }
    });
  });
  menu.addEventListener('keydown', e => {
    const items = [...menu.querySelectorAll('button')];
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    if (e.key === 'Tab') { e.preventDefault(); hideMenu(true); }
  });
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#cell-menu') && !e.target.closest('.cell')) hideMenu(false);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideMenu(true); });
  window.addEventListener('scroll', () => hideMenu(false), { passive: true });
  window.addEventListener('resize', () => { hideMenu(false); setScale(); });

  document.getElementById('clear').addEventListener('click', () => {
    if (!confirm('هل تريد مسح كل الحقول؟ (أسماء المُعدّين تبقى)')) return;
    document.querySelectorAll('.banner [contenteditable], .field [contenteditable]').forEach(el => el.textContent = '');
    cells.forEach(c => { valueOf(c).textContent = ''; c.classList.remove('no-class'); });
    fitAll();
    banner.focus();
  });
  document.getElementById('print').addEventListener('click', () => { hideMenu(false); fitAll(); window.print(); });
  window.addEventListener('beforeprint', fitAll);

  setScale();
  fitAll();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);

/* ---- extracted from the print page ---- */
(function(){
  var embedded = location.search.indexOf("embed") > -1 || window.top !== window.self;
  if (embedded) {
    document.documentElement.classList.add("embedded");
    var sync = function(){
      try { document.documentElement.classList.toggle("dark", window.parent.document.documentElement.classList.contains("dark")); } catch (e) {}
    };
    sync();
    try { new MutationObserver(sync).observe(window.parent.document.documentElement, { attributes: true, attributeFilter: ["class"] }); } catch (e) {}
  }
  function fit(){
    var b = document.body;
    b.style.zoom = "";
    if (window.matchMedia("print").matches) return;
    var w = document.documentElement.scrollWidth, avail = window.innerWidth - 16;
    if (w > avail) b.style.zoom = (avail / w).toFixed(3);
  }
  window.addEventListener("resize", fit);
  window.addEventListener("load", fit);
  window.addEventListener("beforeprint", function(){ document.body.style.zoom = ""; });
  window.addEventListener("afterprint", fit);
  fit();
})();
