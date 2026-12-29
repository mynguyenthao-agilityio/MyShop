// Sửa danh sách này để thay đổi menu.
// hasSize: true = món có size S/M/L, price là giá size S.
const MENU = [
  {
    title: "Cà phê",
    hasSize: true,
    items: [
      { id: "cafe-den", name: "Cafe đen", price: 15000 },
      { id: "cafe-sua", name: "Cafe sữa", price: 18000 },
      { id: "bac-xiu", name: "Bạc xỉu", price: 22000 },
      { id: "cafe-muoi", name: "Cafe muối", price: 25000 },
      { id: "cafe-bo-dau-phong", name: "Cafe bơ đậu phộng", price: 27000 },
    ],
  },
  {
    title: "Món khác",
    hasSize: false,
    items: [
      { id: "sua-chua-da", name: "Sữa chua đá", price: 20000 },
      { id: "tra-tac", name: "Trà tắc", price: 20000 },
      { id: "nuoc-chanh-tuoi", name: "Nước chanh tươi", price: 22000 },
      { id: "nuoc-chanh-muoi", name: "Nước chanh muối", price: 22000 },
    ],
  },
];

// Số tiền cộng thêm theo size.
const SIZES = { S: 0, M: 5000, L: 10000 };
const DEFAULT_SIZE = "S";

const TABLE_COUNT = 10;
const SHOP_UTC_OFFSET = 7; // giờ Việt Nam

// Giờ đặt tại quán, tính bằng phút từ 0h. Từ DINE_IN_CLOSE trở đi là khóa.
// Đổi DINE_IN_OPEN thì sửa cả câu trong #dine-in-note ở index.html.
const DINE_IN_OPEN = 6 * 60;
const DINE_IN_CLOSE = 17 * 60;

// Giờ nhận món mang về, tính bằng phút từ 0h.
const PICKUP_OPEN = 7 * 60;
const PICKUP_CLOSE = 17 * 60;
const PICKUP_STEP = 10; // các giờ trong danh sách cách nhau 10 phút
const PICKUP_LEAD = 10; // giờ lấy phải sau giờ hiện tại ít nhất 10 phút

const CART_KEY = "my-coffee-cart";
const ORDER_TYPE_KEY = "my-coffee-order-type";
const LAST_ORDER_KEY = "my-coffee-last-order";
const $ = (id) => document.getElementById(id);
const formatPrice = (n) => n.toLocaleString("vi-VN") + "đ";

// Mỗi dòng trong giỏ có một mã riêng: "cafe-sua:M" (có size) hoặc "tra-tac" (không size).
// Nhờ vậy cùng món khác size sẽ là hai dòng khác nhau.
const PRODUCTS = {};
for (const group of MENU) {
  for (const item of group.items) {
    if (group.hasSize) {
      for (const size in SIZES) {
        PRODUCTS[`${item.id}:${size}`] = {
          name: `${item.name} (${size})`,
          price: item.price + SIZES[size],
        };
      }
    } else {
      PRODUCTS[item.id] = { name: item.name, price: item.price };
    }
  }
}

// Giỏ hàng có dạng { mã dòng: số lượng }. Không lưu giá, giá luôn lấy từ MENU.
let cart = loadCart();

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY)) || {};
    // Bỏ qua món không còn trong menu hoặc số lượng không hợp lệ.
    return Object.fromEntries(
      Object.entries(saved).filter(
        ([key, quantity]) =>
          Object.hasOwn(PRODUCTS, key) && Number.isInteger(quantity) && quantity > 0
      )
    );
  } catch {
    return {};
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    // Trình duyệt chặn lưu trữ: giỏ vẫn dùng được, chỉ mất khi tải lại trang.
  }
}

// Hình thức nhận món: "dine-in" (tại quán) hoặc "takeaway" (mang về).
function loadOrderType() {
  try {
    return localStorage.getItem(ORDER_TYPE_KEY) === "takeaway" ? "takeaway" : "dine-in";
  } catch {
    return "dine-in";
  }
}

function saveOrderType(type) {
  try {
    localStorage.setItem(ORDER_TYPE_KEY, type);
  } catch {
    // Như saveCart: vẫn chọn được, chỉ mất khi tải lại trang.
  }
}

const orderType = () => $("order-type").querySelector("input:checked").value;

// Giờ hiện tại của quán, luôn theo UTC+7 dù máy khách đặt múi giờ nào.
// Date trả về đã cộng sẵn 7 tiếng nên chỉ đọc bằng getUTC... hoặc toISOString.
function shopNow() {
  return new Date(Date.now() + SHOP_UTC_OFFSET * 60 * 60 * 1000);
}

// Ngày của quán, dạng "2026-12-28".
function toDateValue(shopDate) {
  return shopDate.toISOString().slice(0, 10);
}

