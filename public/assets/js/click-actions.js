// Delegated click handling for elements marked with data-act / data-args / data-stop.
// Replaces inline onclick attributes so the page needs no 'unsafe-inline' for scripts.
// Mirrors the old behaviour: actions run from the target upward, and a data-stop
// element ends propagation the way the old stopPropagation() call did.
(function () {
  function resolve(a) {
    return a && typeof a === "object" && "byId" in a ? document.getElementById(a.byId) : a;
  }
  document.addEventListener("change", function (e) {
    var el = e.target;
    var fn = el.hasAttribute("data-on-change") && window[el.getAttribute("data-on-change")];
    if (typeof fn === "function") fn.call(el);
  });
  document.addEventListener("keydown", function (e) {
    var el = e.target;
    if (!el.hasAttribute || !el.hasAttribute("data-on-keydown")) return;
    if (el.hasAttribute("data-key") && e.key !== el.getAttribute("data-key")) return;
    var fn = window[el.getAttribute("data-on-keydown")];
    if (typeof fn === "function") fn.call(el);
  });
  document.addEventListener("click", function (e) {
    var node = e.target;
    while (node && node.nodeType === 1) {
      if (node.hasAttribute("data-act")) {
        var fn = window[node.getAttribute("data-act")];
        var raw = node.getAttribute("data-args");
        var args = raw ? JSON.parse(raw).map(resolve) : [];
        if (typeof fn === "function") fn.apply(node, args);
      }
      if (node.hasAttribute("data-stop")) return;
      node = node.parentElement;
    }
  });
})();
