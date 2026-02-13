const STORAGE_PRODUCTS_KEY = 'tienda_productos';
const STORAGE_CART_KEY = 'mi_carrito';

let products = [];
let cart = [];

const selectors = {};
const CURRENCY_FORMATTER = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

// guarda products en localstorage bajo la clave definida
function saveProductsToStorage() {
	localStorage.setItem(STORAGE_PRODUCTS_KEY, JSON.stringify(products));
}

// guarda estado actual del carrito en localstorage
function saveCartToStorage() {
	localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
}

// carga products y carrito desde localstorage si existen
function loadFromStorage() {
	const p = localStorage.getItem(STORAGE_PRODUCTS_KEY);
	const c = localStorage.getItem(STORAGE_CART_KEY);
	if (p) products = JSON.parse(p);
	if (c) cart = JSON.parse(c);
}

// formatea numero a cadena monetaria simple
function formatCurrency(v){
	const n = Number(v) || 0;
	return CURRENCY_FORMATTER.format(n);
}

// renderiza lista de productos en productsList
// mapea productos a bloques html con boton agregar
function renderProducts() {
	if (!selectors.productsList) return;
	selectors.productsList.innerHTML = products.map(p => {
		return `
			<article class="product" data-id="${p.id}">
				<h3>${p.name}</h3>
				<div class="meta">${p.category || 'Sin categoría'}</div>
				<div class="price">${formatCurrency(p.price)}</div>
				<div style="margin-top:.5rem"><button class="btn primary add-to-cart" data-id="${p.id}">Agregar</button></div>
			</article>`;
	}).join('');
}

// renderiza items del carrito en cartList y actualiza total
function renderCart() {
	if (!selectors.cartList || !selectors.cartTotal) return;
	if (cart.length === 0) selectors.cartList.innerHTML = '<p>Tu carrito está vacío.</p>';
	else selectors.cartList.innerHTML = cart.map(item => `
		<div class="cart-item" data-id="${item.id}">
			<div>${item.name} x ${item.quantity}</div>
			<div>
				<button class="btn secondary decrease" data-id="${item.id}">-</button>
				<button class="btn secondary increase" data-id="${item.id}">+</button>
				<button class="btn" style="background:#f4f4f4;margin-left:.5rem" data-id="${item.id}" data-action="remove">Quitar</button>
			</div>
		</div>
	`).join('');

	const total = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
	selectors.cartTotal.textContent = `Total: ${formatCurrency(total)}`;
}

// crea y agrega producto al catalogo, guarda y re-renderiza
function addProductToCatalog({name, price, category}){
	const id = Date.now();
	const p = { id, name, price: Number(price), category: category || '' };
	products.push(p);
	saveProductsToStorage();
	renderProducts();
	showMessage('Producto añadido correctamente al catálogo.');
}

// agrega unidad del producto al carrito o aumenta cantidad
function addToCart(productId){
	const p = products.find(x => x.id === Number(productId));
	if (!p) return showMessage('No encontramos el producto seleccionado.', true);
	const existing = cart.find(i => i.id === p.id);
	if (existing) {
		existing.quantity += 1;
	} else {
		cart.push({ id: p.id, name: p.name, price: p.price, quantity: 1 });
	}
	saveCartToStorage();
	renderCart();
}

// cambia cantidad de un item del carrito segun delta
function changeCartQuantity(productId, delta){
	const item = cart.find(i => i.id === Number(productId));
	if (!item) return;
	item.quantity += delta;
	if (item.quantity <= 0) cart = cart.filter(i => i.id !== item.id);
	saveCartToStorage();
	renderCart();
}

// elimina producto del carrito
function removeFromCart(productId){
	cart = cart.filter(i => i.id !== Number(productId));
	saveCartToStorage();
	renderCart();
}

// vacia carrito y actualiza storage y ui
function clearCart(){
	cart = [];
	saveCartToStorage();
	renderCart();
}

// procesa checkout: calcula total y muestra comprobante simple
function checkout(){
	if (cart.length === 0) return showMessage('Tu carrito está vacío. Agrega productos para continuar.', true);
	const total = cart.reduce((s,i)=>s+i.price*i.quantity,0);
	// Mostrar comprobante en DOM
	const receipt = document.createElement('div');
	receipt.className = 'panel';
	receipt.innerHTML = `
		<h3>Comprobante</h3>
		<div>${cart.map(i=>`<div>${i.name} x ${i.quantity} — ${formatCurrency(i.price*i.quantity)}</div>`).join('')}</div>
		<div style="margin-top:.5rem;font-weight:700">Total: ${formatCurrency(total)}</div>
	`;
	document.body.appendChild(receipt);
	// Simular procesamiento y limpiar carrito
	clearCart();
	showMessage('Gracias por tu compra — el comprobante aparece en la página.');
}

