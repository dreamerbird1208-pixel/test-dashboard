// ---------------- 分頁
const loaders = { blog: loadBlog, trip: loadTrip, map: loadMap, money: loadMoney, friends: loadFriends };
async function show() {
  const name = location.hash.slice(1).split("/")[0];
  const page = (name in loaders) ? name : "blog";
  document.querySelectorAll(".page").forEach(s => s.hidden = s.id !== "page-" + page);
  document.querySelectorAll("nav a").forEach(a => a.classList.toggle("on", a.dataset.page === page));
  try {
    const d = await get("data.json");
    version = encodeURIComponent(d.updated_at);
    $("intro").innerHTML = (d.intro || []).map(s => `<p>${esc(s)}</p>`).join("")
      + (d.mood ? `<p class="mood">「${esc(d.mood)}」</p>` : "")
      + ((d.friends || []).length ? `<p class="friends-link"><a href="#friends">👥 follower · ${d.friends.length} →</a></p>` : "");
    $("intro").hidden = !(d.intro || []).length && !d.mood;
    $("testflag").hidden = !d.test;
    $("meta").textContent = `📍 現在在 ${d.where}${d.weather ? " · " + d.weather : ""} · 更新於 ${d.updated_at}（台灣時間，每小時更新）`;
    await loaders[page]();
  } catch (e) { $("meta").textContent = "讀不到資料：" + e; }
}
addEventListener("hashchange", show);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", show);
setInterval(() => { if (!location.hash.startsWith("#blog") && location.hash) show(); }, 10 * 60 * 1000);
show();
