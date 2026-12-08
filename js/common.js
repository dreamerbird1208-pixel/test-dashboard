// 共用的小工具：取元素、讀 CSS 顏色、數字格式、跳脫 HTML、讀資料檔
const $ = id => document.getElementById(id);
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const ntd = v => "NT$ " + Math.round(v).toLocaleString("zh-TW");
const short = v => Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(2) + "M" : Math.abs(v) >= 1e3 ? Math.round(v / 1e3) + "K" : v;
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const md = s => DOMPurify.sanitize(marked.parse(s || ""));
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
const link = (u, text) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text);
// 漲跌的顏色（.up 紅、.down 綠）：台股和台幣照台灣習慣紅漲綠跌；美股照美國習慣綠漲紅跌（market 傳 "US"）
const sign = (v, market) => !v ? "" : (v > 0) !== (market === "US") ? "up" : "down";
const get = async name => (await fetch(name + "?t=" + Date.now())).json();
let version = "";
