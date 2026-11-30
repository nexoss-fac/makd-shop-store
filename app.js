const demoProducts = [
  {id:1,name:"Runner Street Pro",category:"Zapatos",price:89,image:"https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80",tag:"Destacado"},
  {id:2,name:"Taco Velocity FG",category:"Tacos",price:79,image:"https://images.unsplash.com/photo-1511886929837-354d827aae26?auto=format&fit=crop&w=700&q=80",tag:"Cancha"},
  {id:3,name:"Gorra Urban Classic",category:"Gorras",price:28,image:"https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=700&q=80",tag:"Estilo"},
  {id:4,name:"Medias Sport Crew",category:"Medias",price:12,image:"https://images.unsplash.com/photo-1582966772680-860e372bb558?auto=format&fit=crop&w=700&q=80",tag:"Esencial"},
  {id:5,name:"Training Essentials",category:"Accesorios",price:24,image:"https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=700&q=80",tag:"Training"},
  {id:6,name:"Daily Motion",category:"Zapatos",price:95,image:"https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80",tag:"Nuevo"},
  {id:7,name:"Football Control",category:"Tacos",price:84,image:"https://images.unsplash.com/photo-1511886929837-354d827aae26?auto=format&fit=crop&w=700&q=80",tag:"Fútbol"},
  {id:8,name:"Cap Essential",category:"Gorras",price:30,image:"https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=700&q=80",tag:"Clásico"}
];
let products=[];
let selectedCategory="Todos";
let catalogMode="loading";
const catalogStatus=document.createElement('p');
catalogStatus.className='demo-note';
catalogStatus.setAttribute('role','status');
document.getElementById('catalog').insertBefore(catalogStatus,document.getElementById('productGrid'));
const money=n=>Number(n).toFixed(2);
function safeImage(value){try{const url=new URL(value,location.origin);return ['https:','http:'].includes(url.protocol)?url.href:''}catch{return ''}}
function normalizeCatalog(raw){
 const list=Array.isArray(raw)?raw:Array.isArray(raw?.products)?raw.products:[];
 return list.filter(p=>p&&p.id!=null&&typeof p.name==='string'&&Number.isFinite(Number(p.price))&&Number(p.price)>=0&&Number(p.stock)>0).map(p=>({id:String(p.id),name:p.name,category:p.category||'Accesorios',price:Number(p.price),image:safeImage(p.image),stock:Number(p.stock),tag:p.tag||'Disponible',variants:Array.isArray(p.variants)?p.variants:[]}));
}
async function loadCatalog(){
 const endpoint='/api/catalog';
 catalogStatus.textContent='Consultando catálogo de MAKD SHOP…';
 try{
  const response=await fetch(endpoint,{headers:{Accept:'application/json'},cache:'no-store'});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const data=await response.json();
  if(data?.success!==true||data?.company!=='MAKD SHOP'||!Array.isArray(data.products))throw new Error('Respuesta de catálogo no válida o empresa incorrecta');
  products=normalizeCatalog(data);
  catalogMode='live';
  catalogStatus.textContent=products.length?'Catálogo de MAKD SHOP · Existencias consultadas en NEXOSS':'No hay productos publicados actualmente.';
 }catch(error){
  console.warn('Catálogo real no disponible:',error.message);
  products=[];catalogMode='unavailable';
  catalogStatus.textContent='El catálogo real todavía no está disponible. No se muestran precios ni existencias de demostración como reales.';
 }
 renderProducts();
}

let cart=[];
const grid=document.getElementById("productGrid");
const search=document.getElementById("searchInput");
function escapeHTML(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function renderProducts(){
 const term=search.value.trim().toLowerCase();
 const visible=products.filter(p=>(selectedCategory==="Todos"||p.category===selectedCategory)&&(!term||[p.name,p.category].some(v=>v.toLowerCase().includes(term))));
 document.getElementById("resultCount").textContent=visible.length+" PRODUCTOS";
 grid.innerHTML=visible.length?visible.map(p=>`<article class="product-card"><div class="product-image">${p.tag?`<span class="product-badge">${escapeHTML(p.tag)}</span>`:""}${p.image?`<img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" loading="lazy">`:""}</div><div class="product-info"><span class="product-category">${escapeHTML(p.category)}</span><h3>${escapeHTML(p.name)}</h3><div class="product-bottom"><span class="product-price">$ ${p.price.toFixed(2)}</span><button class="add-button" data-add="${escapeHTML(p.id)}">+ Agregar</button></div></div></article>`).join(""):'<p class="empty-cart">No hay productos disponibles con esos filtros.</p>';
}
function renderCart(){
 document.getElementById("cartCount").textContent=cart.reduce((n,item)=>n+item.qty,0);
 document.getElementById("cartTotal").textContent="$"+cart.reduce((n,item)=>n+item.price*item.qty,0).toFixed(2);
 document.getElementById("cartItems").innerHTML=cart.length?cart.map(item=>`<div class="cart-row"><img src="${item.image}" alt=""><div><b>${item.name}</b><small>${item.qty} × $ ${item.price.toFixed(2)}</small></div><button data-remove="${item.id}" aria-label="Quitar ${item.name}">Quitar</button></div>`).join(""):'<p class="empty-cart">Tu bolsa está esperando algo increíble.</p>';
}
document.addEventListener("click",e=>{
 const add=e.target.closest("[data-add]");
 if(add){const p=products.find(x=>x.id===add.dataset.add);if(!p)return;const found=cart.find(x=>x.id===p.id);const qty=found?.qty||0;if(qty>=p.stock){alert("No hay más unidades disponibles.");return;}found?found.qty++:cart.push({...p,qty:1});renderCart();add.textContent="Añadido ✓";setTimeout(()=>add.textContent="+ Agregar",900);}
 const remove=e.target.closest("[data-remove]");if(remove){cart=cart.filter(x=>x.id!==remove.dataset.remove);renderCart();}
 const category=e.target.closest("[data-category]");if(category){selectedCategory=category.dataset.category;document.querySelectorAll(".nav-category").forEach(b=>b.classList.toggle("active",b.dataset.category===selectedCategory));renderProducts();document.getElementById("catalog").scrollIntoView({behavior:"smooth"});}
});
search.addEventListener("input",renderProducts);
const open=()=>{document.body.classList.add("cart-open");document.getElementById("cartPanel").setAttribute("aria-hidden","false")};
const close=()=>{document.body.classList.remove("cart-open");document.getElementById("cartPanel").setAttribute("aria-hidden","true")};
document.getElementById("openCart").addEventListener("click",open);
document.getElementById("closeCart").addEventListener("click",close);
document.getElementById("cartBackdrop").addEventListener("click",close);
document.getElementById("checkoutButton").addEventListener("click",()=>alert("El checkout se habilitará cuando conectemos el catálogo, los pedidos y los métodos de pago reales de NEXOSS."));
renderProducts();renderCart();loadCatalog();