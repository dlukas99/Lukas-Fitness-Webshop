function getCurrentUser() {
  try   { return JSON.parse(localStorage.getItem('user')) || {}; }
  catch { return {}; }
}
function isLogged()    { return !!getCurrentUser().id; }
function isAdmin()     { return getCurrentUser().role === 'admin'; }
function redirect(url) { window.location.href = url; }

function toast(msg) {
  alert(msg);
}

function updateSubcategories() {
  const cat = document.getElementById('category')?.value;
  const sub = document.getElementById('subcategory');
  if (!sub) return;

  const options = {
    "Proteini": ["Whey protein"],
    "Vitamini": ["Vitamin B"],
    "Fitness oprema": ["Vijače", "Bench klupe", "Utezi"]
  };

  sub.innerHTML = '<option value="">Odaberi podkategoriju</option>';
  (options[cat] || []).forEach(opt => {
    const el = document.createElement('option');
    el.value = opt;
    el.textContent = opt;
    sub.appendChild(el);
  });
}

function normalize(str) {
  return (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

async function injectNavbar() {
  const ph = document.getElementById('navbar-placeholder');
  if (!ph) return;

  ph.innerHTML = await fetch('/partials/navbar.html').then(r => r.text());

  const user   = getCurrentUser();
  const prof   = document.getElementById('profile-link');
  const cart   = document.getElementById('cart-link');
  const admin  = document.getElementById('admin-link');
  const logout = document.getElementById('logout-btn-right');


  if (admin)  admin.style.display = 'none';
  if (logout) logout.style.display = 'none';

  if (!user.id) {

    if (prof) prof.href  = '/index.html';
    if (cart) cart.href  = '/index.html';
  } else {

    if (prof)  prof.href  = '/pages/profile.html';
    if (cart)  cart.href  = '/pages/cart.html';
    if (logout) logout.style.display = 'inline-block';

    if (user.role === 'admin' && admin) {
      admin.style.display = 'inline-block';
      admin.href = '/pages/admin/admin-panel.html';
    }
  }
}

function registerUser(e) {
  e?.preventDefault();
  const data = {
    username: document.getElementById('regUsername').value,
    password: document.getElementById('regPassword').value,
    role: 'user'
  };

  fetch('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
    .then(async (res) => {
      const d = await res.json();

      if (res.status === 409) {
        toast(d.error || "Korisničko ime već postoji.");
      } else if (!res.ok) {
        toast(d.error || "Greška pri registraciji.");
      } else {
        toast(d.message || "Registracija uspješna!");
      }
    })
    .catch(() => toast('Greška pri registraciji'));
}

function loginUser(e) {
  e?.preventDefault();
  const data = {
    username: document.getElementById('loginUsername').value,
    password: document.getElementById('loginPassword').value
  };

  fetch('/api/users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
    .then(r => r.json())
    .then(d => {
      if (d.success) {
        localStorage.setItem('user', JSON.stringify(d.user));
        toast('Prijava uspješna!');
        redirect('/pages/start.html');
      } else {
        toast(d.message || 'Neispravno korisničko ime ili lozinka.');
      }
    })
    .catch(() => toast('Greška pri prijavi'));
}

function logout() {
  localStorage.removeItem('user');
  toast('Odjavljen!');
  redirect('/index.html');
}

function filterProducts(list, keyword) {
  if (!keyword) return list;

  const kw = normalize(keyword);

  return list.filter(p => {
    const cat = normalize(p.category);
    const sub = normalize(p.subcategory);

    if (kw === 'proteini' || kw === 'vitamini') {
      return cat.includes(kw); 
    }
    return sub.includes(kw);   
  });
}

async function fetchProducts(keyword = '') {
  const all = await fetch('/api/products').then(r => r.json());
  const products = filterProducts(all, keyword);

  const wrap = document.getElementById('products-container');
  if (!wrap) return;

  wrap.innerHTML = products.length ? '' : '<p>Nema proizvoda za prikaz.</p>';

  const adminPage = window.location.pathname.endsWith('/admin.html');

  let wishlistProductIds = [];
  if (isLogged()) {
    try {
      const uid = getCurrentUser().id;
      const wl = await fetch(`/api/wishlist/${uid}`).then(r => r.json());
      wishlistProductIds = wl.map(i => i.product_id);
    } catch (e) {
      console.error('Greška pri dohvaćanju wishliste:', e);
    }
  }

  products.forEach(p => {
    const inWishlist = wishlistProductIds.includes(p.id);

    const card = document.createElement('div');
    card.className = 'product-card';
    card.dataset.productId = p.id;

    if (adminPage && isAdmin()) {
      card.innerHTML = `
        <h3>${p.name}</h3>
        <img src="${p.image_url || 'https://via.placeholder.com/150'}" alt="">
        <p>${p.description}</p>
        <strong>${p.price} €</strong><br>
        <button class="admin-delete-btn" data-id="${p.id}">Obriši proizvod</button>
      `;
    } else {
      card.innerHTML = `
        <h3>${p.name}</h3>
        <img src="${p.image_url || 'https://via.placeholder.com/150'}" alt="">
        <p>${p.description}</p>
        <strong>${p.price} €</strong>

        <div class="product-actions">
          <div class="quantity-picker">
            <button class="qty-btn minus" data-id="${p.id}">−</button>
            <input type="number" class="qty-input" value="1" min="1" data-id="${p.id}" />
            <button class="qty-btn plus" data-id="${p.id}">+</button>
          </div>

          <button class="add-to-cart-btn" data-id="${p.id}">U KOŠARICU</button>

          <button class="wishlist-btn ${inWishlist ? 'active' : ''}" data-id="${p.id}" aria-label="Wishlist">
            <span class="heart ${inWishlist ? 'filled' : ''}">❤</span>
          </button>
        </div>
      `;
    }

    wrap.appendChild(card);
  });
}

function addProduct(e) {
  e.preventDefault();
  const data = {
    name:        document.getElementById('name').value,
    description: document.getElementById('description').value,
    price:       document.getElementById('price').value,
    image_url:   document.getElementById('image_url').value,
    category:    document.getElementById('category').value,
    subcategory: document.getElementById('subcategory').value
  };

  fetch('/api/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
    .then(r => r.json())
    .then(d => {
      toast(d.message);
      e.target.reset();
      fetchProducts();
    })
    .catch(() => toast('Greška pri dodavanju proizvoda.'));
}


function deleteProduct(id) {
  if (!confirm('Sigurno obrisati proizvod?')) return;
  fetch(`/api/products/${id}`, { method: 'DELETE' })
    .then(r => {
      if (!r.ok) throw new Error('Greška prilikom brisanja.');
      toast('Proizvod obrisan.');
      fetchProducts();
    })
    .catch(err => toast(err.message));
}


function addToCart(productId, quantity = 1) {
  if (!isLogged()) {
    toast('Morate biti prijavljeni da biste dodali u košaricu.');
    return;
  }

  fetch('/api/cart', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_id: getCurrentUser().id,
      product_id: productId,
      quantity
    })
  })
    .then(r => r.json())
    .then(d => toast(d.message))
    .catch(() => toast('Greška pri dodavanju u košaricu.'));
}

function loadCart() {
  if (!isLogged()) return redirect('/index.html');

  const uid = getCurrentUser().id;
  fetch(`/api/cart/${uid}`)
    .then(r => r.json())
    .then(items => {
      const wrap = document.getElementById('cart-items');
      if (!wrap) return;

      wrap.innerHTML = '';
      let total = 0;

      items.forEach(it => {
        total += it.price * it.quantity;
        const div = document.createElement('div');
        div.className = 'cart-card';
        div.innerHTML = `
          <h3>${it.product_name}</h3>
          <p>${it.description}</p>
          <p>Cijena: ${it.price} €</p>
          <div class="quantity-picker">
            <button class="cart-qty-btn minus" data-id="${it.cart_item_id}">−</button>
            <input type="number" class="cart-qty-input" 
                   data-id="${it.cart_item_id}" 
                   value="${it.quantity}" min="1">
            <button class="cart-qty-btn plus" data-id="${it.cart_item_id}">+</button>
          </div>
          <p>Ukupno: ${(it.price * it.quantity).toFixed(2)} €</p>
          <div class="cart-actions">
            <button class="remove-from-cart" data-id="${it.cart_item_id}">Ukloni</button>
          </div>
          <hr>
        `;
        wrap.appendChild(div);
      });

      const totalEl = document.getElementById('total-price');
      if (totalEl) totalEl.textContent = `Ukupno: ${total.toFixed(2)} €`;
    })
    .catch(err => console.error('Greška u dohvaćanju košarice:', err));
}


function removeFromCart(itemId) {
  fetch(`/api/cart/${itemId}`, { method: 'DELETE' })
    .then(r => r.json())
    .then(d => {
      toast(d.message);
      loadCart();
    });
}

function checkout() {
  const uid = getCurrentUser().id;
  fetch(`/api/cart/${uid}/checkout`, { method: 'POST' })
    .then(r => r.json())
    .then(d => {
      toast(d.message);
      loadCart();
    });
}


function loadOrders() {
  if (!isLogged()) return redirect('/index.html');

  const uid = getCurrentUser().id;
  fetch(`/api/cart/${uid}/orders`)
    .then(r => r.json())
    .then(orders => {
      const wrap = document.getElementById('orders-container');
      if (!wrap) return;

      wrap.innerHTML = '';
      if (!orders.length) {
        wrap.innerHTML = '<p>Nemate narudžbi.</p>';
        return;
      }

      let current = null, box = null;
      orders.forEach(it => {
        if (it.order_id !== current) {
          current = it.order_id;

          box = document.createElement('div');
          box.className = 'order-card';

          box.innerHTML = `
            <h3>Narudžba #${it.order_id}</h3>
            <p>Datum: ${new Date(it.created_at).toLocaleString()}</p>
            <p>Ukupno: ${it.total_price} €</p><hr>
          `;
          wrap.appendChild(box);
        }

        const line = document.createElement('div');
        line.innerHTML = `
          <p><strong>${it.name}</strong> (${it.quantity} kom) – ${it.price} €/kom</p>
        `;
        box.appendChild(line);
      });
    })
    .catch(err => console.error('Greška pri dohvaćanju narudžbi:', err));
}

function loadWishlist() {
  if (!isLogged()) return;

  const userId = getCurrentUser().id;
  fetch(`/api/wishlist/${userId}`)
    .then(r => r.json())
    .then(rows => {
      const wrap = document.getElementById('wishlist-container');
      if (!wrap) return;

      wrap.innerHTML = '';
      if (!rows.length) {
        wrap.innerHTML = '<p>Wishlist je prazan.</p>';
        return;
      }

      rows.forEach(it => {
        const div = document.createElement('div');
        div.className = 'product-card';
        div.dataset.productId = it.product_id;
        div.innerHTML = `
          <h3>${it.name}</h3>
          <img src="${it.image_url || 'https://via.placeholder.com/150'}" alt="">
          <p>${it.description || ''}</p>
          <p>Cijena: ${it.price} €</p>
          <p>Količina: ${it.quantity}</p>

          <div class="wishlist-actions">
            <button class="move-wl-to-cart" data-id="${it.product_id}">U košaricu</button>
            <button class="remove-from-wl" data-id="${it.product_id}">Ukloni</button>
          </div>
        `;
        wrap.appendChild(div);
      });
    })
    .catch(err => console.error('Greška pri dohvaćanju wishliste:', err));
}

function addToWishlist(productId, quantity = 1) {
  if (!isLogged()) {
    toast('Morate biti prijavljeni da biste koristili wishlist.');
    return Promise.resolve(false); 
  }

  return fetch('/api/wishlist/add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_id: getCurrentUser().id,
      product_id: productId,
      quantity
    })
  })
    .then(r => r.json())
    .then(d => {
      toast(d.message);
      return true; 
    })
    .catch(() => {
      toast('Greška pri dodavanju u wishlist.');
      return false;
    });
}

