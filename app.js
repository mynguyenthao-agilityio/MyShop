// Sửa danh sách này để thay đổi sản phẩm.
const PRODUCTS = [
  { id: 1, name: "Áo thun", price: 150000, image: "👕" },
  { id: 2, name: "Quần jean", price: 350000, image: "👖" },
  { id: 3, name: "Giày thể thao", price: 650000, image: "👟" },
  { id: 4, name: "Mũ lưỡi trai", price: 120000, image: "🧢" },
  { id: 5, name: "Balo", price: 420000, image: "🎒" },
  { id: 6, name: "Kính mát", price: 200000, image: "🕶️" },
];

const CART_KEY = "myshop-cart";
const $ = (id) => document.getElementById(id);
const formatPrice = (n) => n.toLocaleString("vi-VN") + " ₫";

// Bỏ dấu để gõ "ao" vẫn tìm được "Áo".
const normalize = (s) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");

// Giỏ hàng có dạng { id sản phẩm: số lượng }
let cart = loadCart();

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || {};
  } catch {
    return {};
  }
}

function changeQuantity(id, amount) {
  cart[id] = (cart[id] || 0) + amount;
  if (cart[id] <= 0) delete cart[id];
  updateCart();
}

function updateCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  renderCart();
}

function renderProducts() {
  const query = normalize($("search").value.trim());
  const found = PRODUCTS.filter((p) => normalize(p.name).includes(query));

  $("products").innerHTML = found.map((p) => `
    <article class="product">
      <div class="image" aria-hidden="true">${p.image}</div>
      <h3>${p.name}</h3>
      <p>${formatPrice(p.price)}</p>
      <button type="button" data-id="${p.id}" data-amount="1">Thêm vào giỏ</button>
    </article>`).join("") || "<p>Không tìm thấy sản phẩm.</p>";
}

function renderCart() {
  const items = PRODUCTS.filter((p) => cart[p.id]);
  const count = items.reduce((sum, p) => sum + cart[p.id], 0);
  const total = items.reduce((sum, p) => sum + p.price * cart[p.id], 0);

  $("cart-items").innerHTML = items.map((p) => `
    <li>
      <span class="name">${p.name}</span>
      <button type="button" data-id="${p.id}" data-amount="-1" aria-label="Bớt ${p.name}">−</button>
      <span>${cart[p.id]}</span>
      <button type="button" data-id="${p.id}" data-amount="1" aria-label="Thêm ${p.name}">+</button>
    </li>`).join("") || "<li>Chưa có sản phẩm nào.</li>";

  $("cart-count").textContent = count;
  $("cart-total").textContent = formatPrice(total);
  $("clear-cart").disabled = count === 0;
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-id]");
  if (button) changeQuantity(button.dataset.id, Number(button.dataset.amount));
});

$("search").addEventListener("input", renderProducts);
$("clear-cart").addEventListener("click", () => {
  cart = {};
  updateCart();
});

renderProducts();
renderCart();
