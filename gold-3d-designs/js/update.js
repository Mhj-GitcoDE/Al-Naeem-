// This site is a web page only. Clears what its short-lived app version kept on the device; the other Al Naeem apps are not touched.
const base = new URL("./", location.href.split("#")[0].split("?")[0]).href;
navigator.serviceWorker?.getRegistration(base).then(r => { if (r && r.scope === base) r.unregister(); }).catch(() => {});
globalThis.caches?.keys().then(k => k.filter(n => n.startsWith("anj-gold-3d-")).forEach(n => caches.delete(n))).catch(() => {});
// Updates: the newest version loads each time the page opens. If one is posted while it is open, a bar offers it.
const stamp = t => (t.match(/js\/update\.js\?v=(\d+)/) || [])[1], mine = stamp(document.documentElement.innerHTML), bar = document.getElementById("update");
let last = Date.now();
async function look() {
  if (!mine || !bar.hidden || document.hidden) return;
  last = Date.now();
  try { const r = await fetch("index.html?check=" + last, { cache: "no-store" }), v = r.ok && stamp(await r.text()); if (v && v > mine) bar.hidden = false; } catch {}
}
setInterval(look, 10 * 60 * 1000);
document.addEventListener("visibilitychange", () => { if (Date.now() - last > 60 * 1000) look(); });
bar.querySelector("button").addEventListener("click", () => location.reload());
