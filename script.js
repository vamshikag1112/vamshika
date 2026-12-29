/* ==========================================================================
   ATELIER ROSÉ — VANILLA JAVASCRIPT APPLICATION
   Clean, modular, beginner-friendly architecture with LocalStorage persistence
   and pluggable adapters for Firebase / Supabase (bookings) & Razorpay / Stripe.
   ========================================================================== */

"use strict";

/* --------------------------------------------------------------------------
   1. CONFIGURATION & FUTURE BACKEND ADAPTER PLACEHOLDERS
   -------------------------------------------------------------------------- */
const APP_CONFIG = {
  currencySymbol: "₹",
  freeShippingThreshold: 1999,
  standardShippingFee: 149,
  storageKeys: {
    cart: "atelier_rose_cart_v1",
    bookings: "atelier_rose_bookings_v1",
    newsletter: "atelier_rose_newsletter_v1",
  },
  // Replace with "firebase" or "supabase" when live backend is connected.
  bookingBackendMode: "local-demo",
};

/**
 * Future Booking Backend Adapter (Firebase Firestore / Supabase)
 * --------------------------------------------------------------------------
 * To make appointment availability synchronized across multiple customers:
 *  - Implement fetchBookedSlots(dateStr), createBooking(record), and
 *    cancelBooking(referenceId) using Supabase JS or Firebase Firestore.
 *  - Keep the UI calling BookingRepository.* so no DOM code needs rewriting.
 */
const BookingRepository = {
  // Demo pre-booked slots keyed deterministically by weekday so the UI shows
  // realistic open vs. reserved states without claiming live salon sync.
  demoReservedByDay: {
    2: ["11:00 AM", "03:30 PM"], // Tuesday
    3: ["12:30 PM", "05:00 PM"], // Wednesday
    4: ["11:00 AM", "02:00 PM"], // Thursday
    5: ["02:00 PM", "05:00 PM", "06:30 PM"], // Friday
    6: ["11:00 AM", "12:30 PM", "03:30 PM"], // Saturday
    0: ["12:30 PM", "03:30 PM"], // Sunday
  },

  getAllLocalBookings() {
    try {
      return JSON.parse(localStorage.getItem(APP_CONFIG.storageKeys.bookings)) || [];
    } catch {
      return [];
    }
  },

  saveLocalBookings(bookings) {
    localStorage.setItem(APP_CONFIG.storageKeys.bookings, JSON.stringify(bookings));
  },

  getReservedSlotsForDate(dateStr) {
    if (!dateStr) return [];
    const dayOfWeek = new Date(dateStr + "T00:00:00").getDay();
    const demoSlots = this.demoReservedByDay[dayOfWeek] || [];
    const userBookedSlots = this.getAllLocalBookings()
      .filter((b) => b.date === dateStr && b.status === "Local Demo Preview")
      .map((b) => b.timeSlot);
    return Array.from(new Set([...demoSlots, ...userBookedSlots]));
  },

  createBooking(bookingData) {
    const bookings = this.getAllLocalBookings();
    bookings.unshift(bookingData);
    this.saveLocalBookings(bookings);
    return bookingData;
  },

  cancelBooking(referenceId) {
    const bookings = this.getAllLocalBookings().filter((b) => b.reference !== referenceId);
    this.saveLocalBookings(bookings);
    return bookings;
  },
};

/**
 * Future Payment Gateway Adapter (Razorpay / Stripe)
 * --------------------------------------------------------------------------
 * Replace initiatePayment(orderPayload) with a server-created Razorpay Order ID
 * or Stripe Checkout Session once the backend is connected.
 */
const PaymentGatewayAdapter = {
  async processDemoOrder(orderPayload) {
    return {
      success: true,
      mode: "demo",
      orderReference: `ORD-AR-${Math.floor(1000 + Math.random() * 9000)}`,
      recordedAt: new Date().toISOString(),
      payload: orderPayload,
    };
  },
};

/* --------------------------------------------------------------------------
   2. CATALOG & STUDIO DATA
   -------------------------------------------------------------------------- */
const CATEGORIES = [
  "All",
  "Press-on Nails",
  "Handmade Nail Sets",
  "Bridal Nails",
  "French Tip Nails",
  "Chrome Nails",
  "Minimalist Nails",
  "Custom Nail Designs",
];