function removeFromWishlist(productId) {
  const uid = getCurrentUser().id;
  return fetch(`/api/wishlist/${uid}/${productId}`, { method: 'DELETE' })
    .then(r => r.json())
    .then(d => {
      toast(d.message);
      if (window.location.pathname.endsWith('/profile.html')) {
        loadWishlist();
      } else {
        const kw = document.body.dataset.keyword || '';
        fetchProducts(kw);
      }
      return true;
    })
    .catch(() => {
      toast('Greška pri uklanjanju iz wishliste.');
      return false;
    });
}

function moveWishlistItemToCart(productId) {
  const uid = getCurrentUser().id;
  fetch(`/api/wishlist/${uid}/move-to-cart/${productId}`, { method: 'POST' })
    .then(r => r.json())
    .then(d => {
      toast(d.message);
      loadWishlist();
    });
}

document.addEventListener('click', async (e) => {
  const t = e.target;

  if (t.classList.contains('admin-delete-btn')) {
    const id = t.dataset.id;
    return deleteProduct(id);
  }

  if (t.classList.contains('qty-btn')) {
    const pid = t.dataset.id;
    const input = document.querySelector(`.qty-input[data-id="${pid}"]`);
    if (!input) return;

    let val = parseInt(input.value, 10) || 1;
    if (t.classList.contains('plus')) {
      val += 1;
    } else if (t.classList.contains('minus')) {
      val = Math.max(1, val - 1);
    }
    input.value = val;
    return;
  }

  if (t.classList.contains('add-to-cart-btn')) {
    const pid = parseInt(t.dataset.id, 10);
    const input = document.querySelector(`.qty-input[data-id="${pid}"]`);
    const qty = input ? parseInt(input.value, 10) || 1 : 1;
    return addToCart(pid, qty);
  }

  if (t.classList.contains('wishlist-btn') || t.classList.contains('heart')) {
    const btn = t.classList.contains('wishlist-btn') ? t : t.closest('.wishlist-btn');
    const pid = parseInt(btn.dataset.id, 10);
    const input = document.querySelector(`.qty-input[data-id="${pid}"]`);
    const qty = input ? parseInt(input.value, 10) || 1 : 1;

    if (!isLogged()) {
      toast('Morate biti prijavljeni da biste koristili wishlist.');
      return;
    }

    if (btn.classList.contains('active')) {
      const success = await removeFromWishlist(pid);
      if (success) {
        btn.classList.remove('active');
        btn.querySelector('.heart')?.classList.remove('filled');
      }
    } else {
      const success = await addToWishlist(pid, qty);
      if (success) {
        btn.classList.add('active');
        btn.querySelector('.heart')?.classList.add('filled');
      }
    }
    return;
  }

  if (t.classList.contains('cart-qty-btn')) {
    const id = t.dataset.id;
    const input = document.querySelector(`.cart-qty-input[data-id="${id}"]`);
    if (!input) return;

    let val = parseInt(input.value, 10) || 1;
    if (t.classList.contains('plus')) {
      val += 1;
    } else if (t.classList.contains('minus')) {
      val = Math.max(1, val - 1);
    }
    input.value = val;

    fetch(`/api/cart/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: val })
    })
    .then(r => r.json())
    .then(() => {
      loadCart(); 
    })
    .catch(err => console.error('Greška kod promjene količine:', err));
    return;
  }

  if (t.classList.contains('remove-from-cart')) {
    const id = t.dataset.id;
    return removeFromCart(id);
  }

  if (t.classList.contains('remove-from-wl')) {
    const id = t.dataset.id;
    return removeFromWishlist(id);
  }

  if (t.classList.contains('move-wl-to-cart')) {
    const id = t.dataset.id;
    return moveWishlistItemToCart(id);
  }
});



document.addEventListener('DOMContentLoaded', () => {
  const footerPlaceholder = document.createElement('div');
  footerPlaceholder.id = 'footer-placeholder';
  document.body.appendChild(footerPlaceholder);

  fetch('/partials/footer.html')

    .then(res => res.text())
    .then(html => {
      document.getElementById('footer-placeholder').innerHTML = html;
    });
});
document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;

  if (path.endsWith('/pages/profile.html')) {
    const user = getCurrentUser();
    const usernameSpan = document.getElementById('profile-username');
    if (user.username && usernameSpan) {
      usernameSpan.textContent = user.username;
    }
  }
});



document.addEventListener('DOMContentLoaded', async () => {
  await injectNavbar();

  const searchForm = document.getElementById('search-form');
  if (searchForm) {
    searchForm.addEventListener('submit', e => {
      e.preventDefault();
      const query = document.getElementById('search-input').value.trim();
      if (query) {
        window.location.href = `/pages/search.html?q=${encodeURIComponent(query)}`;
      }
    });
  }

  const kw = document.body.dataset.keyword || '';
  const path = window.location.pathname;

    if (path.endsWith('/pages/search.html')) {
    loadSearchResults();
    return;
  }

  if (path.endsWith('/pages/cart.html')) {
    loadCart();
    return;
  }

  if (path.endsWith('/pages/profile.html')) {
    loadOrders();
    loadWishlist();
    return;
  }

if (path.includes('/admin-orders.html')) {
  loadAllOrders();
  return;
}

if (path.includes('/admin.html')) {
  fetchProducts();
  return;
}



  if (
    path.endsWith('/pages/products/proteini.html') ||
    path.endsWith('/pages/products/vitamini.html') ||
    path.endsWith('/pages/products/fitness-oprema/oprema-utezi.html') ||
    path.endsWith('/pages/products/fitness-oprema/oprema-bench.html') ||
    path.endsWith('/pages/products/fitness-oprema/oprema-vijace.html')
  ) {
    fetchProducts(kw); 
    return;
  }

});


function loadSearchResults() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q');
  if (!q) return;
fetch(`/api/products/search?q=${encodeURIComponent(q)}`)
    .then(res => res.json()) 
    .then(products => {
      const wrap = document.getElementById('search-results');
      if (!wrap) return;

      if (!products.length) {
        wrap.innerHTML = `<p>Nema rezultata za "<strong>${q}</strong>".</p>`;
        return;
      }

      wrap.innerHTML = '';
      products.forEach(p => {
        const div = document.createElement('div');
        div.className = 'product-card';
        div.innerHTML = `
          <h3>${p.name}</h3>
          <img src="${p.image_url || 'https://via.placeholder.com/150'}" alt="">
          <p>${p.description}</p>
          <strong>${p.price} €</strong>
        `;
        wrap.appendChild(div);
      });
    })
    .catch(err => {
      console.error('Greška prilikom dohvaćanja rezultata pretrage:', err);
    });
}

function loadAllOrders() {
  if (!isAdmin()) return redirect('/pages/start.html');

  fetch('/api/orders/all', {
    headers: { 'x-user-role': 'admin' }
  })
    .then(r => r.json())
    .then(data => {
      const wrap = document.getElementById('orders-container');
      if (!wrap) return;

      wrap.innerHTML = '';
      if (!data.length) {
        wrap.innerHTML = '<p>Nema narudžbi za prikaz.</p>';
        return;
      }

      const grouped = {};
      data.forEach(it => {
        if (!grouped[it.order_id]) {
          grouped[it.order_id] = {
            username: it.username,
            total_price: it.total_price,
            created_at: it.created_at,
            items: []
          };
        }
        grouped[it.order_id].items.push({
          name: it.name,
          quantity: it.quantity,
          price: it.price
        });
      });

      Object.entries(grouped).forEach(([oid, o]) => {
        const div = document.createElement('div');
        div.className = 'order-card';

        div.innerHTML = `
          <h3>Narudžba #${oid} (korisnik: ${o.username})</h3>
          <p>Vrijeme: ${new Date(o.created_at).toLocaleString()}</p>
          <hr>
        `;

        const itemsList = document.createElement('div');
        itemsList.className = 'order-items-list';
        o.items.forEach(item => {
          const p = document.createElement('p');
          p.textContent = `${item.name} – ${item.quantity} kom x ${item.price} €`;
          itemsList.appendChild(p);
        });

        div.appendChild(itemsList);

        const total = document.createElement('p');
        total.innerHTML = `<strong>Ukupno: ${o.total_price} €</strong>`;
        div.appendChild(total);

        wrap.appendChild(div);
      });
    })
    .catch(err => console.error('Greška u dohvaćanju svih narudžbi:', err));
}

function loadAllUsers() {
  if (!isAdmin()) return redirect('/pages/start.html');

  fetch('/api/users', {
    headers: { 'x-user-role': 'admin' }
  })
    .then(r => r.json())
    .then(users => {
      const wrap = document.getElementById('users-container');
      if (!wrap) return;

      wrap.innerHTML = '';
      if (!users.length) {
        wrap.innerHTML = '<p>Nema korisnika za prikaz.</p>';
        return;
      }

      users.forEach(u => {
        const div = document.createElement('div');
        div.className = 'order-card';
        div.innerHTML = `
          <h3>${u.name} (${u.email})</h3>
          <p>ID: ${u.id}</p>
          <p>Uloga: ${u.role}</p>
          <button class="delete-user-btn" data-id="${u.id}">Obriši korisnika</button>
        `;
        wrap.appendChild(div);
      });

      document.querySelectorAll('.delete-user-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.id;
          if (confirm('Jeste li sigurni da želite obrisati korisnika?')) {
            fetch(`/api/users/${id}`, {
              method: 'DELETE',
              headers: { 'x-user-role': 'admin' }
            })
              .then(r => {
                if (r.ok) {
                  alert('Korisnik obrisan.');
                  loadAllUsers(); 
                } else {
                  alert('Greška pri brisanju korisnika.');
                }
              });
          }
        });
      });
    })
    .catch(err => console.error('Greška pri dohvaćanju korisnika:', err));
}

function loadUsers() {
  const role = getCurrentUser()?.role;
  if (role !== 'admin') return;

  fetch('/api/users', {
    headers: { 'x-user-role': 'admin' }
  })
    .then(res => res.json())
    .then(users => {
      const container = document.getElementById('users-container');
      if (!container) return;

      container.innerHTML = ''; 
      if (!users.length) {
        container.innerHTML = '<p>Nema korisnika za prikaz.</p>';
        return;
      }

      users.forEach(user => {
        const div = document.createElement('div');
        div.className = 'order-card';
        div.innerHTML = `
          <p><strong>ID:</strong> ${user.id}</p>
          <p><strong>Korisničko ime:</strong> ${user.name || user.username}</p>
          <p><strong>Uloga:</strong> ${user.role}</p>
          <button onclick="deleteUser(${user.id})">Obriši</button>
        `;
        container.appendChild(div);
      });
    });
}

function deleteUser(id) {
  if (!confirm('Jeste li sigurni da želite obrisati ovog korisnika?')) return;

  fetch(`/api/users/${id}`, {
    method: 'DELETE',
    headers: { 'x-user-role': 'admin' }
  })
    .then(res => res.json())
    .then(data => {
      alert(data.message || 'Korisnik obrisan');
      loadUsers(); 
    });
}


