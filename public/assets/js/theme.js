(function () {
  var b = document.getElementById("theme-btn");
  function apply(d) {
    document.documentElement.classList.toggle("dark", d);
    if (b) b.querySelector("span").textContent = d ? "light_mode" : "dark_mode";
  }
  var s = null;
  try { s = localStorage.getItem("theme"); } catch (e) {}
  apply(s ? s === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
  if (b) b.addEventListener("click", function () {
    var d = !document.documentElement.classList.contains("dark");
    apply(d);
    try { localStorage.setItem("theme", d ? "dark" : "light"); } catch (e) {}
  });
})();
