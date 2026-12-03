
/* =================================
   XDSTORE SUPABASE CONNECTION
================================= */

(function () {

    const supabaseUrl =
        "https://jmospjadmncbvmyljolx.supabase.co";

    const supabasePublishableKey =
        "sb_publishable_5bNdfGKda-_TEHISGyRSSw_l6rt3acI";

    if (
        !window.supabase ||
        typeof window.supabase.createClient !== "function"
    ) {
        console.error("Supabase library belum berhasil dimuat.");
        return;
    }

    window.xdSupabase = window.supabase.createClient(
        supabaseUrl,
        supabasePublishableKey,
        {
            auth: {
                autoRefreshToken: true,
                persistSession: true,
                detectSessionInUrl: true
            }
        }
    );

    console.log("XDstore: Supabase berhasil diinisialisasi!");

})();



const defaultProducts = [
    {
        id: 1796221765515,
        name: "Zsoundify",
        price: 30000,
        image: "https://gduck.site/assets/img/products/soundify-bedrock-v2.webp",
        description: "Soundify Mod menghadirkan semua suara yang sedang karakter kita lakukan seperti tools, eat dan lainnya"
    },
    {
        id: 1796221857723,
        name: "Zcraft",
        price: 30000,
        image: "https://gduck.site/assets/img/products/vcraftReborn.webp",
        description: "Zcraft menghadirkan efek visual yang lebih nyata atau lebih memukau mata, termasuk efek ledakan dan lainnya"
    },
    {
        id: 1796221933805,
        name: "Combo Zsound + Zcraft",
        price: 70000,
        image: "https://gduck.site/assets/img/products/bundle-duo.webp",
        description: "Combo mod ini mendapatkan semua bagian dari Soundify hingga Zcraft dengan harga terjangkau"
    }
];

let products = loadJSON("xd_products", defaultProducts);
let cart = loadJSON("xd_cart", []);
let currentUser = null;

// KONEKSI DATABASE SUPABASE XDSTORE
const supabaseClient = window.supabase.createClient(
    "https://jmospjadmncbvmyljolx.supabase.co",
    "sb_publishable_5bNdfGKda-_TEHISGyRSSw_l6rt3acI"
);

function loadJSON(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value ?? fallback;
    } catch {
        return fallback;
    }
}

function saveData() {
    localStorage.setItem("xd_products", JSON.stringify(products));
    localStorage.setItem("xd_cart", JSON.stringify(cart));
}

function rupiah(number) {
    return "Rp" + Number(number).toLocaleString("id-ID");
}

function escapeText(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function safeImage(url) {
    try {
        const parsed = new URL(url);
        return ["http:", "https:"].includes(parsed.protocol)
            ? escapeText(parsed.href)
            : "";
    } catch {
        return "";
    }
}


function renderProducts() {
    const list = document.getElementById("productList");
    const search = document.getElementById("search").value.toLowerCase();

    const filtered = products.filter(product =>
        product.name.toLowerCase().includes(search) ||
        product.description.toLowerCase().includes(search)
    );

    if (!filtered.length) {
        list.innerHTML = '<p class="empty-cart">Produk tidak ditemukan.</p>';
        return;
    }

    list.innerHTML = filtered.map(product => `
        <article class="product-card">
            <img
                class="clickable-product"
                onclick="openProductDetail(${Number(product.id)})"
                src="${safeImage(product.image)}"
                alt="${escapeText(product.name)}"
                onerror="this.src='https://placehold.co/600x400/102c4b/ffffff?text=XDstore'"
            >

            <div class="product-info">
                <h3 class="clickable-product"
                    onclick="openProductDetail(${Number(product.id)})">
                    ${escapeText(product.name)}
                </h3>

                <p>${escapeText(product.description)}</p>

                <div class="product-sold">
                    <span class="sold-dot"></span>
                    <span>Terjual ${Number(product.sold || 0)}</span>
                </div>

                <div class="product-bottom">
                    <button class="product-buy-btn"
                        onclick="openProductDetail(${Number(product.id)})">
                        Beli Sekarang <span>→</span>
                    </button>

                    <strong class="product-price">
                        ${rupiah(product.price)}
                    </strong>
                </div>
            </div>
        </article>
    `).join("");
}


// AMBIL DATA PENJUALAN DARI SUPABASE
async function loadProductSales() {
    const { data, error } = await supabaseClient
        .from("product_sales")
        .select("product_id, sold");

    if (error) {
        console.error("Gagal mengambil data penjualan:", error);
        return;
    }

    products.forEach(product => {
        const sales = data.find(
            row => row.product_id === String(product.id)
        );

        if (sales) {
            product.sold = Number(sales.sold);
        }
    });

    renderProducts();
}

// Jalankan saat website dibuka
loadProductSales();


function addCart(id) {
    const product = products.find(item => item.id === id);
    if (!product) return;

    const item = cart.find(item => item.id === id);

    if (item) {
        item.qty++;
    } else {
        cart.push({ id, qty: 1 });
    }

    saveData();
    renderCart();
    alert(product.name + " berhasil ditambahkan ke keranjang!");
}

function renderCart() {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);

    const countElement = document.getElementById("cartCount");

    if (countElement) {
        countElement.textContent = count;
    }

    let total = 0;
    const container = document.getElementById("cartItems");

    if (!container) {
        console.warn("Elemen cartItems tidak ditemukan.");
        return;
    }

    const validCart = cart.filter(item =>
        products.some(product => product.id === item.id)
    );
    cart = validCart;

    if (!cart.length) {
        container.innerHTML = '<div class="empty-cart">Keranjang kamu masih kosong.</div>';
    } else {
        container.innerHTML = cart.map(item => {
            const product = products.find(p => p.id === item.id);
            const subtotal = product.price * item.qty;
            total += subtotal;

            return `
                <div class="cart-row">
                    <div>
                        <strong>${escapeText(product.name)}</strong>
                        <p>${rupiah(product.price)} × ${item.qty}</p>
                        <strong>${rupiah(subtotal)}</strong>
                    </div>
                    <div class="qty-controls">
                        <button onclick="changeQty(${product.id}, -1)">−</button>
                        <span>${item.qty}</span>
                        <button onclick="changeQty(${product.id}, 1)">+</button>
                        <button onclick="removeCart(${product.id})">×</button>
                    </div>
                </div>
            `;
        }).join("");
    }

    document.getElementById("total").textContent = "Total: " + rupiah(total);
    saveData();
}

