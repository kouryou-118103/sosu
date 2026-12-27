const SITE = "https://kouryou-118103.github.io/sosu/";
const MAX_LIMIT = 9999999999999; // 10^13-1
const SUPER_LIMIT = 10000000000; // これより大きいとスーパー素数の判定に時間がかかる(10^10)

let sosukeisu = 0.5; // 素数が出る確率。コンソールで変えられる
let numberToCheck;
let maxNumber;
let hardMode = false;
let judgeBigSuper = false; // SUPER_LIMITより大きい数でもスーパー素数を判定するか
let answered = 0;
let correct = 0;
let streak = 0;
let bestStreak = loadBest();

const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString("en-US");

function loadBest() {
  try {
    return Number(localStorage.getItem("sosuBestStreak")) || 0;
  } catch (e) {
    return 0;
  }
}

function saveBest() {
  try {
    localStorage.setItem("sosuBestStreak", String(bestStreak));
  } catch (e) {
    // 保存できない環境では何もしない
  }
}

function startGame() {
  const newMax = Number($("maxNumberInput").value);
  const newHard = $("hardMode").checked;
  // むずかしいモードで出せる一番小さい合成数は49
  const min = newHard ? 49 : 4;

  if (!Number.isInteger(newMax) || newMax < min || newMax > MAX_LIMIT) {
    alert(min + "以上、10^13-1以下の整数を入力してください。");
    return;
  }

  // 大きい数はスーパー素数の判定でフリーズするかもしれないので、先に聞く
  judgeBigSuper =
    newMax > SUPER_LIMIT &&
    confirm(
      "最大値が大きいので、スーパー素数の判定でフリーズするかもしれません。判定しますか？\n\n" +
        "OK：判定する（フリーズするかも）\nキャンセル：スーパー素数の判定なしで始める"
    );

  maxNumber = newMax;
  hardMode = newHard;
  answered = 0;
  correct = 0;
  streak = 0;
  $("resultMessage").innerHTML = "";
  $("gameArea").style.display = "block";
  $("startButton").textContent = "この設定で最初から";
  showScore();
  nextNumber();
}

function nextNumber() {
  numberToCheck = generateRandomNumber(maxNumber, Math.random() <= sosukeisu);
  $("numberDisplay").textContent = fmt(numberToCheck);
}

// 素数か合成数かを先に決めて、合う数が出るまで引き直す
function generateRandomNumber(max, wantPrime) {
  while (true) {
    const n = Math.floor(Math.random() * (max - 1)) + 2; // 2~max
    if (hardMode && n > 5 && (n % 2 === 0 || n % 3 === 0 || n % 5 === 0)) continue;
    if (hardMode && n === 4) continue;
    if (isPrimeNumber(n) === wantPrime) return n;
  }
}

function showScore() {
  $("score").textContent =
    `正解 ${correct}/${answered}　連続正解 ${streak}　最高 ${bestStreak}`;
}

function checkPrime(answer) {
  const n = numberToCheck;
  const prime = isPrimeNumber(n);
  const ok = answer === prime;

  answered++;
  if (ok) {
    correct++;
    streak++;
    if (streak > bestStreak) {
      bestStreak = streak;
      saveBest();
    }
  } else {
    streak = 0;
  }
  showScore();

  let html = `<strong>${ok ? "正解！" : "不正解..."}</strong><br>`;
  if (prime) {
    html += `${fmt(n)}は素数です。`;
  } else {
    const tex = (x) => fmt(x).replace(/,/g, "{,}");
    html += `${fmt(n)}は合成数です。<br>\\(${tex(n)} = ${primeFactors(n).map(tex).join(" \\times ")}\\)`;
  }

  const kinds = findKinds(n, prime);
  if (kinds.length) {
    html += "<br>この数は↓に当てはまります。<ul>";
    html += kinds
      .map(([page, name]) => `<li><a href="${SITE}${page}.html" target="_blank">${name}</a></li>`)
      .join("");
    html += "</ul>";
  }
  if (prime && n > SUPER_LIMIT && !judgeBigSuper) {
    html += "<small>スーパー素数かどうかは判定していません。</small>";
  }

  const result = $("resultMessage");
  result.innerHTML = html;
  // 数式の表示に失敗してもゲームは続ける
  if (window.MathJax && MathJax.typesetPromise) {
    MathJax.typesetPromise([result]).catch(() => {});
  }
  nextNumber();
}