// Số phút đã qua trong ngày của quán, ví dụ 6:30 là 390.
function minutesOfDay(shopDate) {
  return shopDate.getUTCHours() * 60 + shopDate.getUTCMinutes() + shopDate.getUTCSeconds() / 60;
}

function isDineInOpen(now) {
  const minutes = minutesOfDay(now);
  return minutes >= DINE_IN_OPEN && minutes < DINE_IN_CLOSE;
}

// Các giờ còn đặt được trong một ngày, ví dụ ["07:00", "07:10", ...].
function pickupTimes(dateValue, now) {
  const today = toDateValue(now);
  if (dateValue < today) return [];

  const earliest = dateValue === today ? minutesOfDay(now) + PICKUP_LEAD : 0;
  const times = [];
  for (let m = PICKUP_OPEN; m <= PICKUP_CLOSE; m += PICKUP_STEP) {
    if (m < earliest) continue;
    times.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  }
  return times;
}

// Hôm nay, hoặc ngày mai nếu hôm nay đã hết giờ đặt.
function firstPickupDate(now) {
  const today = toDateValue(now);
  if (pickupTimes(today, now).length > 0) return today;
  return toDateValue(new Date(now.getTime() + 24 * 60 * 60 * 1000));
}

// Cập nhật phần tại quán / mang về theo lựa chọn của khách và giờ hiện tại.
function updateOrderForm() {
  const now = shopNow();
  const date = $("pickup-date");
  const time = $("pickup-time");

  date.min = firstPickupDate(now);
  $("pickup-note").hidden = date.min === toDateValue(now);

  // Ngoài giờ tại quán: khóa nút và chuyển sang mang về.
  const dineIn = $("order-type").querySelector(`[value="dine-in"]`);
  dineIn.disabled = !isDineInOpen(now);
  $("dine-in-note").hidden = minutesOfDay(now) >= DINE_IN_OPEN;
  if (dineIn.disabled && dineIn.checked) $("order-type").querySelector(`[value="takeaway"]`).checked = true;
  $("dine-in-fields").hidden = orderType() !== "dine-in";
  $("takeaway-fields").hidden = orderType() !== "takeaway";

  // Khách đang gõ ngày thì chờ gõ xong mới sửa ngày không hợp lệ.
  if (date.value < date.min && document.activeElement !== date) {
    date.value = date.min;
    time.innerHTML = ""; // đổi ngày thì chọn lại từ giờ sớm nhất
  }

  const times = pickupTimes(date.value, now);
  const current = [...time.options].map((option) => option.value);
  if (times.join() !== current.join()) {
    const selected = time.value;
    time.innerHTML = times.map((t) => `<option>${t}</option>`).join("");
    if (times.includes(selected)) time.value = selected;
  }
  updatePlaceOrder();
}

function renderTables() {
  const tables = Array.from({ length: TABLE_COUNT }, (_, i) => `<option value="${i + 1}">Bàn ${i + 1}</option>`);
  $("table").innerHTML = `<option value="">Chọn bàn</option>` + tables.join("");
}

// Chỉ cho đặt khi giỏ có món và đã chọn bàn (tại quán) hoặc ngày giờ lấy (mang về).
function updatePlaceOrder() {
  const ready = orderType() === "dine-in" ? $("table").value : $("pickup-time").value;
  $("place-order").disabled = Object.keys(cart).length === 0 || !ready;
}

function changeQuantity(key, amount) {
  cart[key] = (cart[key] || 0) + amount;
  if (cart[key] <= 0) delete cart[key];
  saveCart();
  renderCart();
}

function renderMenu() {
  $("menu").innerHTML = MENU.map((group) => `
    <section class="group">
      <h2>${group.title}</h2>
      <ul>${group.items.map((item) => renderItem(item, group.hasSize)).join("")}</ul>
    </section>`).join("");
}

function renderItem(item, hasSize) {
  const sizes = Object.keys(SIZES).map((size) => `
        <label>
          <input type="radio" name="size-${item.id}" value="${size}" ${size === DEFAULT_SIZE ? "checked" : ""}>
          <span>${size}</span>
        </label>`).join("");

  return `
    <li class="item" data-id="${item.id}">
      <h3>${item.name}</h3>
      <p class="price">${formatPrice(item.price)}</p>
      ${hasSize ? `<div class="choices" role="radiogroup" aria-label="Size ${item.name}">${sizes}</div>` : ""}
      <button class="add" type="button" aria-label="Thêm ${item.name} vào giỏ">Thêm</button>
    </li>`;
}

// Mã dòng của món theo size đang chọn trên menu.
function selectedKey(itemElement) {
  const size = itemElement.querySelector("input:checked");
  return size ? `${itemElement.dataset.id}:${size.value}` : itemElement.dataset.id;
}