function changeQty(id, amount) {
    const item = cart.find(p => p.id === id);
    if (!item) return;

    item.qty += amount;

    if (item.qty <= 0) {
        cart = cart.filter(p => p.id !== id);
    }

    saveData();
    renderCart();
}

function removeCart(id) {
    cart = cart.filter(item => item.id !== id);
    saveData();
    renderCart();
}

function openModal(id) {
    document.getElementById(id).style.display = "flex";
}

function openLogin() {
    openModal("loginModal");
}

function openCart() {
    renderCart();
    openModal("cartModal");
}

function openAddProduct() {
    if (!currentUser || !currentUser.isAdmin) {
        alert("Silakan login menggunakan akun admin terlebih dahulu.");
        return;
    }
    openModal("productModal");
}

function closeModal() {
    document.querySelectorAll(".modal").forEach(modal => {
        modal.style.display = "none";
    });
}


function openOrderHistory() {
    const modal = document.getElementById("orderHistoryModal");
    const list = document.getElementById("orderHistoryList");

    const orders = loadJSON("xd_orders", []);

    if (!orders.length) {
        list.innerHTML = `
            <div class="empty-cart">
                <i class="fa-solid fa-box-open"></i>
                <p>Belum ada riwayat pesanan.</p>
            </div>
        `;
    } else {
        list.innerHTML = orders.slice().reverse().map(order => `
            <div class="history-card">
                <div class="history-top">
                    <strong>${order.id}</strong>
                    <span class="history-status">${order.status}</span>
                </div>

                <p>${order.items.map(item =>
                    `${item.name} × ${item.qty}`
                ).join("<br>")}</p>

                <div class="history-bottom">
                    <strong>${rupiah(order.total)}</strong>
                    <button class="btn btn-primary"
                        onclick="continueOrder('${order.id}')">
                        Lanjutkan
                    </button>
                </div>
            </div>
        `).join("");
    }

    modal.style.display = "flex";
}


function continueOrder(orderId) {
    const orders = loadJSON("xd_orders", []);
    const order = orders.find(item => item.id === orderId);

    if (!order) {
        alert("Pesanan tidak ditemukan.");
        return;
    }

    if (order.status !== "Menunggu verifikasi pembayaran") {
        alert("Pesanan ini tidak sedang menunggu pembayaran.");
        return;
    }

    document.getElementById("qrisTotal").textContent =
        rupiah(order.total);

    document.getElementById("qrisOrderId").textContent =
        order.id;

    document.getElementById("qrisDate").textContent =
        new Date(order.date).toLocaleString("id-ID");

    closeModal();

    document.getElementById("qrisModal").style.display = "flex";
}


function login() {
    const username = document.getElementById("username").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (!username || !email || !password) {
        alert("Lengkapi nama, email, dan password.");
        return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alert("Format email tidak valid.");
        return;
    }

    const isAdmin = email.toLowerCase() === "admin@xdstore.local";

    currentUser = {
        username,
        email,
        isAdmin
    };

    localStorage.setItem("xd_user", JSON.stringify(currentUser));

    updateAccount();
    closeModal();

    alert(isAdmin
        ? "Login demo admin berhasil! Dashboard admin terbuka."
        : "Login demo berhasil! Selamat datang di XDstore.");

    if (isAdmin) {
        document.getElementById("adminSection").hidden = false;
        renderAdmin();
        document.getElementById("adminSection").scrollIntoView({
            behavior: "smooth"
        });
    }
}



