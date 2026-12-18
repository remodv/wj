/* جدول الطباعة: مضمّن مباشرة في الصفحة الرئيسية، ويعمل على عناصر #gen فقط */
(function () {
  const gen = document.getElementById('gen');
  if (!gen) return;
  const $ = (id) => document.getElementById(id);

  /* قائمة المواد المختصرة كما تظهر للطلاب في الجدول المطبوع */
  const SUBJECTS = ['إسلامية', 'عربي', 'E', 'رياضيات', 'أحياء', 'كيمياء', 'فيزياء', 'فنية', 'رياضة'];
  const NONE = 'لا يوجد';
  const PERIODS = ['الدرس الأول', 'الدرس الثاني', 'الدرس الثالث', 'الدرس الرابع', 'الدرس الخامس', 'الدرس السادس'];
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];

  /* بناء الجدول: صف لكل حصة وخانة لكل يوم */
  const grid = $('grid');
  PERIODS.forEach((p) => {
    const label = document.createElement('div');
    label.className = 'period';
    label.textContent = p;
    grid.append(label);
    DAYS.forEach((d) => {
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
  const cells = [...gen.querySelectorAll('.cell')];
  const valueOf = (c) => c.querySelector('.v');

  /* قياس العرض: الورقة بمقاس A4 ثابت وتُصغَّر للعرض فقط */
  const PAGE_PX = 210 * 96 / 25.4;
  function setScale() {
    const s = Math.min(1, (window.innerWidth - 32) / PAGE_PX);
    gen.style.setProperty('--s', s);
  }

  /* يصغّر الخط تدريجياً حتى يتسع النص كاملاً دون اقتطاع */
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
    cells.forEach((c) => {
      const v = valueOf(c);
      if (v.textContent.trim()) target = Math.min(target, fitOne(v, 28, 12));
    });
    cells.forEach((c) => { valueOf(c).style.fontSize = target + 'px'; });
  }
  const banner = gen.querySelector('.banner [contenteditable]');
  const fields = gen.querySelectorAll('.field [contenteditable]');
  const credit = $('credit');
  function fitAll() {
    fitOne(banner, 28, 14);
    fields.forEach((el) => fitOne(el, 20, 11));
    fitOne(credit, 17, 11);
    fitCells();
  }

  /* الحقول النصية: نص عادي فقط، وبدون أسطر جديدة */
  document.addEventListener('keydown', (e) => {
    if (!gen.contains(e.target)) return;
    if (e.key === 'Enter' && e.target.closest('[contenteditable]')) e.preventDefault();
  });
  document.addEventListener('paste', (e) => {
    if (!gen.contains(e.target) || !e.target.closest('[contenteditable]')) return;
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\s+/g, ' ');
    document.execCommand('insertText', false, text);
  });
  document.addEventListener('input', (e) => {
    if (!gen.contains(e.target)) return;
    const el = e.target.closest('[contenteditable]');
    if (!el) return;
    if (el === banner) fitOne(banner, 28, 14);
    else if (el === credit) fitOne(credit, 17, 11);
    else if (el.closest('.field')) fitOne(el, 20, 11);
  });

  /* قائمة اختيار المادة */
  const menu = $('cell-menu');
  let menuCell = null;
  SUBJECTS.concat(['فارغ', NONE]).forEach((name) => {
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

  cells.forEach((c) => {
    c.addEventListener('click', (e) => {
      e.stopPropagation();
      if (menuCell === c) { hideMenu(true); return; }
      const r = c.getBoundingClientRect();
      openMenu(c, r.left, r.bottom + 6);
    });
    c.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const r = c.getBoundingClientRect();
        openMenu(c, r.left, r.bottom + 6);
      }
    });
  });
  menu.addEventListener('keydown', (e) => {
    const items = [...menu.querySelectorAll('button')];
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    if (e.key === 'Tab') { e.preventDefault(); hideMenu(true); }
  });
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#cell-menu') && !e.target.closest('.cell')) hideMenu(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideMenu(true); });
  window.addEventListener('scroll', () => hideMenu(false), { passive: true });
  window.addEventListener('resize', () => { hideMenu(false); setScale(); });

  $('clear').addEventListener('click', () => {
    if (!confirm('هل تريد مسح كل الحقول؟ (أسماء المُعدّين تبقى)')) return;
    gen.querySelectorAll('.banner [contenteditable], .field [contenteditable]').forEach((el) => { el.textContent = ''; });
    cells.forEach((c) => { valueOf(c).textContent = ''; c.classList.remove('no-class'); });
    fitAll();
    banner.focus();
  });
  $('print').addEventListener('click', () => { hideMenu(false); fitAll(); window.print(); });
  /* الطباعة: تُخفى بقية الصفحة ويبقى مسار #gen وحده، بحجم مناسب للهوامش */
  const PRINT_SCALE = 0.9;
  let hiddenForPrint = [];
  function isolateForPrint() {
    hiddenForPrint = [];
    let el = gen;
    while (el && el.parentElement && el !== document.body) {
      for (const sib of el.parentElement.children) {
        if (sib !== el) { sib.classList.add('gen-hide'); hiddenForPrint.push(sib); }
      }
      el = el.parentElement;
    }
  }
  function restoreAfterPrint() {
    hiddenForPrint.forEach((n) => n.classList.remove('gen-hide'));
    hiddenForPrint = [];
  }
  window.addEventListener('beforeprint', () => {
    document.documentElement.classList.add('gen-printing');
    gen.style.setProperty('--s', PRINT_SCALE);
    isolateForPrint();
    fitAll();
  });
  window.addEventListener('afterprint', () => {
    document.documentElement.classList.remove('gen-printing');
    restoreAfterPrint();
    setScale();
  });

  setScale();
  fitAll();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);
})();
