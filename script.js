    /* ----------------------
       Sample product data
       In a real app this comes from a server.
    ------------------------*/
    const PRODUCTS = [
      {id:1,title:"Red Satin Dress",price:2499,category:"Dresses",image:"img/shop-img.jpeg",desc:"Elegant red satin midi dress — perfect for parties."},
      {id:2,title:"Blue Denim Jacket",price:1999,category:"Jackets",image:"img/shop-img.jpeg",desc:"Classic denim jacket with a relaxed fit."},
      {id:3,title:"White Summer Top",price:799,category:"Tops",image:"img/shop-img.jpeg",desc:"Lightweight breathable top ideal for warm days."},
      {id:4,title:"Black Heels",price:1499,category:"Shoes",image:"img/shop-img.jpeg",desc:"Sleek black heels with comfortable sole."},
      {id:5,title:"Floral Maxi Dress",price:2999,category:"Dresses",image:"img/shop-img.jpeg",desc:"Flowy maxi dress with bold floral print."},
      {id:6,title:"Casual Sneakers",price:1299,category:"Shoes",image:"img/shop-img.jpeg",desc:"Everyday sneakers with cushioned insole."},
      {id:7,title:"Striped Shirt",price:699,category:"Tops",image:"img/shop-img.jpeg",desc:"Smart casual striped shirt for work or outings."},
      {id:8,title:"Leather Handbag",price:3499,category:"Bags",image:"img/shop-img.jpeg",desc:"Compact leather handbag with inner pockets."}
    ];

    // --- state ---
    let state = {
      products: [...PRODUCTS],
      query: '',
      category: 'all',
      sort: 'default',
      cart: loadCart(),
      favorites: new Set()
    };

    // ---------------- helpers ----------------
    function formatPrice(n){
      return '₹' + n.toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2});
    }

    function saveCart(){    
      localStorage.setItem('mini_shop_cart', JSON.stringify(state.cart));
    }
    function loadCart(){
      try{ return JSON.parse(localStorage.getItem('mini_shop_cart')) || {}; }catch(e){return {}}
    }

    // ---------------- rendering ----------------
    const productsEl = document.getElementById('products');
    const resultsCount = document.getElementById('resultsCount');
    const cartCount = document.getElementById('cartCount');
    const cartList = document.getElementById('cartList');
    const cartSubtotal = document.getElementById('cartSubtotal');

    function renderProducts(){
      const q = state.query.trim().toLowerCase();
      let list = state.products.filter(p => {
        if(state.category !== 'all' && p.category !== state.category) return false;
        if(!q) return true;
        return p.title.toLowerCase().includes(q) || (p.desc && p.desc.toLowerCase().includes(q));
      });

      if(state.sort === 'price-asc') list.sort((a,b)=>a.price-b.price);
      if(state.sort === 'price-desc') list.sort((a,b)=>b.price-a.price);
      if(state.sort === 'alpha') list.sort((a,b)=>a.title.localeCompare(b.title));

      productsEl.innerHTML = '';
      resultsCount.textContent = list.length;

      list.forEach(p => {
        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = `
          <img src="${p.image}" loading="lazy" alt="${p.title}" />
          <div>
            <h3>${p.title}</h3>
            <div class="meta">${p.category} • <span class="price">${formatPrice(p.price)}</span></div>
          </div>
          <div class="controls">
            <button class="outline" data-id="${p.id}" aria-label="View ${p.title}">View</button>
            <div style="display:flex;gap:8px;align-items:center">
              <button class="outline fav" data-id="${p.id}" aria-label="Favorite">♥</button>
              <button class="btn add" data-id="${p.id}">Add</button>
            </div>
          </div>
        `;
        productsEl.appendChild(card);
      });

      // attach events
      document.querySelectorAll('.card .add').forEach(btn=>btn.addEventListener('click',e=>{
        const id = Number(e.currentTarget.dataset.id); addToCart(id,1);
      }));
      document.querySelectorAll('.card .outline').forEach(btn=>btn.addEventListener('click',e=>{
        const id = Number(e.currentTarget.dataset.id); openModal(id);
      }));
      document.querySelectorAll('.card .fav').forEach(btn=>{
        const id = Number(btn.dataset.id);
        btn.addEventListener('click',()=>toggleFavorite(id, btn));
        if(state.favorites.has(id)) btn.style.opacity = 0.5;
      });
    }

    function renderCart(){
      const items = Object.keys(state.cart).map(id => {
        const prod = PRODUCTS.find(p=>p.id==id);
        return {id:prod.id, title:prod.title, price:prod.price, qty:state.cart[id], image:prod.image};
      });
      cartList.innerHTML = '';
      let subtotal=0;
      items.forEach(it=>{
        subtotal += it.price * it.qty;
        const el = document.createElement('div'); el.className='cart-item';
        el.innerHTML = `
          <img src="${it.image}" alt="${it.title}" />
          <div style="flex:1">
            <div style="font-weight:700">${it.title}</div>
            <div class="small">${formatPrice(it.price)} × ${it.qty} = ${formatPrice(it.price*it.qty)}</div>
          </div>
          <div class="qty">
            <button class="outline qty-minus" data-id="${it.id}">-</button>
            <div class="small">${it.qty}</div>
            <button class="outline qty-plus" data-id="${it.id}">+</button>
            <button class="outline" style="margin-left:8px" data-id="${it.id}" data-action="remove">Remove</button>
          </div>
        `;
        cartList.appendChild(el);
      });
      cartSubtotal.textContent = formatPrice(subtotal);
      cartCount.textContent = items.reduce((s,i)=>s+i.qty,0);

      // events
      document.querySelectorAll('.qty-plus').forEach(b=>b.addEventListener('click',e=>{
        const id = e.currentTarget.dataset.id; changeQty(id, 1);
      }));
      document.querySelectorAll('.qty-minus').forEach(b=>b.addEventListener('click',e=>{
        const id = e.currentTarget.dataset.id; changeQty(id, -1);
      }));
      document.querySelectorAll('[data-action="remove"]').forEach(b=>b.addEventListener('click',e=>{
        const id = e.currentTarget.dataset.id; removeFromCart(id);
      }));

    }

    // ---------------- cart actions ----------------
    function addToCart(id, qty){
      id = String(id);
      state.cart[id] = (state.cart[id] || 0) + qty;
      if(state.cart[id] <= 0) delete state.cart[id];
      saveCart(); renderCart();
      // small visual cue
      const btn = document.querySelector('.add[data-id="'+id+'"]');
      if(btn){ btn.textContent = 'Added'; setTimeout(()=>btn.textContent='Add',800); }
    }
    function changeQty(id, delta){
      id = String(id);
      if(!state.cart[id]) return;
      state.cart[id] += delta;
      if(state.cart[id] <= 0) delete state.cart[id];
      saveCart(); renderCart();
    }
    function removeFromCart(id){ id = String(id); delete state.cart[id]; saveCart(); renderCart(); }
    function clearCart(){ state.cart = {}; saveCart(); renderCart(); }

    // ---------------- favorites ----------------
    function toggleFavorite(id, node){
      if(state.favorites.has(id)){ state.favorites.delete(id); node.style.opacity = 1; }
      else { state.favorites.add(id); node.style.opacity = 0.5; }
    }

    // ---------------- modal ----------------
    const modal = document.getElementById('modal');
    const modalImg = document.getElementById('modalImg');
    const modalTitle = document.getElementById('modalTitle');
    const modalPrice = document.getElementById('modalPrice');
    const modalDesc = document.getElementById('modalDesc');
    const modalQty = document.getElementById('modalQty');
    const modalAdd = document.getElementById('modalAdd');

    let currentModalId = null;
    function openModal(id){
      const p = PRODUCTS.find(x=>x.id==id);
      if(!p) return;
      currentModalId = p.id;
      modalImg.src = p.image;
      modalTitle.textContent = p.title;
      modalPrice.textContent = formatPrice(p.price);
      modalDesc.textContent = p.desc || '';
      modalQty.value = 1;
      modal.classList.add('open');
    }
    document.getElementById('modalClose').addEventListener('click', ()=>modal.classList.remove('open'));
    modalAdd.addEventListener('click', ()=>{
      addToCart(currentModalId, Number(modalQty.value || 1));
      modal.classList.remove('open');
    });
    modal.addEventListener('click', (e)=>{ if(e.target===modal) modal.classList.remove('open'); });

    // ---------------- ui bindings ----------------
    document.getElementById('searchInput').addEventListener('input', (e)=>{
      state.query = e.target.value; renderProducts();
    });
    document.getElementById('categoryFilter').addEventListener('change',(e)=>{ state.category = e.target.value; renderProducts(); });
    document.getElementById('sort').addEventListener('change',(e)=>{ state.sort = e.target.value; renderProducts(); });
    document.getElementById('clearCart').addEventListener('click', ()=>{ if(confirm('Clear cart?')) clearCart(); });
    document.getElementById('cartOpen').addEventListener('click', ()=>{ window.scrollTo({top:document.body.scrollHeight,behavior:'smooth'}); });

    document.getElementById('checkout').addEventListener('click', ()=>{
      if(Object.keys(state.cart).length===0){ alert('Cart is empty'); return; }
      // simulate checkout
      const name = prompt('Enter your name for the order');
      if(!name) return alert('Checkout cancelled');
      alert(`Thanks ${name}! Your order has been placed. Total: ${cartSubtotal.textContent}`);
      clearCart();
    });

    // favorites / view
    document.getElementById('viewFavorites').addEventListener('click', ()=>{
      const favIds = [...state.favorites];
      if(favIds.length===0) return alert('No favorites yet');
      state.products = PRODUCTS.filter(p=>favIds.includes(p.id)); renderProducts();
    });

    // build category options
    function populateCategories(){
      const cats = Array.from(new Set(PRODUCTS.map(p=>p.category)));
      const sel = document.getElementById('categoryFilter');
      cats.forEach(c=>{ const opt = document.createElement('option'); opt.value=c; opt.textContent=c; sel.appendChild(opt); });
    }

    // init
    (function init(){
      populateCategories();
      renderProducts();
      renderCart();
      // restore original products in case user left favorites view
      state.products = [...PRODUCTS];
    })();

