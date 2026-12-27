// 全ページ共通のフッター。中身を変えたいときは footer.html だけ直せばOK
fetch(new URL("footer.html", document.currentScript.src))
  .then((res) => {
    if (!res.ok) throw new Error(res.status);
    return res.text();
  })
  .then((html) => {
    document.querySelector("footer").outerHTML = html;
  })
  .catch((e) => console.error("フッターを読み込めませんでした", e));
