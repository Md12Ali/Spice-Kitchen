// Progressive enhancements for Spice Kitchen. Loaded after script.js, and it never
// changes the ordering or pricing logic there. Each part degrades safely if it fails.
(function () {
  "use strict";

  // menu.js declares MENU with const, so it is reachable by name but not via window.
  function menuItems() {
    return typeof MENU !== "undefined" ? MENU : [];
  }

  // ---------- Dish artwork (one glyph per menu item) ----------
  const DISH_ICONS = {
    s1: "🥟", s2: "🍗", s3: "🧅",
    m1: "🍛", m2: "🍖", m3: "🧈", m4: "🥘",
    d1: "🍡", d2: "🍨"
  };

  function decorateCards(root) {
    root.querySelectorAll(".menu-card:not([data-decorated])").forEach(card => {
      const button = card.querySelector("[data-add]");
      if (!button) return;
      const id = button.dataset.add;
      const item = menuItems().find(m => m.id === id);
      const art = document.createElement("div");
      art.className = `dish-art cat-${item ? item.category : "mains"}`;
      art.setAttribute("aria-hidden", "true");
      art.textContent = DISH_ICONS[id] || "🍽️";
      card.prepend(art);
      card.dataset.decorated = "true";
    });
  }

  const menuGrid = document.getElementById("menu-grid");
  if (menuGrid) {
    decorateCards(menuGrid);
    new MutationObserver(() => decorateCards(menuGrid))
      .observe(menuGrid, { childList: true });
  }

  // ---------- Toast when an item is added ----------
  const toast = document.getElementById("toast");
  let toastTimer;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  document.addEventListener("click", event => {
    const add = event.target.closest("[data-add]");
    if (!add) return;
    const item = menuItems().find(m => m.id === add.dataset.add);
    if (item) showToast(`Added ${item.name} to your basket`);
  });

  // ---------- Sticky basket bar on small screens ----------
  const mobileCart = document.getElementById("mobile-cart");
  const cartCount = document.getElementById("cart-count");
  const basketTotal = document.getElementById("basket-total");

  function syncMobileCart() {
    if (!mobileCart || !cartCount || !basketTotal) return;
    const count = Number(cartCount.textContent) || 0;
    mobileCart.hidden = count === 0;
    document.getElementById("mobile-count").textContent = count;
    document.getElementById("mobile-total").textContent = basketTotal.textContent;
  }

  // script.js updates the basket on click, so read the DOM once the click has been handled.
  document.addEventListener("click", () => setTimeout(syncMobileCart, 0));
  syncMobileCart();

  // ---------- "Open now" indicator (London time) ----------
  // Hours from the contact section: [openMinutes, closeMinutes] per weekday, Sunday = 0.
  const HOURS = {
    Sun: [16 * 60, 22 * 60 + 30],
    Mon: [17 * 60, 23 * 60],
    Tue: [17 * 60, 23 * 60],
    Wed: [17 * 60, 23 * 60],
    Thu: [17 * 60, 23 * 60],
    Fri: [17 * 60, 24 * 60],
    Sat: [17 * 60, 24 * 60]
  };

  function londonNow() {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(new Date());
    const get = type => parts.find(p => p.type === type)?.value;
    return {
      day: get("weekday"),
      minutes: Number(get("hour")) * 60 + Number(get("minute"))
    };
  }

  function updateOpenStatus() {
    const status = document.getElementById("open-status");
    if (!status) return;
    const { day, minutes } = londonNow();
    const [open, close] = HOURS[day] || [0, 0];
    const isOpen = minutes >= open && minutes < close;

    const fmt = m => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    status.className = `open-status ${isOpen ? "is-open" : "is-closed"}`;
    if (isOpen) {
      status.textContent = `● Open now · closes at ${fmt(close)}`;
    } else if (minutes < open) {
      status.textContent = `● Closed right now · opens today at ${fmt(open)}`;
    } else {
      status.textContent = `● Closed right now · opens again tomorrow at ${fmt(open)}`;
    }
  }
  updateOpenStatus();
  setInterval(updateOpenStatus, 60 * 1000);
})();