function updateAccount() {
    const button = document.getElementById("accountButton");
    const adminSection = document.getElementById("adminSection");

    if (currentUser) {
        button.textContent = currentUser.username;
        button.title = "Klik untuk logout";
        button.onclick = logout;

        if (currentUser.isAdmin) {
            adminSection.hidden = false;
            adminSection.style.display = "block";
            renderAdmin();
        } else {
            adminSection.hidden = true;
            adminSection.style.display = "none";
        }

    } else {
        button.textContent = "Login";
        button.title = "Login";
        button.onclick = openLogin;

        adminSection.hidden = true;
        adminSection.style.display = "none";
    }
}



function logout() {
    if (!confirm("Keluar dari akun XDstore?")) return;

    currentUser = null;
    localStorage.removeItem("xd_user");
    updateAccount();
    alert("Kamu sudah logout.");
}
 

function addProduct() {
    const name = document.getElementById("newName").value.trim();
    const price = Number(document.getElementById("newPrice").value);
    const image = document.getElementById("newImage").value.trim();
    const description = document.getElementById("newDescription").value.trim();

    if (!name || !price || price <= 0) {
        alert("Nama dan harga produk wajib diisi!");
        return;
    }

    products.push({
        id: Date.now(),
        name: name,
        price: price,
        image: image,
        description: description
    });

    saveData();
    renderProducts();

    document.getElementById("newName").value = "";
    document.getElementById("newPrice").value = "";
    document.getElementById("newImage").value = "";
    document.getElementById("newDescription").value = "";

    closeModal("productModal");

    alert("Produk berhasil ditambahkan!");
}



function renderAdmin() {
    const container = document.getElementById("adminProducts");

    container.innerHTML = products.map(product => `
        <div class="admin-row">
            <div>
                <strong>${escapeText(product.name)}</strong>
                <p>${rupiah(product.price)}</p>
                <p>${escapeText(product.description || "Belum ada deskripsi")}</p>
            </div>

            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button class="btn btn-primary"
                    onclick="editProductDescription(${Number(product.id)})">
                    Edit Deskripsi
                </button>

                <button class="danger-button"
                    onclick="deleteProduct(${Number(product.id)})">
                    Hapus Produk
                </button>
            </div>
        </div>
    `).join("");
}


function editProductDescription(id) {
    const product = products.find(p => p.id === id);

    if (!product) {
        alert("Produk tidak ditemukan.");
        return;
    }

    const newDescription = prompt(
        "Ubah deskripsi produk:",
        product.description || ""
    );

    if (newDescription === null) return;

    product.description = newDescription.trim();

    saveData();
    renderProducts();
    renderAdmin();

    if (window.xdSelectedDetailProduct && window.xdSelectedDetailProduct.id === id) {
        window.xdSelectedDetailProduct = product;

        document.getElementById("detailDescription").textContent =
            product.description || "Tidak ada deskripsi produk.";
    }

    alert("Deskripsi produk berhasil diperbarui!");
}


function deleteProduct(id) {
    if (!currentUser || !currentUser.isAdmin) return;
    if (!confirm("Hapus produk ini?")) return;

    products = products.filter(product => product.id !== id);
    cart = cart.filter(item => item.id !== id);

    saveData();
    renderProducts();
    renderCart();
    renderAdmin();
}


function openCheckout() {
    let total = 0;
    let summary = "";
    let totalQty = 0;

    if (directOrder) {
        const product = products.find(
            p => p.id === directOrder.id
        );

        if (!product) {
            alert("Produk tidak ditemukan!");
            return;
        }

        total = product.price * directOrder.qty;
        totalQty = directOrder.qty;

        summary = `
            <p><strong>${product.name}</strong></p>
            ${directOrder.version ? `
                <p>Versi Minecraft: ${directOrder.version}</p>
            ` : ""}
            <p>Jumlah: ${directOrder.qty}</p>
        `;
    } else {
        if (cart.length === 0) {
            alert("Keranjang masih kosong.");
            return;
        }

        total = cart.reduce((sum, item) => {
            const product = products.find(p => p.id === item.id);
            totalQty += item.qty;
            return sum + (product ? product.price * item.qty : 0);
        }, 0);
    }

    document.getElementById("checkoutSummary").innerHTML = `
        ${summary}
        <p style="color:#aabbd5;margin:15px 0">
            Jumlah barang: ${totalQty}
        </p>
        <h3 style="color:#65d9ff;margin-bottom:15px">
            Total: ${rupiah(total)}
        </h3>
    `;

    closeModal();
    openModal("checkoutModal");
}




