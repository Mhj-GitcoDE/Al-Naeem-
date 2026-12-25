// The password screen. The password itself is not stored here, only a scrambled check of it.
const SALT = "eIVK1CYDj9Re2byXNawlEw==", TURNS = 600000, CHECK = "552adc4c8b7b4168574d75b08bc72f628a784b63a04976f3e00b9b651fd6c848", KEEP = "anj-gold-3d";
const box = document.getElementById("lock"), form = box.querySelector("form"), input = box.querySelector("input"), msg = box.querySelector("p[role]");
const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0)), b64 = u => btoa(String.fromCharCode(...u));
let key = null;
async function accept(bits) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", bits.slice(0, 32)));
  if ([...h].map(x => x.toString(16).padStart(2, "0")).join("") !== CHECK) return false;
  key = await crypto.subtle.importKey("raw", bits.slice(32), "AES-GCM", false, ["decrypt"]); box.hidden = true; document.body.classList.remove("locked"); return true;
}
async function stretch(word) { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(word), "PBKDF2", false, ["deriveBits"]); return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes(SALT), iterations: TURNS }, k, 512)); }
let kept; try { kept = localStorage.getItem(KEEP); } catch {}
if (kept) accept(bytes(kept)).then(ok => ok || input.focus()); else input.focus();
form.addEventListener("submit", async e => {
  e.preventDefault(); msg.textContent = "Checking…"; const bits = await stretch(input.value.trim());
  if (await accept(bits)) { msg.textContent = ""; try { localStorage.setItem(KEEP, b64(bits)); } catch {} } else { msg.textContent = "That password is not right. Try again."; input.select(); }
});
document.getElementById("lockNow").addEventListener("click", () => { try { localStorage.removeItem(KEEP); } catch {} location.reload(); });
// Opens one of the locked CAD files: the first 12 bytes are its number, the rest is the file.
export async function unlockFile(url) { const u = new Uint8Array(await (await fetch(url)).arrayBuffer()); return crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, key, u.slice(12)); }
