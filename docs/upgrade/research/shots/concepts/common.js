// Sketch helper: ?theme=light|dark and ?empty=1 for the static mocks. Not product code.
(function () {
  var q = new URLSearchParams(location.search);
  var t = q.get("theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", t);
  if (q.get("empty")) document.documentElement.classList.add("is-empty");
})();