function checkout() {
    if (!directOrder && !cart.length) {
        alert("Belum ada produk yang dipilih.");
        return;
    }

    const name = document.getElementById("buyerName").value.trim();
    const phone = document.getElementById("buyerPhone").value.trim();
    const email = document.getElementById("buyerEmail").value.trim();
    const payment = document.getElementById("paymentMethod").value;

    if (!name || !phone || !email) {
    alert("Lengkapi nama, WhatsApp, dan email.");
    return;
}
    let orderItems = [];

    if (directOrder) {
        const product = products.find(
            p => String(p.id) === String(directOrder.id)
        );

        if (!product) {
            alert("Produk tidak ditemukan!");
            return;
        }

        orderItems.push({
            id: product.id,
            name: product.name,
            price: product.price,
            qty: directOrder.qty,
            version: directOrder.version || null,
            fileKey: directOrder.version
                ? `${product.name}-${directOrder.version}`
                : null
        });
    } else {
        orderItems = cart.map(item => {
            const product = products.find(
                p => String(p.id) === String(item.id)
            );

            return {
                id: item.id,
                name: product.name,
                price: product.price,
                qty: item.qty,
                version: item.version || null,
                fileKey: item.version
                    ? `${product.name}-${item.version}`
                    : null
            };
        });
    }

    const total = orderItems.reduce(
        (sum, item) => sum + item.price * item.qty,
        0
    );

    const orders = loadJSON("xd_orders", []);

    const order = {
        id: "XD" + Date.now(),
        buyer: name,
        phone,
        email,
       
        payment,
        items: orderItems,
        total,
        date: new Date().toISOString(),
        status: "Menunggu verifikasi pembayaran"
    };

    orders.push(order);

    localStorage.setItem("xd_orders", JSON.stringify(orders));

    if (!directOrder) {
        cart = [];
        saveData();
        renderCart();
    }

    directOrder = null;

    closeModal();

   
document.getElementById("qrisTotal").textContent = rupiah(total);

document.getElementById("qrisOrderId").textContent = order.id;

document.getElementById("qrisDate").textContent =
    new Date(order.date).toLocaleString("id-ID");

document.getElementById("qrisModal").style.display = "flex";
document.getElementById("qrisModal").style.visibility = "visible";
document.getElementById("qrisModal").style.opacity = "1";

}



// =================================
// XDSTORE LIVE STORE STATISTICS
// =================================

function updateStoreStats() {
    const orders = loadJSON("xd_orders", []);

    // Hanya pesanan yang sudah dibayar
    const paidOrders = orders.filter(order =>
        order.status === "Lunas"
    );

    const totalSold = paidOrders.reduce((sum, order) => {
        return sum + order.items.reduce((itemSum, item) => {
            return itemSum + Number(item.qty || 0);
        }, 0);
    }, 0);

    const totalBuyer = new Set(
        paidOrders.map(order => order.phone)
    ).size;

    const ratings = loadJSON("xd_ratings", []);
    const averageRating = ratings.length
        ? ratings.reduce((sum, rating) => sum + Number(rating.value), 0) / ratings.length
        : 0;

    document.getElementById("totalSold").textContent = totalSold;
    document.getElementById("totalBuyer").textContent = totalBuyer;
    document.getElementById("averageRating").textContent =
        averageRating.toFixed(1) + "/5";
}


// Gerakan latar mengikuti mouse
document.addEventListener("mousemove", event => {
    const x = (event.clientX / window.innerWidth - 0.5) * 18;
    const y = (event.clientY / window.innerHeight - 0.5) * 18;

    document.querySelectorAll(".cloud").forEach((cloud, index) => {
        const factor = (index + 1) * 0.35;
        cloud.style.marginLeft = `${x * factor}px`;
        cloud.style.marginTop = `${y * factor}px`;
    });
});

// Klik area luar modal untuk menutup
document.querySelectorAll(".modal").forEach(modal => {
    modal.addEventListener("click", event => {
        if (event.target === modal) closeModal();
    });
});

// Inisialisasi halaman
renderProducts();
renderCart();
updateAccount();
updateStoreStats();

if (currentUser && currentUser.isAdmin) {
    renderAdmin();
}

console.log("XDstore berhasil dimuat!");

// =================================
// XDSTORE PRODUCT DETAIL
// =================================





function openProductDetail(id) {
    const product = products.find(
        p => String(p.id) === String(id)
    );

    if (!product) {
        alert("Produk tidak ditemukan!");
        return;
    }

    const modal = document.getElementById("detailModal");

    if (!modal) {
        alert("Detail modal tidak ditemukan!");
        return;
    }

    window.xdSelectedDetailProduct = product;

    // Reset jumlah produk
    detailQuantity = 1;

    const image = document.getElementById("detailImage");
    const name = document.getElementById("detailName");
    const price = document.getElementById("detailPrice");
    const description = document.getElementById("detailDescription");
    const qty = document.getElementById("detailQty");

    if (image) {
        image.src = safeImage(product.image);
        image.alt = product.name;
    }

    if (name) {
        name.textContent = product.name;
    }

    if (typeof setupModVersion === "function") {
        setupModVersion(product.name);
    }

    if (price) {
        price.textContent = rupiah(product.price);
    }

    if (description) {
        description.textContent =
            product.description || "Tidak ada deskripsi produk.";
    }

    if (qty) {
        qty.textContent = "1";
    }

    modal.style.display = "flex";
    modal.style.visibility = "visible";
    modal.style.opacity = "1";
}





function changeDetailQty(amount) {
    detailQuantity += amount;

    if (detailQuantity < 1) {
        detailQuantity = 1;
    }

    if (detailQuantity > 99) {
        detailQuantity = 99;
    }

    updateDetailQuantity();
}

