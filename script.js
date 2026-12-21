// ==========================================
// SWEET CRUMBS - FRONTEND JAVASCRIPT
// Flask Backend + MongoDB
// ==========================================


// CART FUNCTIONS
function getCart() {
    return JSON.parse(localStorage.getItem('sweetCrumbsCart') || '[]');
}

function saveCart(cart) {
    localStorage.setItem('sweetCrumbsCart', JSON.stringify(cart));
    updateCartCount();
    renderCart();
}

function updateCartCount() {
    const el = document.getElementById('cart-count');

    if (el) {
        el.textContent = getCart().reduce((sum, item) => sum + item.qty, 0);
    }
}

function addToCart(name, price, id = null) {
    const cart = getCart();
    const existing = cart.find(item => item.name === name);

    if (existing) {
        existing.qty++;
    } else {
        cart.push({
            id: id,
            name: name,
            price: Number(price),
            qty: 1
        });
    }

    saveCart(cart);
    alert(name + ' added to your cart!');
}

function removeFromCart(name) {
    saveCart(getCart().filter(item => item.name !== name));
}

function renderCart() {
    const box = document.getElementById('cart-items');
    if (!box) return;

    const cart = getCart();
    const totalElement = document.getElementById('cart-total');

    if (!cart.length) {
        box.innerHTML = `
            <h2>Your cart is empty</h2>
            <p>Visit our menu to choose a treat.</p>
            <p><a class="btn primary" href="menu.html">Browse Menu</a></p>
        `;

        if (totalElement) totalElement.textContent = '₹0';
        return;
    }

    box.innerHTML = cart.map(item => `
        <div class="cart-row">
            <span>
                <strong>${item.name}</strong><br>
                ₹${item.price} × ${item.qty}
            </span>

            <span>
                ₹${item.price * item.qty}
                <button onclick="removeFromCart(${JSON.stringify(item.name)})">
                    Remove
                </button>
            </span>
        </div>
    `).join('');

    if (totalElement) {
        totalElement.textContent = '₹' +
            cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    }
}


// MOBILE MENU
function toggleMenu() {
    const nav = document.getElementById('navLinks');

    if (nav) {
        nav.classList.toggle('active');
    }
}


// API CONNECTION
async function api(url, options = {}) {
    const response = await fetch(url, {
        credentials: 'same-origin',
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        },
        ...options
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || 'Something went wrong.');
    }

    return data;
}


// LOGIN / USERNAME NAVIGATION


