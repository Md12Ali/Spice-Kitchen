// Spice Kitchen demo: renders the menu, manages the basket and builds a WhatsApp order message.

// Set to the restaurant's WhatsApp number in international format (digits only), e.g. 447700900000.
const WHATSAPP_NUMBER = "440000000000";

const grid = document.getElementById("menu-grid");
const basketList = document.getElementById("basket-items");
const basketTotal = document.getElementById("basket-total");
const cartCount = document.getElementById("cart-count");
const form = document.getElementById("order-form");
const formMessage = document.getElementById("form-message");
const fulfilment = document.getElementById("fulfilment");
const address = document.getElementById("address");

let basket = {}; // { itemId: quantity }

function formatPrice(value) {
  return value.toFixed(2);
}

function renderMenu(filter = "all") {
  grid.innerHTML = "";
  MENU.filter(item => filter === "all" || item.category === filter).forEach(item => {
    const card = document.createElement("article");
    card.className = "menu-card";
    card.innerHTML = `
      <div class="menu-info">
        <h3>${item.name} ${item.vegetarian ? '<span class="veg" title="Vegetarian">V</span>' : ""}</h3>
        <p>${item.description}</p>
      </div>
      <div class="menu-buy">
        <span class="price">£${formatPrice(item.price)}</span>
        <button class="btn primary small" data-add="${item.id}">Add</button>
      </div>`;
    grid.appendChild(card);
  });
}

function renderBasket() {
  basketList.innerHTML = "";
  let total = 0;
  let count = 0;

  Object.entries(basket).forEach(([id, qty]) => {
    const item = MENU.find(m => m.id === id);
    if (!item || qty <= 0) return;
    total += item.price * qty;
    count += qty;

    const li = document.createElement("li");
    li.innerHTML = `
      <span>${qty} × ${item.name}</span>
      <span>
        £${formatPrice(item.price * qty)}
        <button class="remove" data-remove="${id}" aria-label="Remove one ${item.name}">−</button>
      </span>`;
    basketList.appendChild(li);
  });

  if (count === 0) {
    basketList.innerHTML = '<li class="empty">Your basket is empty.</li>';
  }

  basketTotal.textContent = formatPrice(total);
  cartCount.textContent = count;
}

function addItem(id) {
  basket[id] = (basket[id] || 0) + 1;
  renderBasket();
}

function removeItem(id) {
  if (!basket[id]) return;
  basket[id] -= 1;
  if (basket[id] <= 0) delete basket[id];
  renderBasket();
}

function basketSummary() {
  return Object.entries(basket)
    .map(([id, qty]) => {
      const item = MENU.find(m => m.id === id);
      return item ? `${qty} x ${item.name}` : null;
    })
    .filter(Boolean)
    .join(", ");
}

function basketTotalValue() {
  return Object.entries(basket).reduce((sum, [id, qty]) => {
    const item = MENU.find(m => m.id === id);
    return sum + (item ? item.price * qty : 0);
  }, 0);
}

// Event delegation for Add / Remove buttons and category filters.
document.addEventListener("click", event => {
  const add = event.target.closest("[data-add]");
  if (add) return addItem(add.dataset.add);

  const remove = event.target.closest("[data-remove]");
  if (remove) return removeItem(remove.dataset.remove);

  const filter = event.target.closest(".filter");
  if (filter) {
    document.querySelectorAll(".filter").forEach(b => b.classList.remove("active"));
    filter.classList.add("active");
    renderMenu(filter.dataset.filter);
  }
});

// Show or hide the address field depending on collection or delivery.
function syncAddressField() {
  const isDelivery = fulfilment.value === "Delivery";
  address.required = isDelivery;
  address.parentElement.style.display = isDelivery ? "" : "none";
}
fulfilment.addEventListener("change", syncAddressField);

form.addEventListener("submit", event => {
  event.preventDefault();
  formMessage.textContent = "";

  if (Object.keys(basket).length === 0) {
    formMessage.textContent = "Please add at least one item to your basket.";
    return;
  }

  const data = new FormData(form);
  const lines = [
    "New order (demo) - Spice Kitchen",
    `Name: ${data.get("name")}`,
    `Phone: ${data.get("phone")}`,
    `Type: ${data.get("fulfilment")}`,
    data.get("fulfilment") === "Delivery" ? `Address: ${data.get("address")}` : null,
    `Items: ${basketSummary()}`,
    `Total: £${formatPrice(basketTotalValue())}`,
    data.get("notes") ? `Notes: ${data.get("notes")}` : null
  ].filter(Boolean);

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
  window.open(url, "_blank", "noopener");
  formMessage.textContent = "Your order has been prepared in WhatsApp. Please send it to confirm.";
});

renderMenu();
renderBasket();
syncAddressField();