function updateDetailQuantity() {
    document.getElementById("detailQty").textContent = detailQuantity;
}

function addDetailToCart() {
    if (!window.xdSelectedDetailProduct) return;

    const item = cart.find(
        p => p.id === window.xdSelectedDetailProduct.id
    );

    if (item) {
        item.qty += detailQuantity;
    } else {
        cart.push({
            id: window.xdSelectedDetailProduct.id,
            qty: detailQuantity
        });
    }

    saveData();
    renderCart();
    closeModal();

    alert(
        window.xdSelectedDetailProduct.name +
        " sebanyak " + detailQuantity +
        " berhasil ditambahkan ke keranjang!"
    );
}


function buyDetailNow() {
    const product = window.xdSelectedDetailProduct;

    if (!product) {
        alert("Produk belum dipilih!");
        return;
    }

    const versions = modVersions[product.name];
    let version = null;

    if (versions) {
        const select = document.getElementById("modVersion");

        if (!select || !select.value) {
            alert("Silakan pilih versi Minecraft!");
            return;
        }

        version = select.value;
    }

    directOrder = {
        id: product.id,
        qty: detailQuantity || 1,
        version: version
    };

    closeModal();
    openCheckout();
}



/* ===== XDSTORE ADMIN BUTTON ===== */

function openAddProduct() {
    const modal = document.getElementById("productModal");

    if (!modal) {
        alert("Form tambah produk tidak ditemukan!");
        return;
    }

    if (typeof openModal === "function") {
        openModal("productModal");
    } else {
        modal.style.display = "flex";
        modal.style.visibility = "visible";
        modal.classList.add("active");
    }
}

/* Update jumlah produk di dashboard */
function updateAdminProductCount() {
    const productList = document.getElementById("adminProducts");
    const countDisplay = document.getElementById("adminProductCount");

    if (productList && countDisplay) {
        countDisplay.textContent =
            productList.children.length + " Produk";
    }
}

document.addEventListener("DOMContentLoaded", function () {
    const productList = document.getElementById("adminProducts");

    if (productList) {
        const observer = new MutationObserver(updateAdminProductCount);

        observer.observe(productList, {
            childList: true,
            subtree: true
        });

        updateAdminProductCount();
    }
});

console.log("XDstore berhasil dimuat!");
// Animasi elemen saat halaman di-scroll
const revealElements = document.querySelectorAll(
    '.store-stats, .section-heading, .product-card, .about-section'
);

revealElements.forEach(element => {
    element.classList.add("scroll-reveal");
});

const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
        }
    });
}, {
    threshold: 0.12
});

revealElements.forEach(element => {
    revealObserver.observe(element);
});


// =================================
// XDSTORE ORDER CHECK
// =================================

function openOrderCheck() {
    const modal = document.getElementById("orderCheckModal");

    if (!modal) {
        alert("Popup Cek Order tidak ditemukan!");
        return;
    }

    const input = document.getElementById("orderSearchInput");
    const result = document.getElementById("orderSearchResult");

    if (input) input.value = "";
    if (result) result.innerHTML = "";

    openModal("orderCheckModal");
}


// Menyamakan format nomor WhatsApp
function xdNormalizeOrderPhone(phone) {
    let digits = String(phone || "").replace(/\D/g, "");

    if (digits.startsWith("0")) {
        digits = "62" + digits.slice(1);
    } else if (digits.startsWith("8")) {
        digits = "62" + digits;
    }

    return digits;
}