const PRODUCTS = [
  {
    id: "ar-01",
    name: "Petal Micro French",
    price: 1299,
    primaryCategory: "French Tip Nails",
    categories: ["French Tip Nails", "Press-on Nails", "Minimalist Nails"],
    badge: "Best Seller",
    bestseller: true,
    image: "images/prod-french-blush.jpg",
    description:
      "Sheer milky blush-pink almond tips finished with whisper-thin pearl white micro French edges and glass-like builder gel shine.",
    designs: ["Almond Medium", "Almond Short", "Coffin Medium"],
  },
  {
    id: "ar-02",
    name: "Glazed Pearl Veil",
    price: 1499,
    primaryCategory: "Chrome Nails",
    categories: ["Chrome Nails", "Press-on Nails", "Minimalist Nails"],
    badge: "Best Seller",
    bestseller: true,
    image: "images/prod-chrome-pearl.jpg",
    description:
      "Our iconic iridescent glazed chrome over warm translucent nude. Catches candlelight with an ethereal rose-champagne shimmer.",
    designs: ["Pearl Almond", "Short Oval", "Ballerina"],
  },
  {
    id: "ar-03",
    name: "Ivory Lace Couture",
    price: 2499,
    primaryCategory: "Bridal Nails",
    categories: ["Bridal Nails", "Handmade Nail Sets", "Custom Nail Designs"],
    badge: "Bridal Edit",
    bestseller: true,
    image: "images/prod-bridal-lace.jpg",
    description:
      "Hand-sculpted 3D ivory lace blooms, micro freshwater pearl clusters, and delicate rose-gold leaf accents tailored for wedding portraits.",
    designs: ["Coffin Long", "Almond Medium", "Ivory Satin"],
  },
  {
    id: "ar-04",
    name: "Sheer Cashmere Nude",
    price: 1099,
    primaryCategory: "Minimalist Nails",
    categories: ["Minimalist Nails", "Press-on Nails"],
    badge: "Best Seller",
    bestseller: true,
    image: "images/prod-minimalist-nude.jpg",
    description:
      "Quiet-luxury short squoval nails bathed in creamy neutral nude with a single rose-gold filament line accent on the ring finger.",
    designs: ["Squoval Short", "Round Short", "Rose Gold Accent"],
  },
  {
    id: "ar-05",
    name: "Rosé Velvet Aura",
    price: 1899,
    primaryCategory: "Custom Nail Designs",
    categories: ["Custom Nail Designs", "Handmade Nail Sets", "Chrome Nails"],
    badge: "Limited Drop",
    bestseller: false,
    image: "images/prod-custom-velvet.jpg",
    description:
      "Plush magnetic cat-eye velvet finish in dusty blush pink, highlighted with hand-placed 24k-tone rose gold foil flecks.",
    designs: ["Velvet Almond", "Velvet Oval", "With Foil Flecks"],
  },
  {
    id: "ar-06",
    name: "Champagne Ribbon Swirl",
    price: 1699,
    primaryCategory: "Handmade Nail Sets",
    categories: ["Handmade Nail Sets", "Custom Nail Designs", "Press-on Nails"],
    badge: "Hand-Painted",
    bestseller: false,
    image: "images/prod-handmade-swirl.jpg",
    description:
      "Sheer blush jelly base traced with sculpted rose-gold chrome ribbons and pinpoint champagne crystals for evening glamour.",
    designs: ["Almond Medium", "Stiletto Short", "Crystal Edit"],
  },
  {
    id: "ar-07",
    name: "Ballet Ombre Press-Ons",
    price: 1199,
    primaryCategory: "Press-on Nails",
    categories: ["Press-on Nails", "French Tip Nails", "Minimalist Nails"],
    badge: "Everyday Luxe",
    bestseller: false,
    image: "images/prod-presson-ombre.jpg",
    description:
      "Seamless airbrushed baby-boomer gradient melting from petal rose nude at the cuticle into a cloud-soft milky white tip.",
    designs: ["Almond Medium", "Short Almond", "Square Medium"],
  },
  {
    id: "ar-08",
    name: "Silk Bow Coquette",
    price: 1999,
    primaryCategory: "Custom Nail Designs",
    categories: ["Custom Nail Designs", "Handmade Nail Sets", "Bridal Nails"],
    badge: "Trending",
    bestseller: false,
    image: "images/prod-custom-coquette.jpg",
    description:
      "Glossy ballet-slipper pink set embellished with sculpted 3D pearl bows and dainty micro-beads for soft romantic styling.",
    designs: ["Ballet Almond", "Short Oval", "Dual Bow Set"],
  },
  {
    id: "ar-09",
    name: "Blush Whisper Hearts",
    price: 1149,
    primaryCategory: "Minimalist Nails",
    categories: ["Minimalist Nails", "Press-on Nails", "Handmade Nail Sets"],
    badge: "Sweet Edit",
    bestseller: false,
    image: "images/prod-minimalist-heart.jpg",
    description:
      "Delicate short milky-white nails featuring one minimalist blush metallic heart emblem on each ring finger.",
    designs: ["Short Round", "Short Squoval", "Heart Duo"],
  },
];

const SERVICES = [
  { id: "basic-art", name: "Basic Nail Art", duration: "45 mins", price: 999 },
  { id: "premium-art", name: "Premium Nail Art", duration: "75 mins", price: 1899 },
  { id: "gel-extensions", name: "Gel Nail Extensions", duration: "90 mins", price: 2499 },
  { id: "custom-presson", name: "Custom Press-On Nail Design", duration: "60 mins", price: 1799 },
  { id: "bridal-art", name: "Bridal Nail Art", duration: "120 mins", price: 3999 },
  { id: "consultation", name: "Nail Consultation", duration: "25 mins", price: 399 },
];

const TIME_SLOTS = [
  "11:00 AM",
  "12:30 PM",
  "02:00 PM",
  "03:30 PM",
  "05:00 PM",
  "06:30 PM",
];

const GALLERY_ITEMS = [
  { img: "images/gallery-french-oval.jpg", caption: "Short oval micro French on warm travertine." },
  { img: "images/prod-chrome-pearl.jpg", caption: "Morning light on our Glazed Pearl Veil set." },
  { img: "images/prod-custom-coquette.jpg", caption: "Sculpted 3D bows for a soft coquette bridal shower." },
  { img: "images/prod-custom-velvet.jpg", caption: "Magnetic rose velvet depth with rose gold leaf." },
  { img: "images/gallery-pearl-silk.jpg", caption: "Sheer blush pearl glaze resting on sunlit silk." },
  { img: "images/prod-bridal-lace.jpg", caption: "Ivory lace couture crafted for golden hour vows." },
];

/* --------------------------------------------------------------------------
   3. APPLICATION STATE
   -------------------------------------------------------------------------- */
const state = {
  activeCategory: "All",
  searchQuery: "",
  sortBy: "featured",
  selectedDesigns: {}, // { [productId]: designName }
  selectedSlot: "",
  latestBookingRef: null,
  cart: loadCart(),
};

/* --------------------------------------------------------------------------
   4. UTILITY HELPERS
   -------------------------------------------------------------------------- */
function formatINR(amount) {
  return `${APP_CONFIG.currencySymbol}${Number(amount).toLocaleString("en-IN")}`;
}

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(APP_CONFIG.storageKeys.cart)) || [];
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem(APP_CONFIG.storageKeys.cart, JSON.stringify(state.cart));
}

function showToast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("fade-out");
    setTimeout(() => toast.remove(), 260);
  }, 3200);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

function isValidPhone(phone) {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 13;
}

function setFieldError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const error = document.getElementById(errorId);
  if (input) input.classList.toggle("invalid", Boolean(message));
  if (error) error.textContent = message;
}