function renderCart() {
  const keys = Object.keys(cart);
  const count = keys.reduce((sum, key) => sum + cart[key], 0);
  const total = keys.reduce((sum, key) => sum + PRODUCTS[key].price * cart[key], 0);

  $("cart-items").innerHTML = keys.map((key) => {
    const { name, price } = PRODUCTS[key];
    return `
    <li>
      <span class="name">${name}<small>${formatPrice(price * cart[key])}</small></span>
      <button type="button" data-key="${key}" data-amount="-1" aria-label="Bớt ${name}">−</button>
      <span class="quantity">${cart[key]}</span>
      <button type="button" data-key="${key}" data-amount="1" aria-label="Thêm ${name}">+</button>
    </li>`;
  }).join("") || `<li class="empty">Giỏ đang trống. Hãy chọn món ở menu.</li>`;

  $("cart-count").textContent = count;
  $("cart-total").textContent = formatPrice(total);
  updatePlaceOrder();

  $("bar-count").textContent = count;
  $("bar-total").textContent = formatPrice(total);
  $("cart-bar").hidden = count === 0;
}

// ----- Đặt hàng: giỏ (shop) → xác nhận (review) → mã đơn (done) -----

function showView(id) {
  for (const view of ["shop", "review", "done"]) $(view).hidden = view !== id;
  scrollTo(0, 0);
  $(id).querySelector("h2[tabindex]")?.focus();
}

function backToCart() {
  showView("shop");
  $("cart").scrollIntoView();
}

// Đơn theo giỏ hàng và lựa chọn hiện tại.
function readOrder() {
  const lines = Object.keys(cart).map((key) => ({ ...PRODUCTS[key], quantity: cart[key] }));
  const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  return orderType() === "dine-in"
    ? { type: "dine-in", table: $("table").value, lines, total }
    : { type: "takeaway", date: $("pickup-date").value, time: $("pickup-time").value, lines, total };
}

function renderSummary(element, order) {
  const place = order.type === "dine-in"
    ? `Tại quán · Bàn ${order.table}`
    : `Mang về · ${order.date.split("-").reverse().join("/")}, ${order.time}`;
  element.innerHTML = `
    <p><strong>${place}</strong></p>
    <ul>${order.lines.map((line) => `
      <li><span>${line.quantity} × ${line.name}</span> <span>${formatPrice(line.price * line.quantity)}</span></li>`).join("")}
    </ul>
    <p class="total">Tổng <strong>${formatPrice(order.total)}</strong></p>`;
}