// Mencari pesanan
function checkOrder() {
    const input = document.getElementById("orderSearchInput");
    const result = document.getElementById("orderSearchResult");

    if (!input || !result) {
        alert("Elemen pencarian pesanan tidak ditemukan!");
        return;
    }

    const keyword = input.value.trim();

    if (!keyword) {
        result.innerHTML = `
            <div class="order-result-empty">
                Masukkan nomor pesanan atau WhatsApp terlebih dahulu.
            </div>
        `;
        return;
    }

    const orders = loadJSON("xd_orders", []);

    const searchID = keyword.toUpperCase();
    const searchPhone = xdNormalizeOrderPhone(keyword);

    const matchedOrders = orders.filter(order => {
        const orderID = String(order.id || "").toUpperCase();
        const orderPhone = xdNormalizeOrderPhone(order.phone);

        return (
            orderID === searchID ||
            (searchPhone && orderPhone === searchPhone)
        );
    });

    if (!matchedOrders.length) {
        result.innerHTML = `
            <div class="order-result-empty">
                <p>Pesanan tidak ditemukan.</p>
                <p>Periksa kembali nomor pesanan atau WhatsApp kamu.</p>
            </div>
        `;
        return;
    }

    // Pesanan terbaru ditampilkan terlebih dahulu
    matchedOrders.sort((a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    result.innerHTML = matchedOrders.map(order => {
        const safe = value => escapeText(String(value ?? "-"));

        const date = order.date && !isNaN(Date.parse(order.date))
            ? new Date(order.date).toLocaleString("id-ID", {
                dateStyle: "medium",
                timeStyle: "short"
            })
            : "-";

        const items = Array.isArray(order.items) ? order.items : [];

        const itemHTML = items.map(item => {
            const quantity = Number(item.qty) || 0;
            const price = Number(item.price) || 0;

            return `
                <p>
                    ${safe(item.name)}
                    × ${quantity}
                    <span style="float:right">
                        ${rupiah(price * quantity)}
                    </span>
                </p>
            `;
        }).join("");

        return `
            <div class="order-result-card">
                <h3>Detail Pesanan</h3>

                <span class="order-status">
                    ${safe(order.status)}
                </span>

                <p>
                    <strong>Nomor Pesanan:</strong><br>
                    ${safe(order.id)}
                </p>

                <p>
                    <strong>Nama Pembeli:</strong><br>
                    ${safe(order.buyer)}
                </p>

                <p>
                    <strong>Tanggal:</strong><br>
                    ${safe(date)}
                </p>

                <div class="order-result-items">
                    <strong>Produk Dibeli</strong>
                    ${itemHTML || "<p>Tidak ada detail produk.</p>"}
                </div>

                <p>
                    <strong>Metode Pembayaran:</strong><br>
                    ${safe(order.payment)}
                </p>

                <div class="order-result-total">
                    <span>Total Pembayaran</span>
                    <span>${rupiah(Number(order.total) || 0)}</span>
                </div>
            </div>
        `;
    }).join("");
}


// Tekan Enter untuk mencari pesanan
const xdOrderInput = document.getElementById("orderSearchInput");

if (xdOrderInput) {
    xdOrderInput.addEventListener("keydown", function(event) {
        if (event.key === "Enter") {
            checkOrder();
        }
    });
}

// =================================
// XDSTORE SCROLL REVEAL
// =================================

(function () {

    if (!("IntersectionObserver" in window)) {
        return;
    }

    const revealSelector = [
        ".hero-content",
        ".hero-art",
        ".hero-stats-new",
        ".store-benefits .benefit-card",
        "#products .section-heading",
        ".product-card"
    ].join(",");

    const revealObserver = new IntersectionObserver(
        function (entries) {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("xd-revealed");

                    revealObserver.unobserve(entry.target);
                }

            });

        },
        {
            threshold: 0.12,
            rootMargin: "0px 0px -35px 0px"
        }
    );

    function observeReveal(root) {

        if (
            root.matches &&
            root.matches(revealSelector) &&
            !root.classList.contains("xd-reveal")
        ) {
            root.classList.add("xd-reveal");
            revealObserver.observe(root);
        }

        if (root.querySelectorAll) {

            root.querySelectorAll(revealSelector).forEach(element => {

                if (!element.classList.contains("xd-reveal")) {

                    element.classList.add("xd-reveal");
                    revealObserver.observe(element);

                }

            });

        }

    }

    // Elemen yang sudah tersedia
    observeReveal(document);

    // Elemen baru, termasuk produk hasil render JavaScript
    const revealMutationObserver = new MutationObserver(mutations => {

        mutations.forEach(mutation => {

            mutation.addedNodes.forEach(node => {

                if (node.nodeType === 1) {
                    observeReveal(node);
                }

            });

        });

    });

    revealMutationObserver.observe(document.body, {
        childList: true,
        subtree: true
    });

})();



/* =================================
   XDSTORE LIVE DISCORD STATISTICS
================================= */

async function loadXDDiscordStats() {

    const memberElement =
        document.getElementById("discordMemberCount");

    const onlineElement =
        document.getElementById("discordOnlineCount");

    const serverElement =
        document.getElementById("discordServerName");

    const statusElement =
        document.getElementById("discordStatsStatus");

    if (!memberElement || !onlineElement) return;

    const inviteCode = "2Ec2hSt7K";

    try {
        const response = await fetch(
            `https://discord.com/api/v10/invites/${inviteCode}?with_counts=true`,
            {
                method: "GET",
                cache: "no-store"
            }
        );

        if (!response.ok) {
            throw new Error("Discord API error: " + response.status);
        }

        const data = await response.json();

        const members = data.approximate_member_count;
        const online = data.approximate_presence_count;

        if (
            typeof members !== "number" ||
            typeof online !== "number"
        ) {
            throw new Error("Data member tidak tersedia.");
        }

        const formatNumber = value =>
            new Intl.NumberFormat("id-ID").format(value);

        memberElement.textContent = formatNumber(members);
        onlineElement.textContent = formatNumber(online);

        if (serverElement && data.guild?.name) {
            serverElement.textContent = data.guild.name;
        }

        if (statusElement) {
            statusElement.textContent =
                "Terhubung ke Discord · Data perkiraan";
        }

    } catch (error) {

        console.error("XDstore Discord Error:", error);

        memberElement.textContent = "—";
        onlineElement.textContent = "—";

        if (statusElement) {
            statusElement.textContent =
                "Statistik Discord belum tersedia.";
        }
    }
}

// Jalankan saat website dibuka
loadXDDiscordStats();

// Update setiap 5 menit
setInterval(loadXDDiscordStats, 5 * 60 * 1000);


