const API_BASE_URL = "https://fakestoreapi.com";
let products = [];
let categories = [];
let cart = [];
let searchDebounceTimer;

document.addEventListener("DOMContentLoaded", async function () {
    const categorySelect = document.getElementById("category-select");
    const searchInput = document.getElementById("search-input");
    const checkoutBtn = document.getElementById("checkout-btn");

    // Event Listeners
    searchInput.addEventListener("input", () => {
        clearTimeout(searchDebounceTimer);

        searchDebounceTimer = setTimeout(() => {
            handleSearchAndFilter();
        }, 500);
    });
    categorySelect.addEventListener("change", handleSearchAndFilter);
    checkoutBtn.addEventListener("click", handleCheckout);

    await fetchData();
    loadCartFromLocalStorage();
});

function handleSearchAndFilter() {
    const categorySelect = document.getElementById("category-select");
    const searchInput = document.getElementById("search-input");

    const searchTerm = searchInput.value.toLowerCase();
    const selectedCategory = categorySelect.value;

    let filteredProducts = products;

    if (selectedCategory !== "all") {
        filteredProducts = filteredProducts.filter((product) => product.category === selectedCategory);
    }

    if (searchTerm) {
        filteredProducts = filteredProducts.filter((product) => product.title.toLowerCase().includes(searchTerm));
    }

    renderProducts(filteredProducts);
}

function handleCheckout() {
    if (cart.length === 0) {
        showModal("Cart is empty");
        return;
    }

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    showModal(`Order placed! Total: $${total.toFixed(2)}`);

    cart = [];
    saveCartToLocalStorage();
    renderCart();
}

async function fetchData() {
    const productListContainer = document.getElementById("product-list");

    productListContainer.innerHTML = '<p class="loading">Loading...</p>';
    try {
        const [productsRes, categoriesRes] = await Promise.all([
            fetch(`${API_BASE_URL}/products`),
            fetch(`${API_BASE_URL}/products/categories`)
        ]);

        if (!productsRes.ok || !categoriesRes.ok) {
            throw new Error("Failed to fetch data");
        }

        products = await productsRes.json();
        categories = await categoriesRes.json();

        renderProducts(products);
        renderCategories();
    } catch (error) {
        productListContainer.innerHTML = `<div class="error">
            <p>Failed to load products. Please try again.</p>
            <button id="retry-btn">Retry</button>
        </div>`;
        document.getElementById("retry-btn").addEventListener("click", fetchData);
    }
}

function renderProducts(productsToRender) {
    const productListContainer = document.getElementById("product-list");

    productListContainer.innerHTML = "";
    if (productsToRender.length === 0) {
        productListContainer.innerHTML = "<p>No products found</p>";
        return;
    }

    productsToRender.forEach((product) => {
        const productCard = document.createElement("div");
        productCard.className = "product-card";
        productCard.innerHTML = `
            <h3>${product.title}</h3>
            <img src="${product.image}" alt="${product.title}">
            <p class="product-card__description">${product.description}</p>
            <p class="product-card__price">$${product.price.toFixed(2)}</p>
            <button class="add-to-cart-btn" onclick="addToCart(${product.id})">Add to Cart</button>
        `;
        productListContainer.appendChild(productCard);
    });
}

function renderCategories() {
    const categorySelect = document.getElementById("category-select");

    categories.forEach((category) => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category.charAt(0).toUpperCase() + category.slice(1);
        categorySelect.appendChild(option);
    });
}

function renderCart() {
    const cartItemsContainer = document.getElementById("cart-items");

    cartItemsContainer.innerHTML = "";
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = "<p>Cart is empty</p>";
    } else {
        cart.forEach((item) => {
            const cartItemElement = document.createElement("div");
            cartItemElement.className = "cart-item";
            cartItemElement.innerHTML = `
                <div class="item-info">
                    <p>${item.title}</p>
                    <p>$${item.price.toFixed(2)}</p>
                </div>
                <div class="quantity-controls">
                    <button type="button" onclick="updateCartQuantity(${item.id}, -1)">-</button>
                    <span>${item.quantity}</span>
                    <button type="button" onclick="updateCartQuantity(${item.id}, 1)">+</button>
                </div>
                <button type="button" class="remove-btn" onclick="removeFromCart(${item.id})"><i class="fa-solid fa-x"></i></button>
            `;
            cartItemsContainer.appendChild(cartItemElement);
        });
    }
    updateCartTotal();
}

function addToCart(productId) {
    const product = products.find((p) => p.id === productId);
    const cartItem = cart.find((item) => item.id === productId);

    if (cartItem) {
        cartItem.quantity++;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    saveCartToLocalStorage();
    renderCart();
}

function updateCartTotal() {
    const cartTotalSpan = document.getElementById("cart-total");

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    cartTotalSpan.textContent = total.toFixed(2);
}

function removeFromCart(productId) {
    cart = cart.filter((item) => item.id !== productId);
    saveCartToLocalStorage();
    renderCart();
}

function updateCartQuantity(productId, delta) {
    const cartItem = cart.find((item) => item.id === productId);
    if (cartItem) {
        if (cartItem.quantity + delta < 1) {
            removeFromCart(productId);
        } else {
            cartItem.quantity += delta;
            saveCartToLocalStorage();
            renderCart();
        }
    }
}

function saveCartToLocalStorage() {
    localStorage.setItem("cart", JSON.stringify(cart));
}

function loadCartFromLocalStorage() {
    const savedCart = localStorage.getItem("cart");
    if (savedCart) {
        cart = JSON.parse(savedCart);
        renderCart();
    }
}

function showModal(message) {
    const modalOverlay = document.createElement("div");
    modalOverlay.className = "modal-overlay";

    const modal = document.createElement("div");
    modal.className = "modal";
    modal.innerHTML = `<p>${message}</p><button id="close-modal-btn">Close</button>`;

    modalOverlay.appendChild(modal);
    document.body.appendChild(modalOverlay);

    document.getElementById("close-modal-btn").addEventListener("click", () => {
        document.body.removeChild(modalOverlay);
    });

    modalOverlay.addEventListener("click", (event) => {
        if (event.target === modalOverlay) {
            document.body.removeChild(modalOverlay);
        }
    });
}