// muestra mensaje breve en area message; isError cambia color
function showMessage(text, isError=false){
	if (!selectors.message) return;
	selectors.message.textContent = text;
	selectors.message.style.color = isError ? 'var(--danger)' : '';
	setTimeout(()=>{ if (selectors.message) selectors.message.textContent = '' }, 4000);
}

// intenta cargar datos iniciales: primero localstorage, luego archivo, si no usar por defecto
async function tryLoadInitialData(){
	loadFromStorage();
	if (products.length > 0) return;
	// intentar cargar data/products.json
	try {
		const resp = await fetch('data/products.json');
		if (resp.ok){
			const data = await resp.json();
			products = data.map(p => ({ id: p.id, name: p.name, price: Number(p.price), category: p.category || '' }));
			saveProductsToStorage();
			return;
		}
	} catch (e) {
	}
	// datos por defecto
	products = [
		{ id: 1, name: 'Camiseta', price: 25, category: 'Ropa' },
		{ id: 2, name: 'Pantalón', price: 40, category: 'Ropa' },
		{ id: 3, name: 'Gorra', price: 15, category: 'Accesorios' },
		{ id: 4, name: 'Mochila', price: 60, category: 'Accesorios' }
	];
	saveProductsToStorage();
}

// vincula eventos de la interfaz (delegacion, formulario, botones)
function bindUI(){
	// delegación para botones "Agregar" en productos
	if (selectors.productsList) selectors.productsList.addEventListener('click', (e)=>{
		const btn = e.target.closest('.add-to-cart');
		if (!btn) return;
		const id = btn.dataset.id;
		addToCart(id);
	});

	if (selectors.cartList) selectors.cartList.addEventListener('click', (e)=>{
		const inc = e.target.closest('.increase');
		const dec = e.target.closest('.decrease');
		const rem = e.target.closest('[data-action="remove"]');
		if (inc) return changeCartQuantity(inc.dataset.id, +1);
		if (dec) return changeCartQuantity(dec.dataset.id, -1);
		if (rem) return removeFromCart(rem.dataset.id);
	});

	if (selectors.addProductForm) selectors.addProductForm.addEventListener('submit', (e)=>{
		e.preventDefault();
		const f = e.target;
		const name = f.name.value.trim();
		const price = f.price.value;
		const category = f.category.value.trim();
		if (!name || !price) return showMessage('Por favor completa el nombre y el precio del producto.', true);
		addProductToCatalog({name, price, category});
		f.reset();
	});

	if (selectors.clearCartBtn) selectors.clearCartBtn.addEventListener('click', ()=> clearCart());
	if (selectors.checkoutBtn) selectors.checkoutBtn.addEventListener('click', ()=> checkout());
	if (selectors.clearStorageBtn) selectors.clearStorageBtn.addEventListener('click', ()=>{
		localStorage.removeItem(STORAGE_PRODUCTS_KEY);
		localStorage.removeItem(STORAGE_CART_KEY);
		products = [];
		cart = [];
		tryLoadInitialData().then(()=>{ renderProducts(); renderCart(); showMessage('Datos locales eliminados. Lista reiniciada.'); });
	});
}

// inicialización al cargar DOM
document.addEventListener('DOMContentLoaded', async ()=>{
	// Inicializar selectores después que el DOM esté listo
	selectors.productsList = document.getElementById('productsList');
	selectors.cartList = document.getElementById('cartList');
	selectors.cartTotal = document.getElementById('cartTotal');
	selectors.addProductForm = document.getElementById('addProductForm');
	selectors.message = document.getElementById('message');
	selectors.clearCartBtn = document.getElementById('clearCartBtn');
	selectors.checkoutBtn = document.getElementById('checkoutBtn');
	selectors.clearStorageBtn = document.getElementById('clearStorageBtn');

	await tryLoadInitialData();
	loadFromStorage();
	renderProducts();
	renderCart();
	bindUI();
});

