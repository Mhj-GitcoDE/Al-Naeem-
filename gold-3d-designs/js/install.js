// The Install button. Chrome and Edge open their own install window; other browsers get the steps to follow.
const buttons = document.querySelectorAll("[data-install]"), box = document.getElementById("installHelp"), steps = box.querySelector("p");
const inApp = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true, ua = navigator.userAgent;
let ask = null;
const hide = () => { for (const b of buttons) b.hidden = true; };
if (inApp) hide();
addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; });
addEventListener("appinstalled", () => { ask = null; hide(); });
function how() {
  if (/iPhone|iPad/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1)) return "Tap the Share button, then Add to Home Screen.";
  if (/Android/.test(ua)) return "Open the browser menu, then choose Install app or Add to Home screen.";
  if (/Edg\//.test(ua)) return "Open the menu (three dots, top right), choose Apps, then Install this site as an app. If you do not see that, open your Stock Count app once, close it, and refresh this page. If Al Naeem Jewellery CAD is already installed, it is in your Start menu.";
  if (/Chrome\//.test(ua)) return "Open the menu (three dots, top right), choose Cast, save and share, then Install page as app. If you do not see that, open your Stock Count app once, close it, and refresh this page. If Al Naeem Jewellery CAD is already installed, look for it on your computer.";
  if (/Safari\//.test(ua) && /Mac/.test(ua)) return "In the menu bar at the top, choose File, then Add to Dock.";
  return "This browser cannot install it. Open this page in Chrome or Edge and press Install app there.";
}
async function install() {
  // The direct install call works even when another Al Naeem app from this address is already installed.
  if (typeof navigator.install === "function") {
    try { await navigator.install(); hide(); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  if (ask) { const a = ask; ask = null; a.prompt(); await a.userChoice; return; }
  steps.textContent = how(); box.showModal();
}
for (const b of buttons) b.addEventListener("click", install);
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});

// Updates: the newest version loads each time the app opens. If one is posted while it is open, a bar offers it.
const stamp = t => (t.match(/js\/install\.js\?v=(\d+)/) || [])[1], mine = stamp(document.documentElement.innerHTML), bar = document.getElementById("update");
let last = Date.now();
async function look() {
  if (!mine || !bar.hidden || document.hidden) return;
  last = Date.now();
  try { const r = await fetch("index.html?check=" + last, { cache: "no-store" }), v = r.ok && stamp(await r.text()); if (v && v > mine) bar.hidden = false; } catch {}
}
setInterval(look, 10 * 60 * 1000);
document.addEventListener("visibilitychange", () => { if (Date.now() - last > 60 * 1000) look(); });
bar.querySelector("button").addEventListener("click", () => location.reload());
