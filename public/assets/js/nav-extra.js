"use strict";
(() => {
  let filesReady = false;
  const baseTab = window.tab;
  function openFiles() {
    if (filesReady || !window.WJFiles) return;
    WJFiles.mount(document.getElementById("wjf-home"));
    filesReady = true;
  }
  window.tab = function (t) {
    if (t === "files") openFiles();
    return baseTab(t);
  };
})();