/* ==========================================
   XDSTORE - SUPABASE AUTHENTICATION SYSTEM
========================================== */

function setAuthMessage(elementId, message, type = "success") {
    const element = document.getElementById(elementId);
    if (!element) return;

    element.textContent = message;
    element.className = "auth-message show " + type;
}

function clearAuthMessages() {
    [
        "loginMessage",
        "signupMessage",
        "forgotMessage",
        "resetMessage"
    ].forEach(id => {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = "";
            element.className = "auth-message";
        }
    });
}

/* Ganti tampilan Login / Sign Up / Forgot Password */
window.showAuthView = function(view) {
    const views = {
        login: "loginView",
        signup: "signupView",
        forgot: "forgotView",
        reset: "resetView"
    };

    if (!views[view]) return;

    Object.entries(views).forEach(([name, id]) => {
        const element = document.getElementById(id);
        if (element) element.hidden = name !== view;
    });

    clearAuthMessages();
};

/* Alamat kembali setelah verifikasi atau reset email */
function getXDRedirectURL() {
    return window.location.origin + window.location.pathname;
}

/* Ambil informasi akun dan role dari database */
async function syncXDUser(authUser) {
    if (!authUser) {
        currentUser = null;
        updateAccount();
        return;
    }

    const client = window.xdSupabase;

    const { data: profile, error } = await client
        .from("profiles")
        .select("username, role")
        .eq("id", authUser.id)
        .maybeSingle();

    if (error) {
        console.error("Gagal membaca profil:", error.message);
    }

    const username =
        profile?.username ||
        authUser.user_metadata?.username ||
        authUser.email?.split("@")[0] ||
        "Customer";

    const role = profile?.role === "admin"
        ? "admin"
        : "customer";

    currentUser = {
        id: authUser.id,
        username,
        email: authUser.email,
        role,
        isAdmin: role === "admin"
    };

    updateAccount();
}

/* ==========================================
   LOGIN
========================================== */

window.login = async function(event) {
    if (event) event.preventDefault();

    const email = document
        .getElementById("loginEmail")
        .value.trim()
        .toLowerCase();

    const password = document
        .getElementById("loginPassword")
        .value;

    const client = window.xdSupabase;

    if (!client) {
        setAuthMessage(
            "loginMessage",
            "Koneksi Supabase belum tersedia.",
            "error"
        );
        return;
    }

    try {
        const { data, error } =
            await client.auth.signInWithPassword({
                email,
                password
            });

        if (error) throw error;

        await syncXDUser(data.user);

        document.getElementById("loginPassword").value = "";

        closeModal();

        console.log("XDstore login berhasil.");

    } catch (error) {
        setAuthMessage(
            "loginMessage",
            error.message || "Login gagal. Periksa email dan password.",
            "error"
        );
    }
};

/* ==========================================
   SIGN UP
========================================== */

window.signup = async function(event) {
    if (event) event.preventDefault();

    const username = document
        .getElementById("signupUsername")
        .value.trim();

    const email = document
        .getElementById("signupEmail")
        .value.trim()
        .toLowerCase();

    const password = document
        .getElementById("signupPassword")
        .value;

    const confirmPassword = document
        .getElementById("signupConfirmPassword")
        .value;

    const client = window.xdSupabase;

    if (!username || !email || !password || !confirmPassword) {
        setAuthMessage(
            "signupMessage",
            "Lengkapi semua kolom pendaftaran.",
            "error"
        );
        return;
    }

    if (password.length < 8) {
        setAuthMessage(
            "signupMessage",
            "Password minimal 8 karakter.",
            "error"
        );
        return;
    }

    if (password !== confirmPassword) {
        setAuthMessage(
            "signupMessage",
            "Konfirmasi password tidak cocok.",
            "error"
        );
        return;
    }

    try {
        const { data, error } = await client.auth.signUp({
            email,
            password,

            options: {
                data: {
                    username
                },

                emailRedirectTo: getXDRedirectURL()
            }
        });

        if (error) throw error;

        document.getElementById("signupPassword").value = "";
        document.getElementById("signupConfirmPassword").value = "";

        if (data.session && data.user) {
            await syncXDUser(data.user);
            closeModal();

            return;
        }

        setAuthMessage(
            "signupMessage",
            "Pendaftaran berhasil! Periksa email kamu untuk verifikasi akun sebelum login.",
            "success"
        );

    } catch (error) {
        setAuthMessage(
            "signupMessage",
            error.message || "Pendaftaran gagal. Silakan coba lagi.",
            "error"
        );
    }
};

/* ==========================================
   FORGOT PASSWORD
========================================== */

window.forgotPassword = async function(event) {
    if (event) event.preventDefault();

    const email = document
        .getElementById("forgotEmail")
        .value.trim()
        .toLowerCase();

    try {
        const { error } =
            await window.xdSupabase.auth.resetPasswordForEmail(
                email,
                {
                    redirectTo: getXDRedirectURL()
                }
            );

        if (error) throw error;

        setAuthMessage(
            "forgotMessage",
            "Permintaan berhasil diproses. Jika email terdaftar, link reset akan dikirim ke inbox kamu.",
            "success"
        );

    } catch (error) {
        setAuthMessage(
            "forgotMessage",
            error.message || "Gagal mengirim permintaan reset password.",
            "error"
        );
    }
};