/* --------------------------------------------------------------------------
   5. RENDERING: PRODUCT CARDS, FILTERS, BESTSELLERS & GALLERY
   -------------------------------------------------------------------------- */
function createProductCardHTML(product) {
  const activeDesign = state.selectedDesigns[product.id] || product.designs[0];
  const pillsHTML = product.designs
    .map(
      (design) => `
      <button
        type="button"
        class="design-pill ${design === activeDesign ? "active" : ""}"
        data-select-design="${product.id}"
        data-design="${design}"
        aria-pressed="${design === activeDesign}"
      >${design}</button>`
    )
    .join("");

  return `
    <article class="product-card" data-product-id="${product.id}">
      <div class="product-media">
        <img src="${product.image}" alt="${product.name}" loading="lazy" />
        <span class="product-badge">${product.badge}</span>
        <button type="button" class="quick-view-trigger" data-quick-view="${product.id}">Quick View</button>
      </div>
      <div class="product-body">
        <span class="product-category">${product.primaryCategory}</span>
        <h3 class="product-title">${product.name}</h3>
        <p class="product-desc">${product.description}</p>
        <div class="design-pills" aria-label="Available designs for ${product.name}">
          ${pillsHTML}
        </div>
        <div class="product-footer">
          <span class="product-price">${formatINR(product.price)}</span>
          <div class="product-actions">
            <button type="button" class="btn-card-qv" data-quick-view="${product.id}" aria-label="Quick view ${product.name}" title="Quick View">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            </button>
            <button type="button" class="btn btn-primary btn-sm" data-add-to-cart="${product.id}">Add to Cart</button>
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderCategoryFilters() {
  const container = document.getElementById("categoryFilters");
  if (!container) return;

  container.innerHTML = CATEGORIES.map(
    (category) => `
      <button
        type="button"
        role="tab"
        aria-selected="${state.activeCategory === category}"
        class="filter-chip ${state.activeCategory === category ? "active" : ""}"
        data-category="${category}"
      >${category}</button>
    `
  ).join("");
}

function renderBestsellers() {
  const grid = document.getElementById("bestsellersGrid");
  if (!grid) return;
  const bestsellers = PRODUCTS.filter((p) => p.bestseller);
  grid.innerHTML = bestsellers.map(createProductCardHTML).join("");
}

function getFilteredProducts() {
  const q = state.searchQuery.trim().toLowerCase();

  let list = PRODUCTS.filter((product) => {
    const matchesCat =
      state.activeCategory === "All" || product.categories.includes(state.activeCategory);
    const matchesQuery =
      !q ||
      product.name.toLowerCase().includes(q) ||
      product.description.toLowerCase().includes(q) ||
      product.primaryCategory.toLowerCase().includes(q) ||
      product.designs.some((d) => d.toLowerCase().includes(q));
    return matchesCat && matchesQuery;
  });

  if (state.sortBy === "price-asc") {
    list = [...list].sort((a, b) => a.price - b.price);
  } else if (state.sortBy === "price-desc") {
    list = [...list].sort((a, b) => b.price - a.price);
  } else if (state.sortBy === "name-asc") {
    list = [...list].sort((a, b) => a.name.localeCompare(b.name));
  }

  return list;
}

function renderShopProducts() {
  const grid = document.getElementById("shopGrid");
  const countEl = document.getElementById("resultsCount");
  const emptyState = document.getElementById("emptyProductsState");
  if (!grid) return;

  const filtered = getFilteredProducts();
  if (countEl) {
    const label = filtered.length === 1 ? "luxury set" : "luxury sets";
    const suffix = state.activeCategory !== "All" ? ` in ${state.activeCategory}` : "";
    countEl.textContent = `Showing ${filtered.length} ${label}${suffix}`;
  }

  if (filtered.length === 0) {
    grid.innerHTML = "";
    if (emptyState) emptyState.hidden = false;
  } else {
    if (emptyState) emptyState.hidden = true;
    grid.innerHTML = filtered.map(createProductCardHTML).join("");
  }
}

function renderGallery() {
  const grid = document.getElementById("galleryGrid");
  if (!grid) return;

  grid.innerHTML = GALLERY_ITEMS.map(
    (item, idx) => `
      <button type="button" class="gallery-tile reveal" data-gallery-idx="${idx}" aria-label="View gallery photo: ${item.caption}">
        <img src="${item.img}" alt="${item.caption}" loading="lazy" />
        <div class="gallery-overlay">
          <span>${item.caption}</span>
        </div>
      </button>
    `
  ).join("");
}

function applyCategoryAndScroll(category) {
  state.activeCategory = category;
  renderCategoryFilters();
  renderShopProducts();
  const shopSection = document.getElementById("shop");
  if (shopSection) {
    shopSection.scrollIntoView({ behavior: "smooth" });
  }
}

/* --------------------------------------------------------------------------
   6. SHOPPING CART LOGIC & PERSISTENCE
   -------------------------------------------------------------------------- */
function getCartMetrics() {
  const itemCount = state.cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shipping =
    subtotal === 0
      ? 0
      : subtotal >= APP_CONFIG.freeShippingThreshold
      ? 0
      : APP_CONFIG.standardShippingFee;
  const total = subtotal + shipping;
  return { itemCount, subtotal, shipping, total };
}

function addToCart(productId, chosenDesign = null, qty = 1) {
  const product = PRODUCTS.find((p) => p.id === productId);
  if (!product) return;

  const design = chosenDesign || state.selectedDesigns[product.id] || product.designs[0];
  const cartKey = `${product.id}__${design}`;
  const existing = state.cart.find((item) => item.key === cartKey);

  if (existing) {
    existing.qty += qty;
  } else {
    state.cart.push({
      key: cartKey,
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      design,
      qty,
    });
  }

  saveCart();
  renderCart();

  // Animate cart badge
  const badge = document.getElementById("cartBadge");
  if (badge) {
    badge.classList.remove("bump");
    void badge.offsetWidth; // trigger reflow for replay
    badge.classList.add("bump");
  }

  showToast(`Added "${product.name}" (${design}) to your bag.`, "success");
}

function updateCartQty(cartKey, delta) {
  const item = state.cart.find((i) => i.key === cartKey);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    state.cart = state.cart.filter((i) => i.key !== cartKey);
    showToast(`Removed "${item.name}" from your bag.`, "info");
  }
  saveCart();
  renderCart();
}

function removeFromCart(cartKey) {
  const item = state.cart.find((i) => i.key === cartKey);
  state.cart = state.cart.filter((i) => i.key !== cartKey);
  saveCart();
  renderCart();
  if (item) {
    showToast(`Removed "${item.name}" from your bag.`, "info");
  }
}

function renderCart() {
  const { itemCount, subtotal, shipping, total } = getCartMetrics();

  // Header badge & drawer count
  const badge = document.getElementById("cartBadge");
  const drawerCount = document.getElementById("cartDrawerCount");
  if (badge) badge.textContent = itemCount;
  if (drawerCount) drawerCount.textContent = `${itemCount} ${itemCount === 1 ? "item" : "items"}`;

  // Free shipping progress bar
  const barText = document.getElementById("shippingBarText");
  const barFill = document.getElementById("shippingBarFill");
  const remaining = Math.max(0, APP_CONFIG.freeShippingThreshold - subtotal);
  const progress = Math.min(100, (subtotal / APP_CONFIG.freeShippingThreshold) * 100);

  if (barText && barFill) {
    if (subtotal === 0) {
      barText.textContent = `Complimentary express shipping on orders over ${formatINR(APP_CONFIG.freeShippingThreshold)}`;
    } else if (remaining > 0) {
      barText.textContent = `Add ${formatINR(remaining)} more for complimentary express shipping`;
    } else {
      barText.textContent = "Unlocked! You enjoy complimentary express shipping";
    }
    barFill.style.width = `${progress}%`;
  }

  // Cart items list
  const body = document.getElementById("cartItemsContainer");
  const footer = document.getElementById("cartDrawerFooter");
  if (body) {
    if (state.cart.length === 0) {
      body.innerHTML = `
        <div class="cart-empty">
          <p class="cart-empty-icon" aria-hidden="true">✧</p>
          <h3>Your bag is softly empty</h3>
          <p>Explore our handmade press-on collections to add your signature set.</p>
        </div>
      `;
      if (footer) footer.hidden = true;
    } else {
      if (footer) footer.hidden = false;
      body.innerHTML = state.cart
        .map(
          (item) => `
          <div class="cart-item">
            <img src="${item.image}" alt="${item.name}" />
            <div>
              <h4 class="cart-item-title">${item.name}</h4>
              <p class="cart-item-meta">${item.design} · ${formatINR(item.price)} each</p>
              <div class="cart-item-bottom">
                <div class="qty-control" aria-label="Quantity for ${item.name}">
                  <button type="button" class="qty-btn" data-qty-minus="${item.key}" aria-label="Decrease quantity">−</button>
                  <span class="qty-value">${item.qty}</span>
                  <button type="button" class="qty-btn" data-qty-plus="${item.key}" aria-label="Increase quantity">+</button>
                </div>
                <span class="cart-item-price">${formatINR(item.price * item.qty)}</span>
              </div>
              <button type="button" class="cart-remove-btn" data-remove-cart="${item.key}">Remove</button>
            </div>
          </div>
        `
        )
        .join("");
    }
  }

  // Totals
  const subtotalEl = document.getElementById("cartSubtotal");
  const shippingEl = document.getElementById("cartShipping");
  const totalEl = document.getElementById("cartTotal");
  if (subtotalEl) subtotalEl.textContent = formatINR(subtotal);
  if (shippingEl) shippingEl.textContent = shipping === 0 && subtotal > 0 ? "Free" : formatINR(shipping);
  if (totalEl) totalEl.textContent = formatINR(total);
}

function toggleCartDrawer(open) {
  const drawer = document.getElementById("cartDrawer");
  const overlay = document.getElementById("drawerOverlay");
  const trigger = document.getElementById("openCartBtn");
  if (!drawer || !overlay) return;

  drawer.classList.toggle("open", open);
  drawer.setAttribute("aria-hidden", String(!open));
  overlay.hidden = !open;
  if (trigger) trigger.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("no-scroll", open);
}

/* --------------------------------------------------------------------------
   7. MODALS: QUICK VIEW, CHECKOUT & GALLERY LIGHTBOX
   -------------------------------------------------------------------------- */
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.hidden = false;
  document.body.classList.add("no-scroll");
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.hidden = true;

  // Only unlock scroll if no other modal/drawer is open
  const anyModalOpen = Array.from(document.querySelectorAll(".modal-backdrop")).some((m) => !m.hidden);
  const cartOpen = document.getElementById("cartDrawer")?.classList.contains("open");
  if (!anyModalOpen && !cartOpen) {
    document.body.classList.remove("no-scroll");
  }
}

function openQuickView(productId) {
  const product = PRODUCTS.find((p) => p.id === productId);
  const content = document.getElementById("qvContent");
  if (!product || !content) return;

  let chosenDesign = state.selectedDesigns[product.id] || product.designs[0];

  content.innerHTML = `
    <div class="qv-image-wrap">
      <img src="${product.image}" alt="${product.name}" />
    </div>
    <div class="qv-details">
      <span class="eyebrow">${product.primaryCategory}</span>
      <h2 id="qvTitle">${product.name}</h2>
      <p class="qv-price">${formatINR(product.price)}</p>
      <p class="qv-desc">${product.description}</p>

      <div class="qv-group">
        <span class="qv-group-label">Select Design / Shape</span>
        <div class="qv-pills" id="qvDesignPills">
          ${product.designs
            .map(
              (d) => `<button type="button" class="qv-pill ${d === chosenDesign ? "active" : ""}" data-qv-design="${d}">${d}</button>`
            )
            .join("")}
        </div>
      </div>

      <p class="qv-kit-list">
        <strong>Included inside the keepsake box:</strong> 24 salon-grade reusable tips, wood cuticle stick, dual-grit buffer, alcohol prep pad, jelly adhesive tabs &amp; precision brush-on glue.
      </p>

      <button type="button" class="btn btn-primary btn-block" id="qvAddBtn">Add to Bag — ${formatINR(product.price)}</button>
    </div>
  `;

  content.querySelectorAll("[data-qv-design]").forEach((btn) => {
    btn.addEventListener("click", () => {
      chosenDesign = btn.dataset.qvDesign;
      state.selectedDesigns[product.id] = chosenDesign;
      content.querySelectorAll("[data-qv-design]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  document.getElementById("qvAddBtn")?.addEventListener("click", () => {
    addToCart(product.id, chosenDesign, 1);
    closeModal("quickViewModal");
    renderBestsellers();
    renderShopProducts();
  });

  openModal("quickViewModal");
}

function openCheckoutModal() {
  if (state.cart.length === 0) {
    showToast("Your bag is empty. Add a nail set first!", "error");
    return;
  }

  toggleCartDrawer(false);
  document.getElementById("checkoutFormState").hidden = false;
  document.getElementById("orderSuccessState").hidden = true;

  const { subtotal, shipping, total } = getCartMetrics();
  const listEl = document.getElementById("checkoutItemsList");
  if (listEl) {
    listEl.innerHTML = state.cart
      .map(
        (item) => `
        <li>
          <span>${item.name} <small>(${item.design} × ${item.qty})</small></span>
          <strong>${formatINR(item.price * item.qty)}</strong>
        </li>
      `
      )
      .join("");
  }

  document.getElementById("coSubtotal").textContent = formatINR(subtotal);
  document.getElementById("coShipping").textContent = shipping === 0 ? "Free" : formatINR(shipping);
  document.getElementById("coTotal").textContent = formatINR(total);

  openModal("checkoutModal");
}

function openLightbox(index) {
  const item = GALLERY_ITEMS[index];
  if (!item) return;
  document.getElementById("lightboxImg").src = item.img;
  document.getElementById("lightboxImg").alt = item.caption;
  document.getElementById("lightboxTitle").textContent = item.caption;
  openModal("lightboxModal");
}

/* --------------------------------------------------------------------------
   8. APPOINTMENT BOOKING SYSTEM
   -------------------------------------------------------------------------- */
function initBookingSection() {
  // Populate services dropdown & sidebar menu
  const serviceSelect = document.getElementById("bookService");
  const serviceMenuList = document.getElementById("serviceMenuList");

  if (serviceSelect) {
    SERVICES.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = `${s.name} — ${formatINR(s.price)} (${s.duration})`;
      serviceSelect.appendChild(opt);
    });
  }

  if (serviceMenuList) {
    serviceMenuList.innerHTML = SERVICES.map(
      (s) => `
      <li>
        <div class="service-menu-info">
          <strong>${s.name}</strong>
          <span>${s.duration}</span>
        </div>
        <span class="service-menu-price">${formatINR(s.price)}</span>
      </li>
    `
    ).join("");
  }

  // Prevent past dates by setting min attribute to today (local date)
  const dateInput = document.getElementById("bookDate");
  if (dateInput) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    dateInput.min = `${yyyy}-${mm}-${dd}`;

    // Pre-select tomorrow (or Tuesday if tomorrow is Monday) for instant slot visibility
    const defaultDate = new Date(today);
    defaultDate.setDate(today.getDate() + 1);
    if (defaultDate.getDay() === 1) defaultDate.setDate(defaultDate.getDate() + 1);
    const dy = defaultDate.getFullYear();
    const dm = String(defaultDate.getMonth() + 1).padStart(2, "0");
    const dday = String(defaultDate.getDate()).padStart(2, "0");
    dateInput.value = `${dy}-${dm}-${dday}`;
    renderTimeSlots(dateInput.value);

    dateInput.addEventListener("change", () => {
      state.selectedSlot = "";
      setFieldError("bookDate", "errBookDate", "");
      renderTimeSlots(dateInput.value);
    });
  }

  // Update summary strip when service changes
  serviceSelect?.addEventListener("change", () => {
    const selected = SERVICES.find((s) => s.id === serviceSelect.value);
    const summaryBox = document.getElementById("selectedServiceSummary");
    if (!summaryBox) return;
    if (selected) {
      summaryBox.hidden = false;
      document.getElementById("summaryServiceName").textContent = selected.name;
      document.getElementById("summaryServiceDuration").textContent = selected.duration;
      document.getElementById("summaryServicePrice").textContent = formatINR(selected.price);
    } else {
      summaryBox.hidden = true;
    }
  });

  renderSavedBookings();
}

function renderTimeSlots(dateStr) {
  const grid = document.getElementById("timeSlotsGrid");
  if (!grid) return;

  if (!dateStr) {
    grid.innerHTML = `<p class="slots-placeholder">Select a date above to view time slots.</p>`;
    return;
  }

  const chosen = new Date(dateStr + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (chosen < today) {
    grid.innerHTML = `<p class="slots-placeholder">Past dates cannot be booked. Please pick today or a future date.</p>`;
    setFieldError("bookDate", "errBookDate", "Please select a future appointment date.");
    return;
  }

  if (chosen.getDay() === 1) {
    grid.innerHTML = `<p class="slots-placeholder">Atelier Rosé is closed on Mondays. Please select Tuesday – Sunday.</p>`;
    return;
  }

  const reserved = BookingRepository.getReservedSlotsForDate(dateStr);

  grid.innerHTML = TIME_SLOTS.map((slot) => {
    const isReserved = reserved.includes(slot);
    const isSelected = state.selectedSlot === slot;
    return `
      <button
        type="button"
        class="slot-btn ${isSelected ? "selected" : ""}"
        data-slot="${slot}"
        ${isReserved ? "disabled" : ""}
        aria-pressed="${isSelected}"
      >${slot}</button>
    `;
  }).join("");

  grid.querySelectorAll(".slot-btn:not(:disabled)").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedSlot = btn.dataset.slot;
      setFieldError("", "errBookSlot", "");
      grid.querySelectorAll(".slot-btn").forEach((b) => {
        b.classList.remove("selected");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("selected");
      btn.setAttribute("aria-pressed", "true");
    });
  });
}

function generateBookingReference() {
  const year = new Date().getFullYear();
  const code = Math.floor(1000 + Math.random() * 9000);
  return `AR-${year}-${code}`;
}

function formatReadableDate(dateStr) {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function handleBookingSubmit(e) {
  e.preventDefault();
  const name = document.getElementById("bookName").value.trim();
  const email = document.getElementById("bookEmail").value.trim();
  const phone = document.getElementById("bookPhone").value.trim();
  const serviceId = document.getElementById("bookService").value;
  const dateStr = document.getElementById("bookDate").value;
  const notes = document.getElementById("bookNotes").value.trim();

  let valid = true;

  if (name.length < 2) {
    setFieldError("bookName", "errBookName", "Please enter your full name.");
    valid = false;
  } else setFieldError("bookName", "errBookName", "");

  if (!isValidEmail(email)) {
    setFieldError("bookEmail", "errBookEmail", "Please enter a valid email address.");
    valid = false;
  } else setFieldError("bookEmail", "errBookEmail", "");

  if (!isValidPhone(phone)) {
    setFieldError("bookPhone", "errBookPhone", "Please enter a valid 10-digit phone number.");
    valid = false;
  } else setFieldError("bookPhone", "errBookPhone", "");

  if (!serviceId) {
    setFieldError("bookService", "errBookService", "Please select a nail service.");
    valid = false;
  } else setFieldError("bookService", "errBookService", "");

  const chosenDate = dateStr ? new Date(dateStr + "T00:00:00") : null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (!dateStr || chosenDate < today || chosenDate.getDay() === 1) {
    setFieldError("bookDate", "errBookDate", "Choose an upcoming date (Tuesday – Sunday).");
    valid = false;
  } else setFieldError("bookDate", "errBookDate", "");

  if (!state.selectedSlot) {
    setFieldError("", "errBookSlot", "Please select an available time slot.");
    valid = false;
  } else setFieldError("", "errBookSlot", "");

  if (!valid) {
    showToast("Please complete the highlighted booking fields.", "error");
    return;
  }

  const service = SERVICES.find((s) => s.id === serviceId);
  const booking = {
    reference: generateBookingReference(),
    name,
    email,
    phone,
    serviceName: service.name,
    duration: service.duration,
    price: service.price,
    date: dateStr,
    timeSlot: state.selectedSlot,
    notes: notes || "None",
    status: "Local Demo Preview",
  };

  BookingRepository.createBooking(booking);
  state.latestBookingRef = booking.reference;

  // Populate confirmation panel
  document.getElementById("confirmRefCode").textContent = booking.reference;
  document.getElementById("confirmDetailsList").innerHTML = `
    <div><dt>Guest</dt><dd>${booking.name}</dd></div>
    <div><dt>Service</dt><dd>${booking.serviceName}</dd></div>
    <div><dt>Date</dt><dd>${formatReadableDate(booking.date)}</dd></div>
    <div><dt>Time</dt><dd>${booking.timeSlot}</dd></div>
    <div><dt>Est. Total</dt><dd>${formatINR(booking.price)}</dd></div>
    <div><dt>Status</dt><dd>${booking.status}</dd></div>
  `;

  document.getElementById("bookingConfirmation").hidden = false;
  document.getElementById("bookingConfirmation").scrollIntoView({ behavior: "smooth", block: "center" });

  // Reset form fields while refreshing slots so the chosen slot shows reserved locally
  state.selectedSlot = "";
  renderTimeSlots(dateStr);
  renderSavedBookings();
  e.target.reset();
  document.getElementById("bookDate").value = dateStr;
  document.getElementById("selectedServiceSummary").hidden = true;

  showToast(`Demo booking ${booking.reference} saved locally.`, "success");
}

function renderSavedBookings() {
  const bookings = BookingRepository.getAllLocalBookings();
  const card = document.getElementById("myBookingsCard");
  const list = document.getElementById("savedBookingsList");
  const count = document.getElementById("savedBookingsCount");
  if (!card || !list || !count) return;

  if (bookings.length === 0) {
    card.hidden = true;
    return;
  }

  card.hidden = false;
  count.textContent = bookings.length;
  list.innerHTML = bookings
    .map(
      (b) => `
      <li>
        <div class="saved-booking-top">
          <strong>${b.serviceName}</strong>
          <span class="saved-ref">${b.reference}</span>
        </div>
        <p class="saved-booking-meta">${formatReadableDate(b.date)} · ${b.timeSlot} · ${b.name}</p>
        <button type="button" class="btn-link-danger" data-cancel-booking="${b.reference}">Cancel Appointment</button>
      </li>
    `
    )
    .join("");
}

function cancelBookingByRef(referenceId) {
  BookingRepository.cancelBooking(referenceId);
  if (state.latestBookingRef === referenceId) {
    document.getElementById("bookingConfirmation").hidden = true;
    state.latestBookingRef = null;
  }
  const currentDate = document.getElementById("bookDate")?.value;
  if (currentDate) renderTimeSlots(currentDate);
  renderSavedBookings();
  showToast(`Appointment ${referenceId} cancelled.`, "info");
}

/* --------------------------------------------------------------------------
   9. CHECKOUT, NEWSLETTER & CONTACT FORMS
   -------------------------------------------------------------------------- */
async function handleCheckoutSubmit(e) {
  e.preventDefault();

  const name = document.getElementById("coName").value.trim();
  const email = document.getElementById("coEmail").value.trim();
  const phone = document.getElementById("coPhone").value.trim();
  const pin = document.getElementById("coPin").value.trim();
  const address = document.getElementById("coAddress").value.trim();
  const city = document.getElementById("coCity").value.trim();
  const stateName = document.getElementById("coState").value.trim();
  const paymentMethod =
    document.querySelector('input[name="paymentMethod"]:checked')?.value || "UPI (Gateway Placeholder)";

  let valid = true;
  if (name.length < 2) { setFieldError("coName", "errCoName", "Enter your full name."); valid = false; } else setFieldError("coName", "errCoName", "");
  if (!isValidEmail(email)) { setFieldError("coEmail", "errCoEmail", "Enter a valid email."); valid = false; } else setFieldError("coEmail", "errCoEmail", "");
  if (!isValidPhone(phone)) { setFieldError("coPhone", "errCoPhone", "Enter a valid phone number."); valid = false; } else setFieldError("coPhone", "errCoPhone", "");
  if (!/^\d{6}$/.test(pin)) { setFieldError("coPin", "errCoPin", "Enter a 6-digit PIN code."); valid = false; } else setFieldError("coPin", "errCoPin", "");
  if (address.length < 6) { setFieldError("coAddress", "errCoAddress", "Enter your delivery address."); valid = false; } else setFieldError("coAddress", "errCoAddress", "");
  if (city.length < 2) { setFieldError("coCity", "errCoCity", "Enter city."); valid = false; } else setFieldError("coCity", "errCoCity", "");
  if (stateName.length < 2) { setFieldError("coState", "errCoState", "Enter state."); valid = false; } else setFieldError("coState", "errCoState", "");

  if (!valid) {
    showToast("Please check your delivery details.", "error");
    return;
  }

  const metrics = getCartMetrics();
  const result = await PaymentGatewayAdapter.processDemoOrder({
    customer: { name, email, phone, address, city, state: stateName, pin },
    items: state.cart,
    totals: metrics,
    paymentMethod,
  });

  if (result.success) {
    document.getElementById("orderRefCode").textContent = result.orderReference;
    document.getElementById("orderSuccessSummary").textContent =
      `Thank you, ${name}. Your demo order of ${metrics.itemCount} item(s) totaling ${formatINR(metrics.total)} via ${paymentMethod} has been prepared for ${city}.`;
    document.getElementById("checkoutFormState").hidden = true;
    document.getElementById("orderSuccessState").hidden = false;

    state.cart = [];
    saveCart();
    renderCart();
    e.target.reset();
    showToast(`Demo order ${result.orderReference} placed!`, "success");
  }
}

function handleNewsletterSubmit(e) {
  e.preventDefault();
  const input = document.getElementById("newsletterEmail");
  const msg = document.getElementById("newsletterMessage");
  const email = input.value.trim();

  if (!isValidEmail(email)) {
    msg.textContent = "Please enter a valid email address to subscribe.";
    showToast("Please enter a valid email address.", "error");
    return;
  }

  try {
    const saved = JSON.parse(localStorage.getItem(APP_CONFIG.storageKeys.newsletter)) || [];
    if (!saved.includes(email)) saved.push(email);
    localStorage.setItem(APP_CONFIG.storageKeys.newsletter, JSON.stringify(saved));
  } catch {
    // ignore storage errors
  }

  msg.textContent = "Welcome to The Rosé Edit! Use code ROSE10 on your future order preview.";
  input.value = "";
  showToast("Subscribed to Atelier Rosé newsletter!", "success");
}

function handleContactSubmit(e) {
  e.preventDefault();
  const name = document.getElementById("contactName").value.trim();
  const email = document.getElementById("contactEmail").value.trim();
  const message = document.getElementById("contactMessage").value.trim();

  let valid = true;
  if (name.length < 2) { setFieldError("contactName", "errContactName", "Please enter your name."); valid = false; } else setFieldError("contactName", "errContactName", "");
  if (!isValidEmail(email)) { setFieldError("contactEmail", "errContactEmail", "Please enter a valid email."); valid = false; } else setFieldError("contactEmail", "errContactEmail", "");
  if (message.length < 10) { setFieldError("contactMessage", "errContactMessage", "Please share a brief message (10+ characters)."); valid = false; } else setFieldError("contactMessage", "errContactMessage", "");

  if (!valid) {
    showToast("Please complete the required contact fields.", "error");
    return;
  }

  e.target.reset();
  showToast(`Thank you, ${name}! Your message has been recorded (demo mode).`, "success");
}

/* --------------------------------------------------------------------------
   10. SCROLL ANIMATIONS, NAVIGATION & EVENT DELEGATION
   -------------------------------------------------------------------------- */
function initScrollReveal() {
  const elements = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    elements.forEach((el) => el.classList.add("visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
  );

  elements.forEach((el) => observer.observe(el));
}

function initHeaderEffects() {
  const header = document.getElementById("siteHeader");
  const navLinks = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll("main section[id]");

  window.addEventListener(
    "scroll",
    () => {
      header?.classList.toggle("scrolled", window.scrollY > 24);

      const scrollPos = window.scrollY + 140;
      sections.forEach((section) => {
        const top = section.offsetTop;
        const height = section.offsetHeight;
        const id = section.getAttribute("id");
        if (scrollPos >= top && scrollPos < top + height) {
          navLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
          });
        }
      });
    },
    { passive: true }
  );
}

function bindEvents() {
  // Mobile navigation toggle
  const mobileBtn = document.getElementById("mobileMenuBtn");
  const primaryNav = document.getElementById("primaryNav");
  mobileBtn?.addEventListener("click", () => {
    const isOpen = primaryNav.classList.toggle("open");
    mobileBtn.classList.toggle("open", isOpen);
    mobileBtn.setAttribute("aria-expanded", String(isOpen));
  });

  // Close mobile nav on link click
  primaryNav?.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      primaryNav.classList.remove("open");
      mobileBtn?.classList.remove("open");
      mobileBtn?.setAttribute("aria-expanded", "false");
    });
  });

  // Search shortcut button in header
  document.getElementById("searchJumpBtn")?.addEventListener("click", () => {
    document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => document.getElementById("productSearch")?.focus(), 450);
  });

  // Cart drawer open/close
  document.getElementById("openCartBtn")?.addEventListener("click", () => toggleCartDrawer(true));
  document.getElementById("closeCartBtn")?.addEventListener("click", () => toggleCartDrawer(false));
  document.getElementById("continueShoppingBtn")?.addEventListener("click", () => toggleCartDrawer(false));
  document.getElementById("drawerOverlay")?.addEventListener("click", () => toggleCartDrawer(false));
  document.getElementById("openCheckoutBtn")?.addEventListener("click", openCheckoutModal);

  // Shop search & sort
  const searchInput = document.getElementById("productSearch");
  const clearSearchBtn = document.getElementById("clearSearchBtn");
  searchInput?.addEventListener("input", () => {
    state.searchQuery = searchInput.value;
    if (clearSearchBtn) clearSearchBtn.hidden = !state.searchQuery;
    renderShopProducts();
  });

  clearSearchBtn?.addEventListener("click", () => {
    state.searchQuery = "";
    searchInput.value = "";
    clearSearchBtn.hidden = true;
    renderShopProducts();
    searchInput.focus();
  });

  document.getElementById("productSort")?.addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    renderShopProducts();
  });

  document.getElementById("resetFiltersBtn")?.addEventListener("click", () => {
    state.activeCategory = "All";
    state.searchQuery = "";
    state.sortBy = "featured";
    if (searchInput) searchInput.value = "";
    if (clearSearchBtn) clearSearchBtn.hidden = true;
    const sortEl = document.getElementById("productSort");
    if (sortEl) sortEl.value = "featured";
    renderCategoryFilters();
    renderShopProducts();
  });

  // Forms
  document.getElementById("bookingForm")?.addEventListener("submit", handleBookingSubmit);
  document.getElementById("checkoutForm")?.addEventListener("submit", handleCheckoutSubmit);
  document.getElementById("newsletterForm")?.addEventListener("submit", handleNewsletterSubmit);
  document.getElementById("contactForm")?.addEventListener("submit", handleContactSubmit);

  // Booking confirmation buttons
  document.getElementById("bookAnotherBtn")?.addEventListener("click", () => {
    document.getElementById("bookingConfirmation").hidden = true;
    document.getElementById("bookName")?.focus();
  });
  document.getElementById("cancelLatestBookingBtn")?.addEventListener("click", () => {
    if (state.latestBookingRef) cancelBookingByRef(state.latestBookingRef);
  });

  document.getElementById("finishOrderBtn")?.addEventListener("click", () => {
    closeModal("checkoutModal");
  });

  // Delegated click handler for dynamic cards, cart controls, modals, collections, gallery
  document.addEventListener("click", (e) => {
    const target = e.target;

    // Collection cards
    const colCard = target.closest("[data-collection-filter]");
    if (colCard) {
      applyCategoryAndScroll(colCard.dataset.collectionFilter);
      return;
    }

    // Footer category links
    const footerLink = target.closest("[data-footer-filter]");
    if (footerLink) {
      e.preventDefault();
      applyCategoryAndScroll(footerLink.dataset.footerFilter);
      return;
    }

    // Filter chips
    const chip = target.closest("[data-category]");
    if (chip) {
      state.activeCategory = chip.dataset.category;
      renderCategoryFilters();
      renderShopProducts();
      return;
    }

    // Design selector pills on product cards
    const designBtn = target.closest("[data-select-design]");
    if (designBtn) {
      const pid = designBtn.dataset.selectDesign;
      const design = designBtn.dataset.design;
      state.selectedDesigns[pid] = design;
      // Update all instances of this product card (bestseller + shop grid)
      document.querySelectorAll(`[data-select-design="${pid}"]`).forEach((b) => {
        const isActive = b.dataset.design === design;
        b.classList.toggle("active", isActive);
        b.setAttribute("aria-pressed", String(isActive));
      });
      return;
    }

    // Add to Cart button
    const addBtn = target.closest("[data-add-to-cart]");
    if (addBtn) {
      addToCart(addBtn.dataset.addToCart);
      return;
    }

    // Quick View triggers
    const qvBtn = target.closest("[data-quick-view]");
    if (qvBtn) {
      openQuickView(qvBtn.dataset.quickView);
      return;
    }

    // Cart qty/remove
    const plusBtn = target.closest("[data-qty-plus]");
    if (plusBtn) { updateCartQty(plusBtn.dataset.qtyPlus, 1); return; }
    const minusBtn = target.closest("[data-qty-minus]");
    if (minusBtn) { updateCartQty(minusBtn.dataset.qtyMinus, -1); return; }
    const removeBtn = target.closest("[data-remove-cart]");
    if (removeBtn) { removeFromCart(removeBtn.dataset.removeCart); return; }

    // Cancel saved booking
    const cancelBookingBtn = target.closest("[data-cancel-booking]");
    if (cancelBookingBtn) {
      cancelBookingByRef(cancelBookingBtn.dataset.cancelBooking);
      return;
    }

    // Gallery lightbox
    const galleryBtn = target.closest("[data-gallery-idx]");
    if (galleryBtn) {
      openLightbox(Number(galleryBtn.dataset.galleryIdx));
      return;
    }

    // Close modal button
    const closeBtn = target.closest("[data-close-modal]");
    if (closeBtn) {
      closeModal(closeBtn.dataset.closeModal);
      return;
    }

    // Close modal when clicking directly on backdrop
    if (target.classList.contains("modal-backdrop")) {
      closeModal(target.id);
    }
  });

  // Keyboard ESC closes active modals or cart drawer
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      toggleCartDrawer(false);
      document.querySelectorAll(".modal-backdrop:not([hidden])").forEach((m) => closeModal(m.id));
    }
  });
}

/* --------------------------------------------------------------------------
   11. INITIALIZATION
   -------------------------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("currentYear");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  renderCategoryFilters();
  renderBestsellers();
  renderShopProducts();
  renderGallery();
  renderCart();
  initBookingSection();
  bindEvents();
  initHeaderEffects();
  initScrollReveal();
});
