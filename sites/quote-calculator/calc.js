// 不良範例：把網址上的內容直接交給 eval() 執行。
//
// AI 產生這段程式的原意是「可以用網址分享一條算式」，例如
//   .../quote-calculator/#1200*10*0.95
// 但這等於任何人都能用一條連結，讓開啟頁面的同仁執行任意程式碼。
// CodeQL 預期會把這裡回報為 code injection。

(function () {
  "use strict";
  var total = document.getElementById("total");

  function show(value) {
    total.textContent = Number(value).toLocaleString("zh-TW") + " 元";
  }

  // 網址 # 後面的內容 → eval()
  var shared = decodeURIComponent(window.location.hash.substring(1));
  if (shared) {
    show(eval(shared));
  }

  document.getElementById("quote").addEventListener("submit", function (e) {
    e.preventDefault();
    var formula =
      document.getElementById("price").value + "*" +
      document.getElementById("qty").value + "*(1-" +
      document.getElementById("discount").value + "/100)";
    window.location.hash = formula;
    show(eval(formula));
  });
})();
