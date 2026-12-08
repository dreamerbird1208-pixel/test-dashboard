// ---------------- 📝 日誌
let posts = [], shown = 0;
function renderPosts(n) {
  const box = $("posts");
  posts.slice(shown, shown + n).forEach(p => {
    const el = document.createElement("article");
    el.className = "card post";
    el.innerHTML = `<div class="when">${esc(p.at)}${p.place ? " · 📍 " + esc(p.place) : ""}${p.weather ? " · " + esc(p.weather) : ""}</div>
      <div class="photos">${p.images.map(src => `<a href="${esc(src)}" target="_blank">
        <img src="${esc(src)}?v=${version}" alt="小怯貼文的插圖" loading="lazy"></a>`).join("")}</div>`;
    const cap = document.createElement("p");
    cap.className = "caption";
    cap.textContent = p.text;
    el.appendChild(cap);
    box.appendChild(el);
  });
  shown = Math.min(posts.length, shown + n);
  $("more").hidden = shown >= posts.length;
}
async function loadBlog() {
  posts = await get("posts.json");
  // #blog/貼文編號：只看那一篇（旅程回顧裡的連結會連到這裡）
  const one = location.hash.split("/")[1];
  if (one) posts = posts.filter(p => String(p.id) === one);
  $("posts").innerHTML = (one ? `<p><a href="#blog">← 看全部貼文</a></p>` : "")
    + (posts.length ? "" : `<div class="empty">${one ? "找不到這篇貼文（可能太舊，網站只留最近 150 篇）。" : "還沒有貼文。"}</div>`);
  shown = 0;
  renderPosts(10);
  if (one) scrollTo({ top: 0 });
}
$("more").onclick = () => renderPosts(10);
