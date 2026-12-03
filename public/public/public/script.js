
let products = JSON.parse(localStorage.getItem("xd_products")) || [
    {
        id: 1,
        name: "Gaming Headset",
        price: 250000,
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e",
        description: "Headset berkualitas untuk gaming."
    },
    {
        id: 2,
        name: "Sneakers",
        price: 350000,
        image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff",
        description: "Sepatu modern dan nyaman."
    },
    {
        id: 3,
        name: "Smart Watch",
        price: 450000,
        image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30",
        description: "Jam tangan dengan desain elegan."
    }
];

let cart = JSON.parse(localStorage.getItem("xd_cart")) || [];

function saveData() {
    localStorage.setItem("xd_products", JSON.stringify(products));
    localStorage.setItem("xd_cart", JSON.stringify(cart));
}

function rupiah(number) {
    return "Rp" + Number(number).toLocaleString("id-ID");
}

function renderProducts() {
    const search = document.getElementById("search").value.toLowerCase();

    const filtered = products.filter(p =>
        p.name.toLowerCase().includes(search)
    );

    document.getElementById("productList").innerHTML =
        filtered.map(p => `
            <div class="product-card">
                <img src="${p.image}" alt="${p.name}"
                     onerror="this.style.display='none'">
                <h3>${escapeText(p.name)}</h3>
                <p>${escapeText(p.description)}</p>
                <h3>${rupiah(p.price)}</h3>
                <button onclick="addCart(${p.id})">
                    Add To Cart +
                </button>
            </div>
        `).join("");
}

function escapeText(text) {
    return String(text).replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#39;"
    })[c]);
}

function addCart(id) {
    let item = cart.find(p => p.id === id);

    if (item) {
        item.qty++;
    } else {
        cart.push({id, qty: 1});
    }

    saveData();
    renderCart();
    alert("Produk berhasil ditambahkan!");
}

function renderCart() {
    document.getElementById("cartCount").textContent =
        cart.reduce((sum, item) => sum + item.qty, 0);

    let total = 0;

    document.getElementById("cartItems").innerHTML =
        cart.map(item => {
            let product = products.find(p => p.id === item.id);
            if (!product) return "";

            total += product.price * item.qty;

            return `
                <p>
                    ${escapeText(product.name)}
                    × ${item.qty}
                    - ${rupiah(product.price * item.qty)}
                    <button onclick="removeCart(${product.id})">
                        Hapus
                    </button>
                </p>
            `;
        }).join("");

    document.getElementById("total").textContent =
        "Total: " + rupiah(total);
}

function removeCart(id) {
    cart = cart.filter(item => item.id !== id);
    saveData();
    renderCart();
}

function openLogin() {
    document.getElementById("loginModal").style.display = "flex";
}

function openAddProduct() {
    document.getElementById("productModal").style.display = "flex";
}

function openCart() {
    renderCart();
    document.getElementById("cartModal").style.display = "flex";
}

function closeModal() {
    document.querySelectorAll(".modal").forEach(modal => {
        modal.style.display = "none";
    });
}

function login() {
    const username = document.getElementById("username").value;
    const email = document.getElementById("email").value;

    if (!username.trim() || !email.trim()) {
        alert("Lengkapi data terlebih dahulu!");
        return;
    }

    localStorage.setItem("xd_user", JSON.stringify({username, email}));
    closeModal();
    alert("Berhasil login (demo)!");
}

function addProduct() {
    const name = document.getElementById("newName").value;
    const price = Number(document.getElementById("newPrice").value);
    const image = document.getElementById("newImage").value;
    const description = document.getElementById("newDescription").value;

    if (!name.trim() || price <= 0) {
        alert("Masukkan nama dan harga yang benar!");
        return;
    }

    products.push({
        id: Date.now(),
        name,
        price,
        image,
        description
    });

    saveData();
    renderProducts();
    closeModal();
    alert("Produk berhasil ditambahkan!");
}

function checkout() {
    if (cart.length === 0) {
        alert("Keranjang masih kosong!");
        return;
    }

    const total = cart.reduce((sum, item) => {
        const p = products.find(x => x.id === item.id);
        return sum + (p ? p.price * item.qty : 0);
    }, 0);

    const orders = JSON.parse(localStorage.getItem("xd_orders") || "[]");

    orders.push({
        items: cart,
        total,
        date: new Date().toISOString()
    });

    localStorage.setItem("xd_orders", JSON.stringify(orders));

    alert(
        "Pesanan berhasil dibuat (SIMULASI).\nTotal: " +
        rupiah(total) +
        "\nPembayaran belum diproses."
    );

    cart = [];
    saveData();
    renderCart();
    closeModal();
}

// Animasi mengikuti mouse
document.addEventListener("mousemove", function(e) {
    const x = (e.clientX / window.innerWidth - 0.5) * 20;
    const y = (e.clientY / window.innerHeight - 0.5) * 20;

    document.querySelectorAll(".cloud").forEach((cloud, i) => {
        cloud.style.marginLeft = `${x * (i + 1) / 5}px`;
        cloud.style.marginTop = `${y * (i + 1) / 5}px`;
    });
});

renderProducts();
renderCart();
console.log("XDstore berhasil dimuat!");