/* Writeups index - category filter */
(function () {
  "use strict";
  var btns = document.querySelectorAll(".wu-filters button");
  var list = document.getElementById("wu-list");
  if (!list) return;
  var cards = list.querySelectorAll(".wu-card");
  btns.forEach(function (b) {
    b.addEventListener("click", function () {
      btns.forEach(function (x) { x.classList.remove("active"); });
      b.classList.add("active");
      var cat = b.getAttribute("data-cat");
      cards.forEach(function (c) {
        var show = cat === "*" || c.getAttribute("data-category") === cat;
        c.style.display = show ? "" : "none";
      });
    });
  });
})();
