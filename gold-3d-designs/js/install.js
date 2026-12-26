// The Install button. Chrome and Edge open their own install window; other browsers get the steps to follow.
const button = document.getElementById("install"), box = document.getElementById("installHelp"), steps = box.querySelector("p");
const inApp = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true, ua = navigator.userAgent;
let ask = null;
button.hidden = inApp;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; if (!inApp) button.hidden = false; });
addEventListener("appinstalled", () => { ask = null; button.hidden = true; });
function how() {
  if (/iPhone|iPad/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1)) return "Tap the Share button, then Add to Home Screen.";
  if (/Android/.test(ua)) return "Open the browser menu, then choose Install app or Add to Home screen.";
  if (/Edg\//.test(ua)) return "Open the menu (three dots, top right), choose Apps, then Install this site as an app. If you do not see that, open your Stock Count app once, close it, and refresh this page. If ANJ CAD Designs is already installed, it is in your Start menu.";
  if (/Chrome\//.test(ua)) return "Open the menu (three dots, top right), choose Cast, save and share, then Install page as app. If you do not see that, open your Stock Count app once, close it, and refresh this page. If ANJ CAD Designs is already installed, look for it on your computer.";
  if (/Safari\//.test(ua) && /Mac/.test(ua)) return "In the menu bar at the top, choose File, then Add to Dock.";
  return "This browser cannot install it. Open this page in Chrome or Edge and press Install app there.";
}
button.addEventListener("click", async () => {
  if (!ask) { // Chrome can need a few seconds before it is ready
    button.disabled = true; button.textContent = "One moment…"; for (let i = 0; i < 25 && !ask; i++) await new Promise(s => setTimeout(s, 200)); button.disabled = false; button.textContent = "Install app";
    if (!ask) { steps.textContent = how(); box.showModal(); return; }
  }
  const a = ask; ask = null; a.prompt(); await a.userChoice;
});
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
