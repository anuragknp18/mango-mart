/* Mango Mart: shared code used by every page.
   Storage, login state, cart helpers, header/footer and toast live here. */

/* ---------- storage (falls back to memory if the browser blocks it) ---------- */
const mem = {};
const S = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : (k in mem ? mem[k] : d); } catch (e) { return k in mem ? mem[k] : d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const $ = id => document.getElementById(id);
const hash = s => { let h = 5381; for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return String(h); }; // demo only, NOT secure
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = n => '₹' + Number(n).toLocaleString('en-IN');

/* ---------- data ---------- */
const PRODUCTS = [
  { id: 1, name: 'Alphonso Mango Box', cat: 'Fruits', price: 599, emoji: '🥭' },
  { id: 2, name: 'Sourdough Loaf', cat: 'Bakery', price: 149, emoji: '🍞' },
  { id: 3, name: 'Masala Chai Blend', cat: 'Pantry', price: 249, emoji: '🫖' },
  { id: 4, name: 'Fresh Strawberries', cat: 'Fruits', price: 199, emoji: '🍓' },
  { id: 5, name: 'Butter Croissants (4)', cat: 'Bakery', price: 179, emoji: '🥐' },
  { id: 6, name: 'Cold Brew Coffee', cat: 'Drinks', price: 229, emoji: '☕' },
  { id: 7, name: 'Orange Juice 1L', cat: 'Drinks', price: 129, emoji: '🍊' },
  { id: 8, name: 'Wildflower Honey', cat: 'Pantry', price: 349, emoji: '🍯' },
  { id: 9, name: 'Avocados (3)', cat: 'Fruits', price: 259, emoji: '🥑' },
  { id: 10, name: 'Chocolate Cake Slice', cat: 'Bakery', price: 119, emoji: '🍰' },
  { id: 11, name: 'Roasted Cashews', cat: 'Pantry', price: 399, emoji: '🥜' },
  { id: 12, name: 'Coconut Water', cat: 'Drinks', price: 79, emoji: '🥥' }
];
const COLORS = ['#f08a00', '#2f7d5b', '#3b6fd1', '#b0447a', '#7a5af0', '#555b66'];
const P = id => PRODUCTS.find(p => p.id === id);

/* ---------- accounts, cart, orders ---------- */
const users = () => S.get('mm_users', []);
const me = () => { const e = S.get('mm_session', null); return e ? users().find(u => u.email === e) || null : null; };
const cart = () => S.get('mm_cart', []);
const cartCount = () => cart().reduce((a, i) => a + i.qty, 0);
const ordersOf = e => S.get('mm_orders', {})[e] || [];
function updateUser(patch) {
  const us = users(), e = S.get('mm_session');
  const i = us.findIndex(x => x.email === e);
  us[i] = { ...us[i], ...patch };
  S.set('mm_users', us);
}
function totals() {
  const sub = cart().reduce((a, i) => a + P(i.id).price * i.qty, 0);
  const ship = sub === 0 || sub >= 999 ? 0 : 49;
  const gst = Math.round(sub * 0.05);
  return { sub, ship, gst, total: sub + ship + gst };
}

/* ---------- small UI helpers ---------- */
const PAGE = document.body.dataset.page;
const url = r => (r === 'home' ? 'index.html' : r + '.html');
const go = r => { location.href = r.endsWith('.html') ? r : url(r); };
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200);
}
const flash = msg => S.set('mm_flash', msg);          // show a toast on the NEXT page
const setErr = m => { const e = $('err'); if (e) e.textContent = m; };

const prodCard = p => `<div class="card prod"><div class="pic">${p.emoji}</div><span class="tag">${p.cat}</span><h3>${esc(p.name)}</h3><div class="price">${inr(p.price)}</div><button class="btn sm" data-add="${p.id}">Add to cart</button></div>`;
const summary = t => `<div class="sum"><span>Subtotal</span><span>${inr(t.sub)}</span></div><div class="sum"><span>Delivery</span><span>${t.ship ? inr(t.ship) : 'Free'}</span></div><div class="sum"><span>GST (5%)</span><span>${inr(t.gst)}</span></div><div class="sum t"><span>Total</span><span>${inr(t.total)}</span></div>`;
const avatar = u => `<div class="avatar" style="background:${u.color || COLORS[0]}">${esc((u.name || '?').trim()[0]?.toUpperCase() || '?')}</div>`;

/* ---------- header + footer ---------- */
function renderChrome() {
  const u = me();
  const nav = [['home', 'Home'], ['products', 'Products']].concat(u ? [['orders', 'Orders']] : []);
  $('hdr').innerHTML = `<div class="nav"><a class="logo" href="index.html">🥭 Mango Mart</a>
    <nav class="links">${nav.map(([k, l]) => `<a class="l ${k === PAGE ? 'on' : ''}" href="${url(k)}">${l}</a>`).join('')}</nav>
    <div class="right"><a class="btn ghost sm" href="cart.html">🛒 Cart<span class="badge">${cartCount()}</span></a>` +
    (u ? `<a class="btn ghost sm" href="account.html">👤 ${esc(u.name.split(' ')[0])}</a>`
       : `<a class="btn ghost sm" href="login.html">Log in</a><a class="btn sm" href="signup.html">Sign up</a>`) + `</div></div>`;
  $('ftr').innerHTML = 'Mango Mart is a demo project. Nothing here is real: no real orders, no real payments. Please don\'t enter real passwords or card numbers.';
}

/* ---------- page guards ---------- */
let STOP = false; // true while we are redirecting; page scripts then do nothing
if (document.body.dataset.protected === '1' && !me()) {
  flash('Please log in first'); S.set('mm_next', url(PAGE)); STOP = true; location.replace('login.html');
}
if (document.body.dataset.guest === '1' && me()) { STOP = true; location.replace('account.html'); }
const page = fn => { if (!STOP) fn(); };

page(() => {
  renderChrome();
  const f = S.get('mm_flash', null);
  if (f) { S.set('mm_flash', null); toast(f); }
});

/* "Add to cart" buttons work on every page that shows products */
document.addEventListener('click', ev => {
  const t = ev.target.closest('[data-add]'); if (!t) return;
  const c = cart(), i = c.find(x => x.id == t.dataset.add);
  i ? i.qty++ : c.push({ id: +t.dataset.add, qty: 1 });
  S.set('mm_cart', c); toast('Added to cart'); renderChrome();
});
