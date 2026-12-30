// 頁尾年份自動顯示今年。HTML 裡先寫一個年份，沒有 JavaScript 時也看得到。
for (const el of document.querySelectorAll("[data-year]")) el.textContent = new Date().getFullYear();
