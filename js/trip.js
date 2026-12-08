// ---------------- 🗺️ 旅程
// 三種畫面：
//   #trip          下一趟還沒出發 → 只放「預告」卡片和連結；旅程進行中 → 直接放行程（上面標「第幾天」）
//   #trip/next     點預告進來：完整的預計行程 + 已訂的交通住宿（虛線框、標「還沒出發」）
//   #trip/<名稱>   去過的旅程
async function loadTrip() {
  const t = await get("trip.json");
  const pick = decodeURIComponent(location.hash.split("/")[1] || "");
  const past = t.past.find(p => p.name === pick);
  const z = t.teaser, day = s => s.slice(5).replace("-", "/");
  const planned = !!z && !/進行|結束/.test(z.status) && (/規劃/.test(z.status) || (z.start && z.days_left > 0));
  const ongoing = !!z && !planned && z.start && z.days_left <= 0 && z.day_no <= z.total;
  const showNext = pick === "next" && planned;
  const countdown = !z || !z.start ? "還在規劃中" : z.days_left > 0 ? `還有 <b>${z.days_left}</b> 天出發` : "<b>今天出發！</b>";

  // 小怯現在
  const n = t.now || {};
  $("trip-now-card").innerHTML = n.status || n.place ? `<div class="muted small">📍 小怯現在</div>
    <div class="teaser-title">${esc(n.status || n.place)}</div>
    <div class="muted small">${esc(n.place)}${n.where ? `（${esc(n.where)}）` : ""} · 當地 ${esc(n.local_time)}</div>
    ${n.doing ? `<div class="now-doing">最近做的事：${esc(n.doing)} <span class="muted small">${esc(n.doing_at)}</span></div>` : ""}` : "";

  // 預告卡片
  $("trip-teaser").innerHTML = planned ? `<div class="muted small">🔜 下一趟預告</div>
    <div class="teaser-title"><a href="#trip/next">${esc(z.title)}</a></div>
    <div>${z.start ? `${day(z.start)} ～ ${day(z.end)} · ` : ""}${countdown}${z.status ? ` <span class="muted">（${esc(z.status)}）</span>` : ""}</div>
    ${z.why ? `<div class="muted small">${esc(z.why)}</div>` : ""}
    <a class="btn" href="#trip/next">看完整的規劃 →</a>` : "";

  // 行程本體
  let main = "";
  if (past) {
    main = md(past.md) + (past.posts && past.posts.length
      ? `<h3>📝 這趟旅程的貼文</h3><ul class="trip-posts">` + past.posts.map(p =>
          `<li><a href="#blog/${p.id}">${esc(p.date.slice(5).replace("-", "/"))} · ${esc(p.place)}</a>
           <span class="muted">${esc(p.excerpt)}</span></li>`).join("") + "</ul>" : "");
  } else if (showNext) {
    main = `<div class="trip-badge">🔜 預計的行程 · ${countdown}</div>` + md(t.current);
  } else if (t.current && !planned) {
    main = (ongoing ? `<div class="trip-badge now">🧳 旅程進行中 · 第 ${z.day_no} 天（共 ${z.total} 天）</div>` : "") + md(t.current);
  } else if (!t.current) {
    main = `<div class="empty">在台北的家休息中，下一趟還在想要去哪。</div>`;
  }
  $("trip-current").innerHTML = main;
  $("trip-main").classList.toggle("planned", showNext);

  // 已訂的交通與住宿：看預計行程或旅程進行中時才放
  const b = t.bookings;
  $("trip-bookings").innerHTML = b.items.length
    ? `<table><thead><tr><th></th><th>班次 / 旅館</th><th>路線 / 地址</th><th>時間（當地）</th><th class="num">價錢</th></tr></thead><tbody>` +
      b.items.map(i => `<tr><td>${i.icon}</td><td>${link(i.links[0], i.name)}${i.links.length ? `<div class="src">${i.links.map(u => link(u, host(u))).join(" · ")}</div>` : ""}</td><td class="muted">${esc(i.route)}</td>
        <td style="white-space:nowrap">${esc(i.when)}</td><td class="num">${esc(i.price)}</td></tr>`).join("") + "</tbody></table>"
    : `<div class="empty">目前沒有訂任何交通和住宿。</div>`;
  $("trip-checks").innerHTML = b.checks.map(c => `<li>${c.ok ? "✅" : "❌"} ${esc(c.text)}</li>`).join("");
  $("trip-checks").hidden = !b.checks.length;

  // 去過的旅程只列連結，點進去才在同一頁換成那趟的內容（#trip/名稱），頁面不會越拉越長
  $("trip-past").innerHTML = t.past.length
    ? "<ul>" + t.past.map(p => `<li><a href="#trip/${encodeURIComponent(p.name)}">${esc(p.name)}</a></li>`).join("") + "</ul>"
    : `<div class="empty">還沒有去過的旅程。</div>`;

  const detail = !!past || showNext;
  $("trip-back").hidden = !detail;
  $("trip-teaser").hidden = detail || !planned;
  $("trip-now-card").hidden = detail || !$("trip-now-card").innerHTML;
  $("trip-main").hidden = !main;
  $("trip-book").hidden = !!past || (planned && !showNext) || (!b.items.length && !b.checks.length);
  $("trip-past").parentElement.hidden = showNext;
  if (detail) scrollTo({ top: 0 });
}