async function updateAuthNav() {
    const nav = document.querySelector('.nav-actions');
    if (!nav) return;

    // Remove the original static Login link
    nav.querySelectorAll('a[href="login.html"]').forEach(link => {
        link.remove();
    });

    // Remove previously generated authentication links
    nav.querySelectorAll('.auth-link, .logout-link').forEach(link => {
        link.remove();
    });

    const cartLink = nav.querySelector('.cart-link');

    try {
        const response = await fetch('/api/me', {
            method: 'GET',
            credentials: 'same-origin',
            cache: 'no-store'
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error('Unable to check login status');
        }

        if (data.logged_in && data.user) {

            // Show username
            const username = document.createElement('a');
            username.className = 'auth-link';
            username.href = data.user.role === 'admin'
                ? 'admin.html'
                : 'orders.html';
            username.textContent = data.user.name;

            // Show logout
            const logout = document.createElement('a');
            logout.className = 'logout-link';
            logout.href = '#';
            logout.textContent = 'Logout';

            logout.onclick = async function (event) {
                event.preventDefault();

                try {
                    await fetch('/api/logout', {
                        method: 'POST',
                        credentials: 'same-origin'
                    });

                    window.location.href = 'index.html';
                } catch (error) {
                    alert('Logout failed. Please try again.');
                }
            };

            nav.insertBefore(username, cartLink);
            nav.insertBefore(logout, cartLink);

        } else {

            // Show Login only when logged out
            const login = document.createElement('a');
            login.href = 'login.html';
            login.className = 'auth-link';
            login.textContent = 'Login';

            nav.insertBefore(login, cartLink);
        }

    } catch (error) {
        console.error('Authentication error:', error);
    }
}


// FORM MESSAGE
function showMessage(message, isError = false) {
    const el = document.getElementById('form-message');

    if (el) {
        el.textContent = message;
        el.style.color = isError ? '#a12b20' : '#386b43';
    }
}


// LOAD PRODUCTS FROM MONGODB
async function loadProducts() {
    const box = document.getElementById('products-list');

    if (!box) return;

    try {
        const products = await api('/api/products');

        box.innerHTML = products.map(product => `
            <article class="product-card">
                <img src="${product.image_url}" alt="${product.name}">

                <div class="card-body">
                    <h3>${product.name}</h3>
                    <p>${product.description}</p>
                    <strong>₹${product.price}</strong>

                    <button onclick="addToCart(
                        ${JSON.stringify(product.name)},
                        ${Number(product.price)},
                        ${JSON.stringify(product.id)}
                    )">
                        Add to Cart
                    </button>
                </div>
            </article>
        `).join('');

    } catch (error) {
        box.textContent = error.message;
    }
}


// LOAD CUSTOMER ORDERS
async function loadOrders() {
    const box = document.getElementById('orders-list');

    if (!box) return;

    try {
        const orders = await api('/api/orders');

        box.innerHTML = orders.length
            ? orders.map(order => `
                <div class="cart-row">
                    <div>
                        <strong>Order #${order.id}</strong>
                        · ${order.created_at}<br>

                        ${order.items.map(item =>
                            item.name + ' × ' + item.quantity
                        ).join(', ')}<br>

                        Status: <b>${order.status}</b>
                    </div>

                    <strong>₹${order.total}</strong>
                </div>
            `).join('')
            : '<p>No orders yet. <a href="menu.html">Browse our menu</a>.</p>';

    } catch (error) {
        box.innerHTML = `
            <p>${error.message}
            <a href="login.html">Login</a></p>
        `;
    }
}


// LOAD ADMIN ORDERS
async function loadAdminOrders() {
    const box = document.getElementById('admin-orders');

    if (!box) return;

    try {
        const orders = await api('/api/admin/orders');

        box.innerHTML = orders.length
            ? orders.map(order => `
                <div class="cart-row">
                    <div>
                        <b>#${order.id} - ${order.customer}</b><br>
                        ${order.phone} · ${order.address}<br>

                        ${order.items.map(item =>
                            item.name + ' × ' + item.quantity
                        ).join(', ')}<br>

                        Total ₹${order.total}
                    </div>

                    <div>
                        <select onchange="changeOrderStatus('${order.id}', this.value)">
                            ${[
                                'Pending',
                                'Confirmed',
                                'Preparing',
                                'Out for delivery',
                                'Delivered',
                                'Cancelled'
                            ].map(status => `
                                <option ${status === order.status ? 'selected' : ''}>
                                    ${status}
                                </option>
                            `).join('')}
                        </select>
                    </div>
                </div>
            `).join('')
            : '<p>No orders received yet.</p>';

    } catch (error) {
        box.textContent =
            error.message + ' Please login with the admin account.';
    }
}


// UPDATE ORDER STATUS
async function changeOrderStatus(id, status) {
    try {
        await api('/api/admin/orders/' + id, {
            method: 'PATCH',
            body: JSON.stringify({ status: status })
        });

        alert('Order status updated.');
        loadAdminOrders();

    } catch (error) {
        alert(error.message);
    }
}


// PAGE LOAD AND FORM EVENTS
document.addEventListener('DOMContentLoaded', function () {

    updateCartCount();
    renderCart();

    // Load page information
    loadProducts();
    loadOrders();
    loadAdminOrders();

    // Update login navigation
    updateAuthNav();


    // LOGIN FORM
    const login = document.getElementById('login-form');

    if (login) {
        login.addEventListener('submit', async function (event) {
            event.preventDefault();

            const form = new FormData(login);

            try {
                await api('/api/login', {
                    method: 'POST',
                    body: JSON.stringify({
                        email: form.get('email'),
                        password: form.get('password')
                    })
                });

                window.location.href = 'index.html';

            } catch (error) {
                showMessage(error.message, true);
            }
        });
    }


    // REGISTRATION FORM
    const register = document.getElementById('register-form');

    if (register) {
        register.addEventListener('submit', async function (event) {
            event.preventDefault();

            const form = new FormData(register);

            try {
                await api('/api/register', {
                    method: 'POST',
                    body: JSON.stringify({
                        name: form.get('name'),
                        email: form.get('email'),
                        password: form.get('password')
                    })
                });

                window.location.href = 'index.html';

            } catch (error) {
                showMessage(error.message, true);
            }
        });
    }


    // CONTACT FORM
    const contact = document.getElementById('contact-form');

    if (contact) {
        contact.addEventListener('submit', async function (event) {
            event.preventDefault();

            const form = new FormData(contact);

            try {
                const result = await api('/api/contact', {
                    method: 'POST',
                    body: JSON.stringify({
                        name: form.get('name'),
                        email: form.get('email'),
                        message: form.get('message')
                    })
                });

                showMessage(result.message);
                contact.reset();

            } catch (error) {
                showMessage(error.message, true);
            }
        });
    }


    // CHECKOUT FORM
    const checkout = document.getElementById('checkout-form');

    if (checkout) {
        checkout.addEventListener('submit', async function (event) {
            event.preventDefault();

            const cart = getCart();

            if (!cart.length) {
                showMessage('Your cart is empty.', true);
                return;
            }

            const form = new FormData(checkout);

            try {
                const result = await api('/api/orders', {
                    method: 'POST',
                    body: JSON.stringify({
                        phone: form.get('phone'),
                        address: form.get('address'),
                        items: cart.map(item => ({
                            id: item.id,
                            qty: item.qty
                        }))
                    })
                });

                localStorage.removeItem('sweetCrumbsCart');

                alert(result.message + ' Order #' + result.order_id);

                window.location.href = 'orders.html';

            } catch (error) {
                showMessage(error.message, true);
            }
        });
    }


    // ADMIN PRODUCT FORM
    const productForm = document.getElementById('product-form');

    if (productForm) {
        productForm.addEventListener('submit', async function (event) {
            event.preventDefault();

            const form = new FormData(productForm);

            try {
                const result = await api('/api/admin/products', {
                    method: 'POST',
                    body: JSON.stringify({
                        name: form.get('name'),
                        description: form.get('description'),
                        price: form.get('price'),
                        image_url: form.get('image_url')
                    })
                });

                showMessage(result.message);
                productForm.reset();

            } catch (error) {
                showMessage(error.message, true);
            }
        });
    }

});