// 当てはまる種類を[ページ名, 表示名]で返す
function findKinds(n, prime) {
  if (!prime) {
    const kinds = [];
    if (n === 57) kinds.push(["prime-grothendieck", "グロタンディーク素数"]);
    if (isPseudo(n)) kinds.push(["prime-pseudo", "素数っぽいけど素数じゃない数"]);
    return kinds;
  }
  return [
    [true, "prime", "素数"],
    [isInGroup(n, [0, 2]), "prime-twin", "双子素数"],
    [isInGroup(n, [0, 2, 6]) || isInGroup(n, [0, 4, 6]), "prime-triplet", "三つ子素数"],
    [isInGroup(n, [0, 4]), "prime-cousin", "いとこ素数"],
    [isInGroup(n, [0, 6]), "prime-sexy", "セクシー素数"],
    [isForm(n, (k) => 2 ** k - 1), "prime-mersenne", "メルセンヌ素数"],
    [isEuler(n), "prime-euler", "オイラー素数"],
    [isForm(n, (k) => 2 ** 2 ** k + 1), "prime-fermat", "フェルマー素数"],
    [/^1+$/.test(String(n)), "prime-repunit", "レピュニット素数"],
    [(n <= SUPER_LIMIT || judgeBigSuper) && isPrimeNumber(countPrimes(n)), "prime-super", "スーパー素数"],
    [isLucas(n), "prime-lucas", "リュッカ素数"],
    [isForm(n, (k) => k * 2 ** k - 1), "prime-woodall", "ウッダル素数"],
    [isPrimeNumber(2 * n + 1), "prime-sophie", "ソフィー・ジェルマン素数"],
    [isPrimeNumber((n - 1) / 2), "prime-safe", "安全素数"],
    [isForm(n, (k) => (2 ** k - 1) ** 2 - 2), "prime-carol", "キャロル素数"],
    [isForm(n, (k) => 3 * 2 ** k - 1), "prime-sierpinski", "サービト素数"],
    [reverse(n) === n, "prime-palindromic", "回文素数"],
    [reverse(n) !== n && isPrimeNumber(reverse(n)), "prime-emirp", "エマープ"],
  ]
    .filter(([hit]) => hit)
    .map(([, page, name]) => [page, name]);
}

function isPrimeNumber(n) {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n < 4) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

// nが、差の並びがoffsetsの素数の組のどこかに入っているか
function isInGroup(n, offsets) {
  return offsets.some((own) => offsets.every((o) => isPrimeNumber(n - own + o)));
}

// n = f(k) となる0以上の整数kがあるか(fはだんだん大きくなる式)
function isForm(n, f) {
  for (let k = 0; k < 60; k++) {
    const v = f(k);
    if (v === n) return true;
    if (k > 1 && v > n) return false;
  }
  return false;
}

// n = k^2+k+41 なら 4n-163 = (2k+1)^2
function isEuler(n) {
  const d = 4 * n - 163;
  return d > 0 && Math.round(Math.sqrt(d)) ** 2 === d;
}

function isLucas(n) {
  let a = 2;
  let b = 1;
  while (a < n) [a, b] = [b, a + b];
  return a === n;
}

function isPseudo(n) {
  return (
    n % 2 !== 0 && n % 3 !== 0 && n % 5 !== 0 &&
    Math.round(Math.sqrt(n)) ** 2 !== n &&
    !/^(\d)\1*$/.test(String(n)) &&
    !isPrimeNumber(n)
  );
}

function reverse(n) {
  return Number(String(n).split("").reverse().join(""));
}

// n以下の素数の個数。1つずつ数えずにまとめて引いていく(ルーシーの方法)
function countPrimes(n) {
  if (n < 2) return 0;
  let r = Math.floor(Math.sqrt(n));
  const lo = new Float64Array(r + 1); // lo[i]: i以下の個数
  const hi = new Float64Array(r + 1); // hi[i]: n/i以下の個数
  for (let i = 1; i <= r; i++) {
    lo[i] = i - 1;
    hi[i] = Math.floor(n / i) - 1;
  }
  for (let p = 2; p <= r; p++) {
    if (lo[p] === lo[p - 1]) continue;
    const before = lo[p - 1];
    const p2 = p * p;
    const end = Math.min(r, Math.floor(n / p2));
    for (let i = 1; i <= end; i++) {
      const d = i * p;
      hi[i] -= (d <= r ? hi[d] : lo[Math.floor(n / d)]) - before;
    }
    for (let i = r; i >= p2; i--) lo[i] -= lo[Math.floor(i / p)] - before;
  }
  return hi[1];
}

function primeFactors(n) {
  const factors = [];
  for (let i = 2; i * i <= n; i += i === 2 ? 1 : 2) {
    while (n % i === 0) {
      factors.push(i);
      n /= i;
    }
  }
  if (n > 1) factors.push(n);
  return factors;
}
