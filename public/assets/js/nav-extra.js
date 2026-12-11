"use strict";
(() => {
  let genReady = false, filesReady = false;
  const baseTab = window.tab;
  function openGen() {
    if (genReady) return;
    const f = document.getElementById("gen-frame");
    if (f) { f.src = f.dataset.src; genReady = true; }
  }
  function openFiles() {
    if (filesReady || !window.WJFiles) return;
    WJFiles.mount(document.getElementById("wjf-home"));
    filesReady = true;
  }
  window.tab = function (t) {
    if (t === "gen") openGen();
    if (t === "files") openFiles();
    return baseTab(t);
  };
})();