// Mã đơn dạng "MC-2912-0700-K7X": ngày, giờ, 3 ký tự ngẫu nhiên.
// Mang về dùng ngày giờ lấy, tại quán dùng giờ đặt. Bỏ các ký tự dễ nhầm như 0/O, 1/I/L.
function createOrderCode(order) {
  const now = shopNow();
  const date = order.date || toDateValue(now);
  const time = order.time || now.toISOString().slice(11, 16);
  const chars = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  const random = Array.from({ length: 3 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `MC-${date.slice(8)}${date.slice(5, 7)}-${time.replace(":", "")}-${random}`;
}

let reviewed = null; // đơn khách đang xem ở màn hình xác nhận

function openReview() {
  updateOrderForm();
  if ($("place-order").disabled) return;
  reviewed = readOrder();
  $("order-notice").hidden = true;
  $("contact-fields").hidden = reviewed.type !== "takeaway";
  renderSummary($("review-summary"), reviewed);
  updateConfirmButton();
  showView("review");
}

// Đơn mang về: khóa nút xác nhận đến khi có tên và đủ 10 số. Số không bắt đầu bằng 0 thì để checkContact() cảnh báo.
function updateConfirmButton() {
  const phone = $("customer-phone");
  const filled = $("customer-name").value.trim() && phone.value.length === phone.maxLength;
  $("confirm-order").disabled = reviewed?.type === "takeaway" && !filled;
}

// Đơn mang về bắt buộc có tên và số điện thoại.
function checkContact(order) {
  const name = $("customer-name");
  const phone = $("customer-phone");
  const needed = order.type === "takeaway";
  const phoneOk = /^0\d{9}$/.test(phone.value.replace(/[\s.-]/g, ""));
  name.setCustomValidity(needed && !name.value.trim() ? "Vui lòng nhập tên." : "");
  phone.setCustomValidity(needed && !phoneOk ? "Số điện thoại phải có đúng 10 số, bắt đầu bằng số 0, ví dụ 0901234567." : "");
  return $("review-form").reportValidity();
}

function confirmOrder() {
  // Khách để màn hình này lâu thì giờ lấy có thể đã qua, hoặc quán đã hết giờ tại chỗ.
  updateOrderForm();
  if (JSON.stringify(readOrder()) !== JSON.stringify(reviewed)) {
    $("order-notice").hidden = false;
    backToCart();
    return;
  }
  if (!checkContact(reviewed)) return;

  const order = { ...reviewed, code: createOrderCode(reviewed), note: $("order-note").value.trim() };
  if (order.type === "takeaway") {
    order.contact = `${$("customer-name").value.trim()} · ${$("customer-phone").value.trim()}`;
  }
  saveLastOrder(order);
  cart = {};
  saveCart();
  renderCart();
  $("order-note").value = "";
  showDone(order);
}

function showDone(order) {
  $("order-code").textContent = order.code;
  renderSummary($("done-summary"), order);
  // Nội dung khách nhập: chỉ dùng textContent.
  $("done-contact").textContent = order.contact || "";
  $("done-note").textContent = order.note ? `Ghi chú: ${order.note}` : "";
  showView("done");
}

// Đưa trang chọn món về như lúc mới mở: giỏ, size, hình thức, bàn, giờ lấy, thông tin khách.
function resetShop() {
  cart = {};
  saveCart();
  renderMenu();
  renderCart();

  $("order-type").querySelector(`[value="dine-in"]`).checked = true;
  saveOrderType("dine-in");
  $("table").value = "";
  $("pickup-date").value = ""; // updateOrderForm chọn lại ngày giờ sớm nhất
  $("order-notice").hidden = true;
  $("review-form").reset();
  updateOrderForm();
}

// Giữ mã đơn khi khách lỡ tải lại trang. sessionStorage tự xóa khi đóng tab.
function saveLastOrder(order) {
  try {
    if (order) sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
    else sessionStorage.removeItem(LAST_ORDER_KEY);
  } catch {
    // Không lưu được thì mã đơn chỉ mất khi tải lại trang.
  }
}

function loadLastOrder() {
  try {
    return JSON.parse(sessionStorage.getItem(LAST_ORDER_KEY));
  } catch {
    return null;
  }
}

// Đổi size: cập nhật giá hiển thị của món đó.
$("menu").addEventListener("change", (event) => {
  const item = event.target.closest(".item");
  item.querySelector(".price").textContent = formatPrice(PRODUCTS[selectedKey(item)].price);
});

$("menu").addEventListener("click", (event) => {
  const button = event.target.closest(".add");
  if (button) changeQuantity(selectedKey(button.closest(".item")), 1);
});

$("cart-items").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-key]");
  if (!button) return;
  const { key, amount } = button.dataset;
  changeQuantity(key, Number(amount));
  // Giỏ được vẽ lại nên trả con trỏ bàn phím về đúng nút vừa bấm.
  document.querySelector(`#cart-items [data-key="${key}"][data-amount="${amount}"]`)?.focus();
});

$("order-type").addEventListener("change", (event) => {
  saveOrderType(event.target.value);
  updateOrderForm();
});
$("table").addEventListener("change", updatePlaceOrder);
$("pickup-date").addEventListener("change", updateOrderForm);
$("pickup-date").addEventListener("blur", updateOrderForm);

$("place-order").addEventListener("click", openReview);
$("review-back").addEventListener("click", backToCart);
// Ô số điện thoại chỉ nhận chữ số, tối đa 10 số (maxlength trong index.html).
$("customer-phone").addEventListener("input", (event) => {
  const phone = event.target;
  if (/\D/.test(phone.value)) phone.value = phone.value.replace(/\D/g, "");
});
// Bỏ dấu cách, chấm, gạch trước khi dán, nếu không maxlength sẽ cắt mất số cuối.
$("customer-phone").addEventListener("paste", (event) => {
  event.preventDefault();
  const phone = event.target;
  const digits = event.clipboardData.getData("text").replace(/\D/g, "");
  phone.setRangeText(digits, phone.selectionStart, phone.selectionEnd, "end");
  phone.value = phone.value.slice(0, phone.maxLength);
  updateConfirmButton();
});
// Sự kiện input nổi lên form sau khi ô số điện thoại đã lọc bỏ ký tự lạ.
$("review-form").addEventListener("input", updateConfirmButton);
$("review-form").addEventListener("submit", (event) => {
  event.preventDefault();
  confirmOrder();
});
$("new-order").addEventListener("click", () => {
  saveLastOrder(null);
  resetShop();
  showView("shop");
});

// Trang mở lâu: bỏ dần các giờ đã qua.
setInterval(updateOrderForm, 15000);
document.addEventListener("visibilitychange", updateOrderForm);

$("order-type").querySelector(`[value="${loadOrderType()}"]`).checked = true;
renderMenu();
renderTables();
updateOrderForm();
renderCart();

const lastOrder = loadLastOrder();
if (lastOrder) showDone(lastOrder);
