const byId = id => document.getElementById(id);
const grid = byId('productGrid');
const search = byId('searchInput');
const filterSize = byId('sizeFilter');
const sortSelect = byId('sortFilter');
const categories = byId('categoryNav');
const dialog = byId('cartPanel');
const sort = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });
const money = amount => 'US$ ' + Number(amount).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fold = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const imageURL = value => typeof value === 'string' && (/^https:\/\//i.test(value) || /^\/api\/image\?id=[\w.%:-]+$/.test(value)) ? value : '';
const shoes = /(?:bot[ií]n|taco|f[uú]tbol campo|microtaco)/i;
const categoryFor = p => shoes.test(p.type + ' ' + p.category) ? 'Tacos'
  : /^(calzado|zapatos?)$/i.test(p.category) ? 'Zapatos' : p.category;
const state = { products:[], cart:new Map(), selections:new Map(), category:'Todo', whatsapp:'', mode:'loading', page:1 };
let loadPromise;
const pageSize = 24;

function rowFor(variantId) {
  for (const product of state.products) {
    const variant = product.variants.find(v => v.id === variantId);
    if (variant) return { product, variant };
  }
}
function variantLabel(v) { return [v.size || 'Única',v.color].filter(Boolean).join(' · '); }
function optionMarkup(values, selected, defaultText) {
  return `<option value="">${escape(defaultText)}</option>` + values.map(value =>
    `<option value="${escape(value)}"${selected === value ? ' selected' : ''}>${escape(value)}</option>`).join('');
}
function loadOptions() {
  const cats=['Todo',...new Set(state.products.map(p=>p.storeCategory).sort(sort.compare))];
  if (!cats.includes(state.category)) state.category='Todo';
  categories.innerHTML=cats.map(cat=>`<button class="nav-category${cat===state.category?' active':''}" type="button" data-category="${escape(cat)}" aria-pressed="${cat===state.category}">${escape(cat)}</button>`).join('');
  const sizes=[...new Set(state.products.flatMap(p=>p.variants.map(v=>v.size)))].filter(Boolean).sort(sort.compare);
  filterSize.innerHTML=optionMarkup(sizes, filterSize.value, 'Todas las tallas');
}
async function loadCatalog({ quiet = false } = {}) {
  if (loadPromise) return loadPromise;
  loadPromise=(async()=>{
    if (!quiet) byId('catalogStatus').textContent='Consultando existencias en NEXOSS…';
    try {
      const response=await fetch('/api/catalog',{headers:{Accept:'application/json'},cache:'no-store'});
      if (!response.ok) throw new Error('catalog');
      const data=await response.json();
      if (data?.success!==true || data?.company!=='MAKD SHOP' || !Array.isArray(data.products)) throw new Error('catalog');
      state.products=data.products.map(p=>({...p,storeCategory:categoryFor(p)}));
      state.whatsapp=/^58\d{10}$/.test(data.whatsapp || '')?data.whatsapp:'';
      state.mode='live';
      byId('catalogStatus').textContent=state.products.length ?
        `${state.products.length} modelos y ${state.products.reduce((n,p)=>n+p.variants.length,0)} variantes disponibles · Inventario NEXOSS` :
        'No hay mercancía disponible en este momento.';
      byId('retryCatalog').hidden=true;
      const featured=state.products.find(p=>imageURL(p.image));
      if (featured && byId('heroPhoto').hidden) {
        byId('heroPhoto').src=imageURL(featured.image);
        byId('heroPhoto').alt=featured.name;
        byId('heroPhoto').hidden=false;
        byId('heroLabel').textContent=featured.name;
      }
      for (const [id, qty] of state.cart) {
        const row=rowFor(id);
        if (!row) state.cart.delete(id); else if (qty>row.variant.stock) state.cart.set(id,row.variant.stock);
      }
    } catch {
      state.mode='unavailable';
      byId('catalogStatus').textContent='No se pudo confirmar el inventario. Reintenta para ver precios y tallas disponibles.';
      byId('retryCatalog').hidden=false;
    }
    loadOptions(); renderProducts(); renderCart();
  })();
  try { return await loadPromise; } finally { loadPromise=null; }
}
function renderProducts() {
  const term=fold(search.value.trim());
  const selectedSize=filterSize.value;
  const filtered=state.mode==='live' ? state.products.filter(p=>
    (state.category==='Todo' || state.category===p.storeCategory)
    && (!selectedSize || p.variants.some(v=>v.size===selectedSize))
    && (!term || term.split(/\s+/).every(word=>fold([p.name,p.brand,p.model,p.storeCategory,p.variants.map(v=>v.color).join(' ')].join(' ')).includes(word)))) : [];
  const lowest = p => Math.min(...p.variants.filter(v=>!selectedSize||v.size===selectedSize).map(v=>v.price));
  if (sortSelect.value==='price-asc') filtered.sort((a,b)=>lowest(a)-lowest(b));
  else if (sortSelect.value==='price-desc') filtered.sort((a,b)=>lowest(b)-lowest(a));
  else filtered.sort((a,b)=>sort.compare(a.name,b.name));
  byId('resultCount').textContent=state.mode==='live' ? `${filtered.length} resultados` : '';
  byId('moreProducts').hidden=filtered.length<=state.page*pageSize;
  grid.innerHTML=filtered.slice(0,state.page*pageSize).map(p=>{
    const variants=p.variants.filter(v=>!selectedSize||v.size===selectedSize).sort((a,b)=>sort.compare(a.size,b.size)||sort.compare(a.color,b.color));
    const picked=variants.find(v=>v.id===state.selections.get(p.id)) || (variants.length===1?variants[0]:null);
    const asset=imageURL(p.image);
    const px=picked?.price ?? Math.min(...variants.map(v=>v.price));
    const prefix=!picked && variants.some(v=>v.price!==px)?'Desde ':'';
    return `<article class="product-card">
      <div class="product-image">${asset?`<img src="${escape(asset)}" alt="${escape(p.name)}" loading="lazy" decoding="async">`:'<span class="photo-placeholder">MAKD SHOP · Sin foto</span>'}</div>
      <div class="product-info">
        <span class="product-category">${escape([p.brand,p.storeCategory].filter(Boolean).join(' · '))}</span>
        <h3>${escape(p.name)}</h3>
        <label class="variant-label">Talla y color
          <select data-variant="${escape(p.id)}" aria-label="Talla y color: ${escape(p.name)}">
            <option value="">Selecciona tu talla</option>${variants.map(v=>`<option value="${escape(v.id)}"${picked?.id===v.id?' selected':''}>${escape(variantLabel(v))}</option>`).join('')}
          </select>
        </label>
        <div class="product-bottom"><span class="product-price">${prefix}${money(px)}</span>
        <button type="button" class="add-button" data-add="${escape(p.id)}"${picked?'':' disabled'}>Agregar</button></div>
      </div>
    </article>`;
  }).join('');
  if (!filtered.length && state.mode==='live') grid.innerHTML='<p class="empty-cart">No hay productos con esos filtros.</p>';
}
function renderCart() {
  const items=[...state.cart].map(([id,qty])=>({row:rowFor(id),id,qty})).filter(x=>x.row);
  byId('cartCount').textContent=items.reduce((n,x)=>n+x.qty,0);
  byId('cartTotal').textContent=money(items.reduce((n,x)=>n+x.qty*x.row.variant.price,0));
  byId('cartItems').innerHTML=items.length?items.map(({row,id,qty})=>`<div class="cart-row"><div>
    <b>${escape(row.product.name)}</b><small>${escape(variantLabel(row.variant))} · ${qty} × ${money(row.variant.price)}</small></div>
    <button type="button" data-remove="${escape(id)}">Quitar uno</button></div>`).join(''):'<p class="empty-cart">No hay productos en tu bolsa.</p>';
  byId('checkoutButton').textContent=state.whatsapp?'Preparar pedido por WhatsApp':'Copiar pedido';
  byId('checkoutButton').disabled=!items.length || state.mode!=='live';
}
function orderText() {
  const lines = [...state.cart].flatMap(([id,quantity])=>{
    const row=rowFor(id);
    return row ? [`• ${quantity} × ${row.product.name} (${variantLabel(row.variant)}) · ${money(row.variant.price*quantity)}`] : [];
  });
  return ['Hola, quisiera confirmar disponibilidad para este pedido de MAKD Shop:', ...lines, `Subtotal consultado: ${byId('cartTotal').textContent}`].join('\n');
}
document.addEventListener('click',event=>{
  const target=event.target;
  if (!(target instanceof Element)) return;
  const cat=target.closest('[data-category]');
  if (cat) {
    state.category=cat.dataset.category;state.page=1;
    loadOptions();renderProducts();byId('catalog').scrollIntoView({behavior:'smooth'}); return;
  }
  const add=target.closest('[data-add]');
  if (add && state.mode==='live') {
    const p=state.products.find(x=>x.id===add.dataset.add);
    const id=add.closest('article')?.querySelector('select')?.value;
    const v=p?.variants.find(x=>x.id===id);
    if (!v) return;
    const count=state.cart.get(id)||0;
    if (count>=v.stock) {byId('catalogFeedback').textContent='No hay más unidades de esa variante.';return;}
    state.cart.set(id,count+1);renderCart();byId('catalogFeedback').textContent=`Agregado: ${p.name}, ${variantLabel(v)}.`;return;
  }
  const remove=target.closest('[data-remove]');
  if (remove) {
    const id=remove.dataset.remove, qty=state.cart.get(id)||0;
    if(qty<=1)state.cart.delete(id);else state.cart.set(id,qty-1);
    renderCart();
  }
});
grid.addEventListener('change',event=>{
  const select=event.target;
  if (!(select instanceof HTMLSelectElement) || !select.dataset.variant) return;
  state.selections.set(select.dataset.variant,select.value);
  const position=Array.from(grid.querySelectorAll('select')).indexOf(select);
  renderProducts();
  grid.querySelectorAll('select')[position]?.focus();
});
for (const control of [search,filterSize,sortSelect]) {
  control.addEventListener(control===search?'input':'change',()=>{state.page=1;renderProducts();});
}
byId('moreProducts').addEventListener('click',()=>{state.page++;renderProducts();});
byId('retryCatalog').addEventListener('click',()=>void loadCatalog());
byId('openCart').addEventListener('click',()=>dialog.showModal());
byId('closeCart').addEventListener('click',()=>dialog.close());
byId('checkoutButton').addEventListener('click',async()=>{
  // Keep a backup message even when authorization or the clipboard is unavailable.
  const before=[...state.cart].map(([id,q])=>[id,q,rowFor(id)?.variant.price]);
  await loadCatalog({quiet:true});
  if (state.mode!=='live') {byId('cartStatus').textContent='No se pudo comprobar el stock. Vuelve a intentarlo.';return;}
  if (!state.cart.size || JSON.stringify(before)!==JSON.stringify([...state.cart].map(([id,q])=>[id,q,rowFor(id)?.variant.price]))) {
    byId('cartStatus').textContent='Cambió el inventario o el precio. Revisa tu bolsa antes de continuar.';return;
  }
  const target=byId('orderText');target.value=orderText();target.hidden=false;
  if (state.whatsapp) {
    const link=byId('whatsappLink');link.href=`https://wa.me/${state.whatsapp}?text=${encodeURIComponent(target.value)}`;link.hidden=false;link.focus();
  } else {
    try {await navigator.clipboard.writeText(target.value);byId('cartStatus').textContent='Pedido copiado. La venta todavía no está confirmada.';}
    catch {target.focus();target.select();byId('cartStatus').textContent='Selecciona y copia el texto del pedido.';}
  }
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void loadCatalog({quiet:true});});
renderCart();void loadCatalog();