/* ==========================================
   UPDATE FORGOTTEN PASSWORD
========================================== */

window.updateForgottenPassword = async function(event) {
    if (event) event.preventDefault();

    const password =
        document.getElementById("newPassword").value;

    const confirmPassword =
        document.getElementById("confirmNewPassword").value;

    if (password.length < 8) {
        setAuthMessage(
            "resetMessage",
            "Password minimal 8 karakter.",
            "error"
        );
        return;
    }

    if (password !== confirmPassword) {
        setAuthMessage(
            "resetMessage",
            "Konfirmasi password tidak cocok.",
            "error"
        );
        return;
    }

    try {
        const { error } =
            await window.xdSupabase.auth.updateUser({
                password
            });

        if (error) throw error;

        document.getElementById("newPassword").value = "";
        document.getElementById("confirmNewPassword").value = "";

        setAuthMessage(
            "resetMessage",
            "Password berhasil diperbarui! Akun kamu sudah menggunakan password baru.",
            "success"
        );

    } catch (error) {
        setAuthMessage(
            "resetMessage",
            error.message || "Gagal memperbarui password.",
            "error"
        );
    }
};

/* ==========================================
   LOGOUT
========================================== */

window.logout = async function() {
    if (!confirm("Keluar dari akun XDstore?")) return;

    try {
        const { error } =
            await window.xdSupabase.auth.signOut();

        if (error) throw error;

        currentUser = null;
        updateAccount();

    } catch (error) {
        alert("Logout gagal: " + error.message);
    }
};

/* ==========================================
   ACCOUNT DISPLAY
========================================== */

window.updateAccount = function() {
    const button = document.getElementById("accountButton");
    const adminSection = document.getElementById("adminSection");

    if (button) {
        if (currentUser) {
            button.textContent = currentUser.username;
            button.title = "Klik untuk logout";
            button.onclick = window.logout;
        } else {
            button.textContent = "Login";
            button.title = "Login";
            button.onclick = window.openLogin;
        }
    }

    if (adminSection) {
        const isAdmin = Boolean(currentUser?.isAdmin);

        adminSection.hidden = !isAdmin;
        adminSection.style.display = isAdmin ? "block" : "none";

        if (isAdmin && typeof renderAdmin === "function") {
            renderAdmin();
        }
    }
};

/* ==========================================
   OPEN LOGIN
========================================== */

window.openLogin = function() {
    window.showAuthView("login");
    openModal("loginModal");
};

/* ==========================================
   RESTORE SESSION & AUTH LISTENER
========================================== */

async function initializeXDAuth() {
    const client = window.xdSupabase;

    if (!client) {
        console.error("Supabase client tidak tersedia.");
        return;
    }

    if (window.xdAuthInitialized) return;
    window.xdAuthInitialized = true;

    client.auth.onAuthStateChange((event, session) => {

        if (event === "PASSWORD_RECOVERY") {
            window.showAuthView("reset");
            openModal("loginModal");
        }

        if (event === "SIGNED_OUT") {
            currentUser = null;
            updateAccount();
            return;
        }

        if (session?.user) {
            setTimeout(() => {
                syncXDUser(session.user).catch(error => {
                    console.error("Gagal memuat akun:", error);
                });
            }, 0);
        }
    });

    const { data, error } = await client.auth.getSession();

    if (error) {
        console.error("Gagal memulihkan sesi:", error.message);
        updateAccount();
        return;
    }

    if (data.session?.user) {
        await syncXDUser(data.session.user);
    } else {
        currentUser = null;
        updateAccount();
    }

    console.log("XDstore Auth siap.");
}

/* Jalankan autentikasi */
initializeXDAuth();

let directOrder = null;

// PILIHAN VERSI MINECRAFT
let selectedModVersion = "1.21.11";

const modVersions = {
    "Zsoundify": ["1.21.11", "26.2", "26.3"],
    "Zcraft": ["1.21.11", "26.2", "26.3"],
    "Combo Zsound + Zcraft": ["1.21.11", "26.2", "26.3"]
};

function setupModVersion(productName) {
    const selector = document.getElementById("versionSelector");
    const select = document.getElementById("modVersion");
    const info = document.getElementById("versionInfo");

    if (!selector || !select) return;

    const versions = modVersions[productName];

    if (!versions) {
        selector.style.display = "none";
        return;
    }

    selector.style.display = "block";

    select.innerHTML = versions.map(version => `
        <option value="${version}">
            Minecraft ${version}
        </option>
    `).join("");

    selectedModVersion = versions[0];
    select.value = selectedModVersion;

    select.onchange = function() {
        selectedModVersion = this.value;

        if (info) {
            info.textContent =
                "Versi Minecraft yang dipilih: " +
                selectedModVersion;
        }
    };

    if (info) {
        info.textContent =
            "Versi Minecraft yang dipilih: " +
            selectedModVersion;
    }
}
