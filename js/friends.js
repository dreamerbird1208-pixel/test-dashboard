// ---------------- 👥 follower（自介下面的連結點進來，#friends）：每位朋友一張名片，頭貼在左、字在右
async function loadFriends() {
  const d = await get("data.json");
  $("friend-list").innerHTML = (d.friends || []).map(f => `<article class="namecard">
      ${f.avatar ? `<img class="nc-avatar" src="${esc(f.avatar)}?v=${version}" alt="${esc(f.name)} 的頭貼">`
                 : `<div class="nc-avatar nc-initial" aria-hidden="true">${esc([...f.name][0])}</div>`}
      <div>
        <h3>${esc(f.name)} ${f.tags.map(t => `<span class="nc-tag">${esc(t)}</span>`).join("")}</h3>
        <p>${esc(f.intro)}</p>
      </div>
    </article>`).join("") || `<div class="empty">還沒有朋友的資料。</div>`;
  scrollTo({ top: 0 });
}
