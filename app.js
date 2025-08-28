/* ArtConnect — Main JS
   Member 1: UI/Animations
   Member 2: Products/Cart/Wishlist
   Member 3: Extras/Performance
*/

const $ = (sel, el=document)=> el.querySelector(sel);
const $$ = (sel, el=document)=> Array.from(el.querySelectorAll(sel));

// Init
window.addEventListener('DOMContentLoaded', ()=>{
  initTheme();
  initSwiper();
  AOS.init({ once:true, duration:700, easing:'ease-out' });
  $('#year').textContent = new Date().getFullYear();
  renderProducts(PRODUCTS);
  bindFilters();
  bindSearch();
  bindImageDownloader();
  bindCartDrawer();
});

/* ===== Theme ===== */
const THEME_KEY = 'ac-theme';
function applyTheme(t){ document.documentElement.setAttribute('data-theme', t); }
function initTheme(){
  applyTheme(localStorage.getItem(THEME_KEY)||'light');
  $('#themeToggle').addEventListener('click', ()=>{
    const next = (localStorage.getItem(THEME_KEY)==='dark') ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
    $('#themeToggle').textContent = next==='dark' ? '☀️' : '🌙';
  });
}

/* ===== Swiper ===== */
function initSwiper(){
  new Swiper('.hero-swiper', {
    loop:true,
    autoplay:{ delay:3500, disableOnInteraction:false },
    pagination:{ el: '.swiper-pagination' }
  });
}

/* ===== Toast ===== */
function toast(msg){
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(()=> t.classList.remove('show'), 2000);
}

/* ===== Render Products ===== */
let WISHLIST = new Set(JSON.parse(localStorage.getItem('ac-wishlist')||'[]'));
let CART = JSON.parse(localStorage.getItem('ac-cart')||'[]');
updateCartCount();

function renderProducts(list){
  const grid = $('#productGrid');
  grid.innerHTML = '';
  list.forEach(p=>{
    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
      <span class="badge">${p.category}</span>
      <button class="heart ${WISHLIST.has(p.id)?'liked':''}" title="Add to wishlist">♥</button>
      <button class="addcart" title="Add to cart">🛒</button>
      <img loading="lazy" src="${p.img}" alt="${p.title}">
      <div class="product-body">
        <div class="product-title">${p.title}</div>
        <div class="price">₹${p.price}</div>
        <div class="rating">${'⭐'.repeat(p.rating)}</div>
      </div>
    `;
    // Wishlist
    card.querySelector('.heart').addEventListener('click', (e)=>{
      e.stopPropagation();
      if(WISHLIST.has(p.id)) WISHLIST.delete(p.id); else WISHLIST.add(p.id);
      localStorage.setItem('ac-wishlist', JSON.stringify([...WISHLIST]));
      e.currentTarget.classList.toggle('liked');
      toast(WISHLIST.has(p.id)?'Added to Wishlist ❤️':'Removed from Wishlist 💔');
    });
    // Cart
    card.querySelector('.addcart').addEventListener('click', (e)=>{
      e.stopPropagation();
      CART.push(p);
      localStorage.setItem('ac-cart', JSON.stringify(CART));
      updateCartCount();
      renderCartItems();
      toast('Added to Cart 🛒');
    });
    grid.appendChild(card);
  });
}

/* ===== Filters & Search ===== */
function bindFilters(){
  $('#categoryFilter').addEventListener('change', applyFilters);
  $('#sortFilter').addEventListener('change', applyFilters);
}
function applyFilters(){
  const cat = $('#categoryFilter').value;
  const sort = $('#sortFilter').value;
  let list = [...PRODUCTS];
  if(cat !== 'all') list = list.filter(p => p.category === cat);
  if(sort === 'low-high') list.sort((a,b)=> a.price - b.price);
  if(sort === 'high-low') list.sort((a,b)=> b.price - a.price);
  renderProducts(list);
}
function bindSearch(){
  $('#searchForm').addEventListener('submit', (e)=>{
    e.preventDefault();
    const q = $('#searchInput').value.trim().toLowerCase();
    if(!q){ toast('Type something to search'); return; }
    const list = PRODUCTS.filter(p => (p.title+p.category).toLowerCase().includes(q));
    renderProducts(list);
  });
  $('#searchInput').addEventListener('input', (e)=>{
    const q = e.target.value.toLowerCase();
    const list = PRODUCTS.filter(p => (p.title+p.category).toLowerCase().includes(q));
    renderProducts(list);
  });
}

/* ===== Download All Images ===== */
function bindImageDownloader(){
  $('#downloadImages').addEventListener('click', async ()=>{
    const imgs = Array.from(document.querySelectorAll('img')).map(i=> i.currentSrc || i.src);
    const unique = [...new Set(imgs)];
    if(!unique.length) return toast('No images found');
    toast('Preparing images…');
    const zip = new JSZip();
    const folder = zip.folder('artconnect-images');
    let ok=0;
    for(let i=0;i<unique.length;i++){
      try{
        const res = await fetch(unique[i]);
        const blob = await res.blob();
        const ext = (unique[i].split('.').pop()||'jpg').split('?')[0];
        folder.file(`img-${String(i+1).padStart(2,'0')}.${ext}`, blob);
        ok++;
      }catch(e){/* ignore */}
    }
    const out = await zip.generateAsync({type:'blob'});
    saveAs(out, 'artconnect-images.zip');
    toast(`Downloaded ${ok} images`);
  });
}

/* ===== Cart Drawer ===== */
function bindCartDrawer(){
  $('#openCart').addEventListener('click', ()=> $('#cartDrawer').classList.add('open'));
  $('#closeCart').addEventListener('click', ()=> $('#cartDrawer').classList.remove('open'));
  renderCartItems();
  $('#checkoutBtn').addEventListener('click', ()=> toast('Demo checkout — integrate payment later.'));
}
function renderCartItems(){
  const wrap = $('#cartItems');
  wrap.innerHTML = '';
  let total = 0;
  CART.forEach((p,idx)=>{
    total += p.price;
    const item = document.createElement('div');
    item.className = 'cart-item';
    item.innerHTML = `
      <img src="${p.img}" alt="${p.title}">
      <div>
        <div style="font-weight:600">${p.title}</div>
        <div class="price">₹${p.price}</div>
      </div>
      <button class="icon-btn remove">✖</button>
    `;
    item.querySelector('.remove').addEventListener('click', ()=>{
      CART.splice(idx,1);
      localStorage.setItem('ac-cart', JSON.stringify(CART));
      renderCartItems();
      updateCartCount();
    });
    wrap.appendChild(item);
  });
  $('#cartTotal').textContent = '₹' + total;
}
function updateCartCount(){ $('#cart-count').textContent = CART.length; }
