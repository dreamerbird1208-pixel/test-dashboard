// ---------------- 📍 地圖
let map, layer;
async function loadMap() {
  const m = await get("places.json");
  if (!map) {
    map = L.map("map", { worldCopyJump: true });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  }
  if (layer) layer.remove();
  layer = L.featureGroup().addTo(map);
  const blue = css("--series-1") || "#257de0";
  // 長途交通：每一段一條線（出發的機場 / 車站 → 抵達的地方）；搭過的實線，已訂還沒出發的虛線
  // 去程和回程是同一條線：只畫一次、班次都放進提示，不然兩條虛線疊在一起看起來像實線
  const draw = (segs, style) => {
    const seen = {};
    segs.forEach(s => {
      const k = [s.from, s.to].map(p => p.map(v => (+v).toFixed(2)).join()).sort().join("|");
      if (seen[k]) { seen[k].text += "<br>" + esc(s.label); seen[k].line.setTooltipContent(seen[k].text); return; }
      seen[k] = { text: esc(s.label), line: L.polyline([s.from, s.to], { color: blue, weight: 2, opacity: .8, ...style }).addTo(layer) };
      seen[k].line.bindTooltip(seen[k].text);
    });
  };
  draw(m.route, {});
  draw(m.booked, { dashArray: "6 6" });
  // 去過的時間：3 天以內一天一天列（11/09、12/06），去很多天的寫「第一天 ～ 最後一天（去過幾天）」；今年的不寫年份（只有日期數字，不用跳脫）
  const thisYear = new Date().getFullYear() + "-";
  const md = d => d.startsWith(thisYear) ? d.slice(5).replace("-", "/") : d.replaceAll("-", "/");
  const when = p => { const ds = p.days || [p.first];
    return ds.length <= 3 ? ds.map(md).join("、") : `${md(ds[0])} ～ ${md(ds[ds.length - 1])} <span class="nowrap">（去過 ${ds.length} 天）</span>`; };
  const markers = m.pins.map(p => {
    const mk = L.circleMarker([p.lat, p.lng], { radius: 7, color: "#fff", weight: 2, fillColor: blue, fillOpacity: 1 })
      .bindPopup(`<b>${esc(p.name)}</b><br><span style="color:#666">${when(p)}</span>
        <br>${esc(p.latest)}${p.photo ? `<img src="${esc(p.photo)}?v=${version}" alt="${esc(p.name)} 的貼文插圖">` : ""}`)
      .addTo(layer);
    return [p, mk];
  });
  const c = m.current;
  if (c.lat != null) {
    L.marker([c.lat, c.lng], { icon: L.divIcon({ className: "pin-now", html: `<img src="avatar.png" alt="小怯">`, iconSize: [44, 44], iconAnchor: [22, 22], popupAnchor: [0, -22] }),
                               zIndexOffset: 1000 })
      .bindPopup(`<b>小怯現在在這裡</b><br>${esc(c.name)}<br><span style="color:#666">${esc(c.where)}</span>`).addTo(layer);
  }
  const bounds = layer.getBounds();
  if (bounds.isValid()) map.fitBounds(bounds.pad(0.2), { maxZoom: 13 }); else map.setView([25.05, 121.55], 11);
  setTimeout(() => map.invalidateSize(), 50);   // 分頁剛顯示時重新量尺寸
  const tbody = $("place-list");
  tbody.innerHTML = "";
  markers.slice().sort((a, b) => b[0].last.localeCompare(a[0].last)).forEach(([p, mk]) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${esc(p.name)}</td><td class="muted">${when(p)}</td>`;
    tr.firstElementChild.onclick = () => { map.setView(mk.getLatLng(), 14); mk.openPopup(); scrollTo({ top: 0, behavior: "smooth" }); };
    tbody.appendChild(tr);
  });
  if (!markers.length) tbody.innerHTML = `<tr><td colspan="2" class="empty">還沒有去過的地方。</td></tr>`;
}
