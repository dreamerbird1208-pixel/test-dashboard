// ---------------- 💰 錢包
const charts = [];
const axis = () => ({ grid: { color: css("--grid") }, border: { display: false },
                      ticks: { color: css("--text-secondary"), font: { size: 11 } } });
async function loadMoney() {
  const d = await get("data.json");
  $("net").textContent = ntd(d.net_worth);
  $("cash").textContent = ntd(d.cash);
  $("bank").textContent = ntd(d.bank);
  $("month").textContent = ntd(d.month_spent);
  $("month-sub").textContent = `建議預算 ${ntd(d.month_budget)} · 近 7 天 ${ntd(d.week_spent)}`;
  const h = d.history;
  if (h.length > 1) {
    const diff = h[h.length - 1].net_worth - h[h.length - 2].net_worth;
    $("net-sub").textContent = `比前一天 ${diff >= 0 ? "+" : "−"}${ntd(Math.abs(diff)).slice(4)}`;
    $("net-sub").className = "sub " + sign(diff);
  }
  charts.forEach(c => c.destroy()); charts.length = 0;
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  const blue = css("--series-1");
  charts.push(new Chart($("history"), {
    type: "line",
    data: { labels: h.map(r => r.date.slice(5)), datasets: [{ label: "總資產", data: h.map(r => r.net_worth),
            borderColor: blue, borderWidth: 2, pointRadius: h.length > 30 ? 0 : 4, pointHoverRadius: 6,
            pointBackgroundColor: blue, pointBorderColor: css("--surface-1"), pointBorderWidth: 2, tension: 0.25 }] },
    options: { maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
               plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => " " + ntd(c.parsed.y) } } },
               scales: { x: axis(), y: { ...axis(), ticks: { ...axis().ticks, callback: short } } } }
  }));
  // 這個月花在哪：圓餅圖。每個類別固定一個顏色（吃的永遠是藍色），小類別併成「其他」
  const CAT_ORDER = ["吃的", "住宿", "機票", "交通", "娛樂", "購物"];
  const catColor = k => { const i = CAT_ORDER.indexOf(k); return css(i >= 0 ? `--series-${i + 1}` : "--series-other"); };
  const folded = {};
  for (const [k, v] of Object.entries(d.by_category)) { const key = CAT_ORDER.includes(k) ? k : "其他"; folded[key] = (folded[key] || 0) + v; }
  const cats = Object.entries(folded).sort((a, b) => (a[0] === "其他") - (b[0] === "其他") || b[1] - a[1]);
  const catTotal = cats.reduce((s, c) => s + c[1], 0);
  const pct = v => Math.round(v / catTotal * 100);
  $("cats-empty").hidden = cats.length > 0;
  $("cats").parentElement.hidden = cats.length === 0;
  if (cats.length) charts.push(new Chart($("cats"), {
    type: "doughnut",
    data: { labels: cats.map(c => c[0]), datasets: [{ data: cats.map(c => c[1]), backgroundColor: cats.map(c => catColor(c[0])),
            borderColor: css("--surface-1"), borderWidth: 2, hoverOffset: 6 }] },
    options: { maintainAspectRatio: false, cutout: "58%",
               plugins: { legend: { position: "right", labels: { color: css("--text-primary"), boxWidth: 12, boxHeight: 12,
                   generateLabels: ch => ch.data.labels.map((l, i) => ({ text: `${l}  ${pct(cats[i][1])}%`,
                     fillStyle: ch.data.datasets[0].backgroundColor[i], strokeStyle: "transparent", index: i,
                     fontColor: css("--text-primary") })) } },
                 tooltip: { callbacks: { label: c => ` ${c.label} ${ntd(c.parsed)}（${pct(c.parsed)}%）` } } } }
  }));
  // 持股：台股、美股分兩區，各自一張「最近一個月的漲跌」折線圖（每檔跟一個月前比，%）+ 持股表
  const hs = d.holdings || [];
  const pnl = hs.reduce((s, h) => s + h.pnl_twd, 0);
  $("stocks").textContent = ntd(d.stocks || 0);
  $("stocks-sub").textContent = hs.length ? `未實現損益 ${money(pnl)}` : "還沒有持股";
  $("stocks-sub").className = "sub " + sign(pnl);
  const pctText = v => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}%`;
  const num2 = v => v.toLocaleString(undefined, { maximumFractionDigits: 2 });
  const MARKETS = [["TW", "台股", "元"], ["US", "美股", "美元"]];
  $("stock-markets").innerHTML = MARKETS.map(([m]) => `<section class="card" id="mk-${m}"></section>`).join("");
  const narrow = $("stock-markets").clientWidth < 560;   // 手機：線尾不寫字，看圖例
  for (const [m, name, cur] of MARKETS) {
    const list = hs.filter(h => h.market === m), box = $(`mk-${m}`);
    if (!list.length) { box.innerHTML = `<h2>📈 ${name}</h2><div class="empty">還沒有${name}持股。</div>`; continue; }
    const lined = list.filter(h => h.series.length > 1).slice(0, 6);
    // 每一區都用自己的幣別：台股全部台幣、美股全部美元；台幣只在美股摘要寫一次「約合多少」
    const us = m === "US";
    const amt = v => us ? v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Math.round(v).toLocaleString();
    const signed = v => (v > 0 ? "+" : v < 0 ? "−" : "") + amt(Math.abs(v));
    const cash = v => (us ? "US$ " : "NT$ ") + amt(v);
    const valueOf = h => h.close * h.quantity, gainOf = h => (h.close - h.avg_cost) * h.quantity;
    const value = list.reduce((s, h) => s + valueOf(h), 0), gain = list.reduce((s, h) => s + gainOf(h), 0);
    const gainPct = value - gain ? gain / (value - gain) * 100 : 0;
    box.innerHTML = `<h2>📈 ${name}</h2>
      <div class="day-sum">市值 <b>${cash(value)}</b> · 未實現損益 <b class="${sign(gain, m)}">${(gain > 0 ? "+" : gain < 0 ? "−" : "") + cash(Math.abs(gain))}</b>
        <span class="${sign(gain, m)}">（${gainPct > 0 ? "+" : ""}${gainPct.toFixed(2)}%）</span>
        ${us ? `<div class="small">約 ${ntd(list.reduce((s, h) => s + h.value_twd, 0))}（1 美元 = ${(d.fx || 0).toFixed(2)} 台幣）</div>` : ""}</div>
      ${lined.length ? `<p class="muted small">最近一個月的漲跌：每一條線是一檔股票，跟一個月前的收盤價比（%）。</p>
        <div class="chart tall"><canvas id="lines-${m}" aria-label="${name}持股最近一個月漲跌折線圖"></canvas></div>` : ""}
      <p class="swipe-hint">← 表格可以左右滑動 →</p>
      <div class="scroll-x"><table><thead><tr><th>股票</th><th class="num">股數</th><th class="num">成本（${cur}）</th>
        <th class="num">收盤（${cur}）</th><th class="num">今天</th><th class="num">市值（${cur}）</th><th class="num">未實現損益（${cur}）</th></tr></thead><tbody>
      ${list.map(h => { const i = lined.indexOf(h); return `<tr>
        <td class="nowrap">${i >= 0 ? `<span class="swatch" style="background:${css(`--series-${i + 1}`)}"></span>` : ""}${esc(h.name)}
          <div class="muted small">${esc(h.symbol)}</div></td>
        <td class="num">${h.quantity.toLocaleString()}</td><td class="num">${num2(h.avg_cost)}</td><td class="num">${num2(h.close)}</td>
        <td class="num ${sign(h.change_pct, m)}">${h.change_pct > 0 ? "▲" : h.change_pct < 0 ? "▼" : ""} ${Math.abs(h.change_pct).toFixed(2)}%</td>
        <td class="num">${amt(valueOf(h))}</td>
        <td class="num ${sign(gainOf(h), m)}">${signed(gainOf(h))}<br><span class="small">${h.pnl_pct > 0 ? "+" : ""}${h.pnl_pct}%</span></td></tr>`; }).join("")}
      </tbody><tfoot><tr><th>合計</th><td></td><td></td><td></td><td></td><td class="num"><b>${amt(value)}</b></td>
        <td class="num ${sign(gain, m)}"><b>${signed(gain)}</b></td></tr></tfoot></table></div>`;
    if (!lined.length) continue;
    const dates = [...new Set(lined.flatMap(h => h.series.map(p => p.date)))].sort();
    const sets = lined.map((h, i) => {
      const base = h.series[0].close, mp = Object.fromEntries(h.series.map(p => [p.date, (p.close / base - 1) * 100]));
      const color = css(`--series-${i + 1}`);
      return { label: h.name, data: dates.map(x => mp[x] ?? null), borderColor: color, backgroundColor: color,
               borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, pointHitRadius: 8, spanGaps: true, tension: 0.2 };
    });
    const labelEnds = !narrow && sets.length <= 4;
    // 右邊留的空間 = 最長那個線尾文字的寬度（名字很長的美股 ETF 才不會被切掉）
    const ruler = document.createElement("canvas").getContext("2d");
    ruler.font = `12px ${Chart.defaults.font.family}`;
    const endRoom = Math.ceil(Math.max(...sets.map(s => ruler.measureText(`${s.label} −00.0%`).width))) + 12;
    const endLabels = { id: "endLabels", afterDatasetsDraw(ch) {   // 4 條以內、螢幕夠寬：線尾直接寫名字和漲跌
      if (!labelEnds) return;
      const { ctx } = ch; ctx.save(); ctx.font = `12px ${Chart.defaults.font.family}`;
      ctx.fillStyle = css("--text-primary"); ctx.textBaseline = "middle";
      const tags = ch.data.datasets.map((ds, i) => {
        const j = ds.data.findLastIndex(v => v != null), pt = ch.getDatasetMeta(i).data[j];
        return pt && !ch.getDatasetMeta(i).hidden ? { x: pt.x + 6, y: pt.y, text: `${ds.label} ${pctText(ds.data[j])}` } : null;
      }).filter(Boolean).sort((a, b) => a.y - b.y);
      tags.forEach((g, k) => { if (k) g.y = Math.max(g.y, tags[k - 1].y + 14); ctx.fillText(g.text, g.x, g.y); });   // 太近就往下推，不重疊
      ctx.restore(); } };
    charts.push(new Chart($(`lines-${m}`), {
      type: "line", data: { labels: dates.map(x => x.slice(5)), datasets: sets }, plugins: [endLabels],
      options: { maintainAspectRatio: false, layout: { padding: { right: labelEnds ? endRoom : 0 } },
                 interaction: { mode: "index", intersect: false },
                 plugins: { legend: { labels: { color: css("--text-primary"), boxWidth: 14, boxHeight: 2 } },
                   tooltip: { callbacks: { title: c => dates[c[0].dataIndex], label: c => ` ${c.dataset.label} ${pctText(c.parsed.y)}` } } },
                 scales: { x: { ...axis(), grid: { display: false } },
                           y: { ...axis(), grid: { color: c => c.tick.value === 0 ? css("--text-secondary") : css("--grid") },
                                ticks: { ...axis().ticks, callback: v => v + "%" } } } }
    }));
  }
  // 交易紀錄：成交價用那個市場的幣別；金額是從銀行扣（或回到銀行）的台幣，收到／付出的顏色照那一筆的市場習慣
  $("trades").innerHTML = (d.trades || []).length ? `<table><thead><tr><th>日期</th><th>股票</th><th>買賣</th>
      <th class="num">股數</th><th class="num">成交價</th><th class="num">銀行付出 / 收到（台幣）</th><th>理由</th></tr></thead><tbody>` +
      d.trades.map(r => `<tr><td class="muted nowrap">${esc(r.date.slice(5))}</td><td class="nowrap">${esc(r.name)}<div class="muted small">${esc(r.symbol)} · ${r.market === "US" ? "美股" : "台股"}</div></td>
        <td class="nowrap">${r.side === "buy" ? "買進" : "賣出"}</td><td class="num">${r.quantity.toLocaleString()}</td>
        <td class="num">${r.market === "US" ? "US$" : "NT$"} ${r.price.toLocaleString()}</td>
        <td class="num ${sign(r.side === "buy" ? -1 : 1, r.market)}">${r.side === "buy" ? "−" : "+"}${Math.round(r.amount_twd).toLocaleString()}</td><td class="small reason">${esc(r.reason)}</td></tr>`).join("") + "</tbody></table>"
    : `<div class="empty">還沒有交易。</div>`;
  capTrades();
  const flow = d.daily_flow || [];
  charts.push(new Chart($("daily"), {
    type: "bar",
    data: { labels: flow.map(r => r.date.slice(5)), datasets: [{ label: "支出", data: flow.map(r => Math.max(0, r.expense)),
            backgroundColor: blue, borderRadius: 4, borderSkipped: "start", maxBarThickness: 14 }] },
    options: { maintainAspectRatio: false,
               plugins: { legend: { display: false }, tooltip: { callbacks: {
                 title: c => flow[c[0].dataIndex].date,
                 label: c => { const r = flow[c.dataIndex];
                   return [` 支出 ${ntd(r.expense)}`, ...(r.income ? [` 收入 ${ntd(r.income)}`] : [])]; } } } },
               scales: { x: { ...axis(), grid: { display: false } }, y: { ...axis(), ticks: { ...axis().ticks, callback: short } } } }
  }));
  calData = d.calendar || {};
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Taipei" });
  calSel = Object.keys(calData).filter(k => k <= today).sort().pop() || today;
  calMonth = [+calSel.slice(0, 4), +calSel.slice(5, 7) - 1];
  renderCal();
}

// ---------------- 📅 收支日曆
const ICONS = { "吃的": "🍜", "住宿": "🏨", "機票": "✈️", "火車": "🚆", "交通": "🚕", "娛樂": "🎡", "購物": "🛍️",
  "醫療": "💊", "借朋友": "🤝", "其他": "📦", "意外損失": "⚠️", "退款": "↩️", "朋友還錢": "💸",
  "App 分潤": "📱", "粉絲收入": "⭐", "利息": "🏦", "買股票": "📈", "賣股票": "📈" };
const money = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toLocaleString();
let calData = {}, calSel = "", calMonth = [2026, 0];
const dayKey = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
// 股票交易紀錄超過 5 筆：框只放得下最新的 5 筆，更早的在框裡往下滑（表頭固定在上面）
const TRADE_ROWS = 5;
function capTrades() {
  const box = $("trades"), rows = box.querySelectorAll("tbody tr"), more = rows.length > TRADE_ROWS;
  box.classList.toggle("capped", more);
  box.style.maxHeight = "";
  // 第 6 筆的上緣 + 左右捲軸的高度（手機上表格可以左右滑，捲軸會佔掉框的高度）
  box.style.maxHeight = more ? Math.ceil(rows[TRADE_ROWS].getBoundingClientRect().top - box.getBoundingClientRect().top
                                         + box.scrollTop + box.offsetHeight - box.clientHeight) + "px" : "";
  $("trades-more").hidden = !more;
  $("trades-more").textContent = more ? `共 ${rows.length} 筆，在表格裡往下滑看更早的` : "";
}
addEventListener("resize", () => { if (!$("page-money").hidden) capTrades(); });   // 手機轉向時列高會變
document.fonts.ready.then(() => { if (!$("page-money").hidden) capTrades(); });   // 字型載入完列高也會變

function renderCal() {
  const [y, m] = calMonth;
  $("cal-title").textContent = `${y} 年 ${m + 1} 月`;
  const lead = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate();
  let html = "日一二三四五六".split("").map(w => `<div class="cal-w">${w}</div>`).join("") + "<div></div>".repeat(lead);
  for (let d = 1; d <= n; d++) {
    const k = dayKey(y, m, d), r = calData[k];
    html += `<button class="cal-d${k === calSel ? " sel" : ""}${r ? "" : " none"}" data-day="${k}">
      <span class="n">${d}</span>${r && r.expense ? `<span class="ex">−${r.expense.toLocaleString()}</span>` : ""}
      ${r && r.income ? `<span class="in up">+${r.income.toLocaleString()}</span>` : ""}
      ${r && (r.stock_buy || r.stock_sell) ? `<span title="這天有買賣股票">📈</span>` : ""}</button>`;
  }
  $("cal").innerHTML = html;
  $("cal").querySelectorAll("[data-day]").forEach(b => b.onclick = () => { calSel = b.dataset.day; renderCal(); });
  const r = calData[calSel], [, mm, dd] = calSel.split("-");
  const title = `${+mm} 月 ${+dd} 日`;
  if (!r) { $("cal-day").innerHTML = `<h3>${title}</h3><div class="empty">這天沒有收支。</div>`; return; }
  const pnl = r.stock_pnl || 0, traded = r.stock_buy || r.stock_sell;
  const net = r.income - r.expense + pnl;   // 買賣股票本身不算，賣掉時賺賠的部分才算
  $("cal-day").innerHTML = `<h3>${title}</h3>
    <div class="day-sum">支出 <b>${ntd(r.expense)}</b>${r.income ? ` · 收入 <b class="up">+${r.income.toLocaleString()}</b>` : ""}
      ${pnl ? ` · 股票實現損益 <b class="${sign(pnl)}">${money(pnl)}</b>` : ""}
      · 淨額 <b class="${sign(net)}">${money(net)}</b></div>
    ${traded ? `<div class="day-sum small">📈 股票：${r.stock_buy ? `買進 ${ntd(r.stock_buy)}` : ""}${r.stock_buy && r.stock_sell ? "、" : ""}${r.stock_sell ? `賣出 ${ntd(r.stock_sell)}` : ""}
      （銀行的錢換成股票、或換回來，不算花費）</div>` : ""}
    <table><thead><tr><th>時間</th><th>類別</th><th>內容</th><th class="num">金額</th></tr></thead><tbody>
    ${r.items.map(t => `<tr><td class="muted">${esc(t.time)}</td><td class="nowrap">${ICONS[t.category] || ""} ${esc(t.category)}</td>
      <td>${esc(t.note)}</td><td class="num ${t.stock ? "muted" : t.amount > 0 ? "up" : ""}">${money(t.amount)}</td></tr>`).join("")}</tbody></table>`;
}
function moveMonth(step) {
  let [y, m] = calMonth; m += step;
  if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; }
  calMonth = [y, m];
  const prefix = dayKey(y, m, 1).slice(0, 8);
  calSel = Object.keys(calData).filter(k => k.startsWith(prefix)).sort().pop() || dayKey(y, m, 1);
  renderCal();
}
$("cal-prev").onclick = () => moveMonth(-1);
$("cal-next").onclick = () => moveMonth(1);
