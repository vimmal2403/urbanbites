
// ==========================================
// URBAN BITES - OWNER DASHBOARD
// DASHBOARD + ORDERS + PAYMENTS + FINANCE + INVENTORY + REPORTS
// ==========================================

"use strict";

const API = {
    login: "/api/auth/login",
    logout: "/api/auth/logout",
    me: "/api/auth/me",
    overview: "/api/dashboard/overview",
    orders: "/api/admin/orders",
    payments: "/api/admin/payments",
    finance: "/api/admin/finance",
    expenses: "/api/admin/finance/expenses",
    analytics: "/api/admin/analytics",
    inventory: "/api/admin/inventory",
    inventoryItems: "/api/admin/inventory/items",
    inventorySuppliers: "/api/admin/inventory/suppliers",
    inventoryMovements: "/api/admin/inventory/movements",
    aiGenerate: "/api/admin/ai/generate",
    aiPdf: "/api/admin/ai/pdf",
    settings: "/api/admin/settings",
    settingsProfile: "/api/admin/settings/profile",
    settingsPassword: "/api/admin/settings/password",
    settingsRestaurant: "/api/admin/settings/restaurant",
    settingsPreferences: "/api/admin/settings/preferences",
};

const pageNames = {
    dashboard: "Dashboard",
    orders: "Orders",
    finance: "Finance",
    payments: "Payments",
    analytics: "Analytics",
    inventory: "Inventory",
    reports: "Reports",
    ai: "AI Assistant",
    settings: "Settings"
};

const PAYMENT_METHODS = {
    cash: "Cash",
    duitnow_qr: "DuitNow QR",
    card: "Card",
    online_banking: "Online Banking",
    other: "Other"
};

const EXPENSE_CATEGORIES = {
    ingredients: "Ingredients",
    rent: "Rent",
    utilities: "Utilities",
    salary: "Salary",
    equipment: "Equipment",
    maintenance: "Maintenance",
    packaging: "Packaging",
    delivery: "Delivery",
    marketing: "Marketing",
    other: "Other"
};

let currentOwner = null;
let currentPage = "dashboard";

let orderFilter = "all";
let paymentStatusFilter = "all";
let paymentMethodFilter = "all";
let financePeriod = "month";
let analyticsPeriod = "month";
let inventoryFilter = "all";
let inventoryData = null;
let aiTool = "quotation";
let aiCurrentDocument = null;
let aiRequestId = 0;
let settingsData = null;
let settingsActiveTab = "account";
let settingsEditingMenuId = null;

let currentPaymentOrders = [];

const loginView = document.getElementById("login-view");
const appView = document.getElementById("app-view");
const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("login-message");
const loginButton = document.getElementById("login-button");
const pageContent = document.getElementById("page-content");


// ==========================================
// GENERAL HELPERS
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function formatRM(sen) {
    return new Intl.NumberFormat("en-MY", {
        style: "currency",
        currency: "MYR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(sen || 0) / 100);
}

function parseRMToSen(value) {
    const text = String(value).trim();

    if (!/^\d+(\.\d{1,2})?$/.test(text)) {
        return null;
    }

    const parts = text.split(".");
    const ringgit = Number(parts[0]);
    const cents = Number((parts[1] || "").padEnd(2, "0"));

    const result = ringgit * 100 + cents;

    return Number.isSafeInteger(result) && result > 0
        ? result
        : null;
}

function formatDate(value) {
    if (!value) return "—";

    let dateText = String(value);

    if (/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
        dateText += "T00:00:00";
    } else {
        dateText = dateText.replace(" ", "T");
    }

    if (!/(Z|[+-]\d{2}:\d{2})$/.test(dateText)) {
        dateText += "+08:00";
    }

    const date = new Date(dateText);

    if (Number.isNaN(date.getTime())) return "—";

    if (settingsData?.preferences?.date_format === "YYYY-MM-DD") {
        const parts = new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Kuala_Lumpur",
            year: "numeric", month: "2-digit", day: "2-digit",
            hour: "2-digit", minute: "2-digit", hourCycle: "h23"
        }).formatToParts(date).reduce((result, part) => {
            result[part.type] = part.value;
            return result;
        }, {});
        return `${parts.year}-${parts.month}-${parts.day}, ${parts.hour}:${parts.minute}`;
    }

    return new Intl.DateTimeFormat("en-MY", {
        timeZone: "Asia/Kuala_Lumpur",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    }).format(date);
}

function todayMY() {
    return new Date(Date.now() + 8 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
}

function methodName(method) {
    return PAYMENT_METHODS[method] || method || "Not recorded";
}

function categoryName(category) {
    return EXPENSE_CATEGORIES[category] || category || "Other";
}


// ==========================================
// ORDER ITEM DETAILS DISPLAY
// ==========================================

function renderOrderItems(items) {
    if (!Array.isArray(items) || items.length === 0) {
        return `<span class="muted">No item details available</span>`;
    }

    return `
        <div style="min-width:220px;display:grid;gap:8px;white-space:normal">
            ${items.map(item => {
                const name = escapeHTML(item.item_name || "Menu item");
                const quantity = Math.max(0, Number(item.quantity || 0));
                const unitPrice = formatRM(item.unit_price_sen);
                const subtotal = formatRM(item.subtotal_sen);
                const remarks = String(item.remarks || "").trim();

                return `
                    <div style="padding:8px 10px;border:1px solid #e8edf2;border-radius:8px;background:#fbfcfd">
                        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
                            <div>
                                <strong>${name}</strong>
                                <div style="margin-top:3px;color:#64748b;font-size:11px">
                                    Qty: ${quantity} × ${unitPrice}
                                </div>
                            </div>
                            <strong style="white-space:nowrap">${subtotal}</strong>
                        </div>
                        ${remarks ? `
                            <div style="margin-top:6px;color:#765b2c;font-size:11px;line-height:1.45">
                                <strong>Remark:</strong> ${escapeHTML(remarks)}
                            </div>
                        ` : ""}
                    </div>
                `;
            }).join("")}
        </div>
    `;
}

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        credentials: "same-origin",
        headers: {
            ...(options.headers || {})
        }
    });

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error("The server returned an invalid response.");
    }

    if (!response.ok) {
        throw new Error(result.message || "Something went wrong.");
    }

    return result;
}

function showMessage(element, message) {
    if (!element) return;

    element.textContent = message;
    element.className = "form-message";
}


// ==========================================
// OWNER LOGIN
// ==========================================

function showLogin(message = "") {
    appView.hidden = true;
    loginView.hidden = false;

    if (message) {
        showMessage(loginMessage, message);
    }

    document.getElementById("login-email").focus();
}

function showDashboard(owner) {
    currentOwner = owner;

    loginView.hidden = true;
    appView.hidden = false;

    const name = owner.fullName || "Owner";

    document.getElementById("owner-name").textContent = name;
    document.getElementById("owner-email").textContent = owner.email || "";
    document.getElementById("owner-avatar").textContent =
        name.charAt(0).toUpperCase();

    navigateTo("dashboard");
}

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    if (!email || !password) {
        showMessage(loginMessage, "Enter your email and password.");
        return;
    }

    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";

    showMessage(loginMessage, "");

    try {
        const result = await apiRequest(API.login, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        if (!result.success || !result.owner) {
            throw new Error("Unable to verify your account.");
        }

        loginForm.reset();
        showDashboard(result.owner);

    } catch (error) {
        showMessage(loginMessage, error.message);

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Sign in";
    }
});


// ==========================================
// OWNER LOGOUT
// ==========================================

document.getElementById("logout-button")
    .addEventListener("click", async function() {

        if (!confirm("Are you sure you want to sign out?")) {
            return;
        }

        try {
            await apiRequest(API.logout, {
                method: "POST"
            });

            currentOwner = null;
            showLogin("You have signed out successfully.");

        } catch (error) {
            alert(error.message);
        }
    });


// ==========================================
// NAVIGATION
// ==========================================

document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
        navigateTo(button.dataset.page);
    });
});

function navigateTo(page) {
    if (!pageNames[page]) return;

    currentPage = page;

    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    document.getElementById("page-title").textContent =
        pageNames[page];

    document.getElementById("sidebar").classList.remove("open");

    if (page === "dashboard") {
        loadDashboard();
        return;
    }

    if (page === "orders") {
        loadOrders();
        return;
    }

    if (page === "payments") {
        loadPayments();
        return;
    }

    if (page === "finance") {
        loadFinance();
        return;
    }

    if (page === "analytics") {
        loadAnalytics();
        return;
    }

    if (page === "inventory") {
        loadInventory();
        return;
    }

    if (page === "reports") {
        loadReports();
        return;
    }

    if (page === "ai") {
        loadAIAssistant();
        return;
    }

    if (page === "settings") {
        loadSettings();
        return;
    }

    renderComingSoon(page);
}


// ==========================================
// MOBILE NAVIGATION
// ==========================================

document.getElementById("mobile-menu")
    .addEventListener("click", function() {
        document.getElementById("sidebar").classList.toggle("open");
    });


// ==========================================
// MAIN DASHBOARD
// ==========================================

async function loadDashboard() {
    pageContent.innerHTML = `
        <div class="loading-state">
            Loading your business information...
        </div>
    `;

    try {
        const result = await apiRequest(API.overview);

        if (!result.success) {
            throw new Error("Unable to load dashboard.");
        }

        renderDashboard(result.data);

    } catch (error) {
        if (currentPage !== "dashboard") return;

        pageContent.innerHTML = `
            <div class="error-state">
                ${escapeHTML(error.message)}
            </div>
        `;
    }
}

function renderDashboard(data) {
    if (currentPage !== "dashboard") return;

    const today = data.today || {};
    const month = data.month || {};
    const weeklyData = data.week || [];
    const recentOrders = data.recentOrders || [];

    const highestSales = Math.max(
        1,
        ...weeklyData.map(day => Number(day.paidSalesSen || 0))
    );

    const weeklyBars = weeklyData.length
        ? weeklyData.map(day => {
            const amount = Number(day.paidSalesSen || 0);
            const height = (amount / highestSales) * 100;

            const date = new Date(day.day + "T00:00:00+08:00");

            const label = new Intl.DateTimeFormat("en-MY", {
                weekday: "short",
                timeZone: "Asia/Kuala_Lumpur"
            }).format(date);

            return `
                <div class="chart-column">
                    <span class="chart-value">${formatRM(amount)}</span>

                    <div class="chart-track">
                        <div class="chart-bar"
                            style="height:${height.toFixed(2)}%">
                        </div>
                    </div>

                    <span class="chart-label">${escapeHTML(label)}</span>
                </div>
            `;
        }).join("")
        : `<div class="empty-state">No weekly sales records yet.</div>`;

    const recentRows = recentOrders.length
        ? recentOrders.map(order => `
            <tr>
                <td>#${Number(order.id)}</td>
                <td>${escapeHTML(order.customer_name)}</td>
                <td>${escapeHTML(order.table_number || "—")}</td>
                <td>${renderOrderItems(order.items)}</td>
                <td>${formatRM(order.total_amount_sen)}</td>
                <td>
                    <span class="status ${escapeHTML(order.payment_status)}">
                        ${escapeHTML(order.payment_status)}
                    </span>
                </td>
                <td>${formatDate(order.created_at_myt)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="7">No customer orders yet.</td></tr>`;

    pageContent.innerHTML = `
        <div class="page-intro">
            <div>
                <h2>Business Overview</h2>
                <p>Here is the latest overview of your restaurant.</p>
            </div>
            <button class="button button-quiet" id="refresh-dashboard">
                ↻ Refresh
            </button>
        </div>

        <section class="metric-grid">
            <article class="metric-card">
                <div class="metric-top">
                    Today's Paid Sales
                    <span class="metric-symbol">RM</span>
                </div>
                <div class="metric-value">${formatRM(today.paidSalesSen)}</div>
                <div class="metric-note">Collected revenue today</div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Today's Orders
                    <span class="metric-symbol">▤</span>
                </div>
                <div class="metric-value">${Number(today.orderCount || 0)}</div>
                <div class="metric-note">Non-cancelled orders</div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Monthly Paid Sales
                    <span class="metric-symbol">↗</span>
                </div>
                <div class="metric-value">${formatRM(month.paidSalesSen)}</div>
                <div class="metric-note">Current month's collected revenue</div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Pending Orders
                    <span class="metric-symbol">◷</span>
                </div>
                <div class="metric-value">${Number(today.pendingOrders || 0)}</div>
                <div class="metric-note">Awaiting completion</div>
            </article>
        </section>

        <section class="content-grid">
            <article class="panel">
                <div class="panel-header">
                    <h3>Weekly Sales Performance</h3>
                    <span>Malaysia Time</span>
                </div>
                <div class="chart">${weeklyBars}</div>
            </article>

            <article class="panel">
                <div class="panel-header">
                    <h3>Order Summary</h3>
                </div>

                <div class="status-summary">
                    <div class="summary-row">
                        <span>Today's orders</span>
                        <strong>${Number(today.orderCount || 0)}</strong>
                    </div>
                    <div class="summary-row">
                        <span>Pending orders</span>
                        <strong>${Number(today.pendingOrders || 0)}</strong>
                    </div>
                    <div class="summary-row">
                        <span>Unpaid orders</span>
                        <strong>${Number(today.unpaidOrders || 0)}</strong>
                    </div>
                    <div class="summary-row">
                        <span>Monthly orders</span>
                        <strong>${Number(month.orderCount || 0)}</strong>
                    </div>
                </div>

                <div class="finance-note">
                    ${escapeHTML(data.financeNote || "")}
                </div>
            </article>
        </section>

        <article class="panel" style="margin-top:16px">
            <div class="panel-header">
                <h3>Recent Customer Orders</h3>
                <button class="button button-quiet" id="view-all-orders">
                    View all orders →
                </button>
            </div>

            <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Order</th>
                            <th>Customer</th>
                            <th>Table</th>
                            <th>Items ordered</th>
                            <th>Total</th>
                            <th>Payment</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody>${recentRows}</tbody>
                </table>
            </div>
        </article>
    `;

    document.getElementById("refresh-dashboard")
        .addEventListener("click", loadDashboard);

    document.getElementById("view-all-orders")
        .addEventListener("click", () => navigateTo("orders"));
}


// ==========================================
// CUSTOMER ORDER HISTORY
// ==========================================

async function loadOrders() {
    pageContent.innerHTML = `
        <div class="loading-state">Loading customer orders...</div>
    `;

    try {
        const query = new URLSearchParams({
            status: orderFilter,
            limit: "100"
        });

        const result = await apiRequest(
            `${API.orders}?${query.toString()}`
        );

        if (!result.success) {
            throw new Error("Unable to load orders.");
        }

        renderOrders(result.orders || []);

    } catch (error) {
        if (currentPage !== "orders") return;

        pageContent.innerHTML = `
            <div class="error-state">${escapeHTML(error.message)}</div>
        `;
    }
}

function renderOrders(orders) {
    if (currentPage !== "orders") return;

    const rows = orders.length
        ? orders.map(order => `
            <tr>
                <td>#${Number(order.id)}</td>
                <td>${escapeHTML(order.customer_name)}</td>
                <td>${escapeHTML(order.table_number || "—")}</td>
                <td>${renderOrderItems(order.items)}</td>
                <td><strong>${formatRM(order.total_amount_sen)}</strong></td>
                <td>
                    <span class="status ${escapeHTML(order.payment_status)}">
                        ${escapeHTML(order.payment_status)}
                    </span>
                </td>
                <td>
                    <span class="status ${escapeHTML(order.order_status)}">
                        ${escapeHTML(order.order_status)}
                    </span>
                </td>
                <td>${formatDate(order.created_at_myt)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="8">No orders found.</td></tr>`;

    pageContent.innerHTML = `
        <div class="page-intro">
            <div>
                <h2>Customer Orders</h2>
                <p>Monitor and review orders received from your customers.</p>
            </div>
            <button class="button button-quiet" id="refresh-orders">
                ↻ Refresh
            </button>
        </div>

        <article class="panel">
            <div class="panel-header">
                <h3>Order History (${orders.length})</h3>

                <select id="order-filter"
                    aria-label="Filter orders"
                    style="padding:9px;border:1px solid #e5eaf0;border-radius:8px;background:white">
                    <option value="all">All orders</option>
                    <option value="pending">Pending</option>
                    <option value="preparing">Preparing</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                </select>
            </div>

            <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Order ID</th>
                            <th>Customer</th>
                            <th>Table</th>
                            <th>Items ordered</th>
                            <th>Total</th>
                            <th>Payment</th>
                            <th>Order Status</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
        </article>
    `;

    const filter = document.getElementById("order-filter");
    filter.value = orderFilter;

    filter.addEventListener("change", function() {
        orderFilter = this.value;
        loadOrders();
    });

    document.getElementById("refresh-orders")
        .addEventListener("click", loadOrders);
}


// ==========================================
// PAYMENT MANAGEMENT
// ==========================================

async function loadPayments() {
    pageContent.innerHTML = `
        <div class="loading-state">Loading payment records...</div>
    `;

    try {
        const query = new URLSearchParams({
            status: paymentStatusFilter,
            method: paymentMethodFilter,
            limit: "200"
        });

        const result = await apiRequest(
            `${API.payments}?${query.toString()}`
        );

        if (!result.success) {
            throw new Error("Unable to load payment records.");
        }

        currentPaymentOrders = result.data.orders || [];
        renderPayments(result.data);

    } catch (error) {
        pageContent.innerHTML = `
            <div class="error-state">${escapeHTML(error.message)}</div>
        `;
    }
}

function renderPayments(data) {
    if (currentPage !== "payments") return;

    const summary = data.summary || {};
    const orders = data.orders || [];
    const transactions = data.transactions || [];

    const orderRows = orders.length
        ? orders.map(order => {
            const remaining = Math.max(
                0,
                Number(order.payment_total_sen || 0) -
                Number(order.refund_total_sen || 0)
            );

            let action = "";

            if (
                order.payment_status === "unpaid" &&
                order.order_status !== "cancelled"
            ) {
                action = `
                    <button class="button button-primary"
                        data-payment-action="pay"
                        data-order-id="${Number(order.id)}">
                        Record payment
                    </button>
                `;
            } else if (
                ["paid", "refunded"].includes(order.payment_status) &&
                remaining > 0
            ) {
                action = `
                    <button class="button button-quiet"
                        data-payment-action="refund"
                        data-order-id="${Number(order.id)}">
                        Record refund
                    </button>
                `;
            } else {
                action = `<span class="muted">No action</span>`;
            }

            return `
                <tr>
                    <td>#${Number(order.id)}</td>
                    <td>${escapeHTML(order.customer_name)}</td>
                    <td>${escapeHTML(order.table_number || "—")}</td>
                    <td><strong>${formatRM(order.total_amount_sen)}</strong></td>
                    <td>${escapeHTML(methodName(order.payment_method))}</td>
                    <td>
                        <span class="status ${escapeHTML(order.payment_status)}">
                            ${escapeHTML(order.payment_status)}
                        </span>
                    </td>
                    <td>${formatDate(order.created_at_myt)}</td>
                    <td>${action}</td>
                </tr>
            `;
        }).join("")
        : `<tr><td colspan="8">No payment orders found.</td></tr>`;

    const transactionRows = transactions.length
        ? transactions.map(transaction => `
            <tr>
                <td>#${Number(transaction.id)}</td>
                <td>#${Number(transaction.order_id)}</td>
                <td>${escapeHTML(transaction.customer_name)}</td>
                <td>
                    <span class="status ${escapeHTML(transaction.transaction_type)}">
                        ${escapeHTML(transaction.transaction_type)}
                    </span>
                </td>
                <td>${formatRM(transaction.amount_sen)}</td>
                <td>${escapeHTML(methodName(transaction.payment_method))}</td>
                <td>${escapeHTML(transaction.reference || "—")}</td>
                <td>${formatDate(transaction.created_at_myt)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="8">No payment transactions recorded yet.</td></tr>`;

    pageContent.innerHTML = `
        <div class="page-intro">
            <div>
                <h2>Payment Management</h2>
                <p>Monitor customer payments, collections and refunds.</p>
            </div>
            <button class="button button-quiet" id="refresh-payments">
                ↻ Refresh
            </button>
        </div>

        <section class="metric-grid">
            <article class="metric-card">
                <div class="metric-top">Net Collected <span class="metric-symbol">RM</span></div>
                <div class="metric-value">${formatRM(summary.netCollectedSen)}</div>
                <div class="metric-note">Payments minus refunds</div>
            </article>

            <article class="metric-card">
                <div class="metric-top">Outstanding <span class="metric-symbol">◷</span></div>
                <div class="metric-value">${formatRM(summary.outstandingSen)}</div>
                <div class="metric-note">Unpaid non-cancelled orders</div>
            </article>

            <article class="metric-card">
                <div class="metric-top">Total Refunds <span class="metric-symbol">↩</span></div>
                <div class="metric-value">${formatRM(summary.refundedSen)}</div>
                <div class="metric-note">Recorded refund transactions</div>
            </article>

            <article class="metric-card">
                <div class="metric-top">Paid Orders <span class="metric-symbol">✓</span></div>
                <div class="metric-value">${Number(summary.paidCount || 0)}</div>
                <div class="metric-note">${Number(summary.unpaidCount || 0)} unpaid orders</div>
            </article>
        </section>

        <article class="panel" style="margin-top:16px">
            <div class="panel-header">
                <h3>Customer Payments</h3>
                <span>${orders.length} orders</span>
            </div>

            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px">
                <select id="payment-status-filter" aria-label="Payment status"
                    style="padding:9px;border:1px solid #e5eaf0;border-radius:8px;background:white">
                    <option value="all">All statuses</option>
                    <option value="paid">Paid</option>
                    <option value="unpaid">Unpaid</option>
                    <option value="refunded">Refunded</option>
                </select>

                <select id="payment-method-filter" aria-label="Payment method"
                    style="padding:9px;border:1px solid #e5eaf0;border-radius:8px;background:white">
                    <option value="all">All methods</option>
                    <option value="cash">Cash</option>
                    <option value="duitnow_qr">DuitNow QR</option>
                    <option value="card">Card</option>
                    <option value="online_banking">Online Banking</option>
                    <option value="other">Other</option>
                </select>
            </div>

            <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Order</th>
                            <th>Customer</th>
                            <th>Table</th>
                            <th>Amount</th>
                            <th>Method</th>
                            <th>Status</th>
                            <th>Date</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>${orderRows}</tbody>
                </table>
            </div>
        </article>

        <article class="panel" style="margin-top:16px">
            <div class="panel-header">
                <h3>Payment & Refund History</h3>
                <span>Latest 50 transactions</span>
            </div>

            <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Transaction</th>
                            <th>Order</th>
                            <th>Customer</th>
                            <th>Type</th>
                            <th>Amount</th>
                            <th>Method</th>
                            <th>Reference</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody>${transactionRows}</tbody>
                </table>
            </div>
        </article>

        <div class="finance-note">
            Payments are recorded manually after verifying the actual receipt.
            This page does not connect automatically to a bank or payment gateway.
        </div>
    `;

    document.getElementById("refresh-payments")
        .addEventListener("click", loadPayments);

    const statusFilter = document.getElementById("payment-status-filter");
    const methodFilter = document.getElementById("payment-method-filter");

    statusFilter.value = paymentStatusFilter;
    methodFilter.value = paymentMethodFilter;

    statusFilter.addEventListener("change", function() {
        paymentStatusFilter = this.value;
        loadPayments();
    });

    methodFilter.addEventListener("change", function() {
        paymentMethodFilter = this.value;
        loadPayments();
    });

    pageContent.querySelectorAll("[data-payment-action]")
        .forEach(button => {
            button.addEventListener("click", async function() {
                const orderId = Number(this.dataset.orderId);
                const order = currentPaymentOrders.find(
                    item => Number(item.id) === orderId
                );

                if (!order) {
                    alert("Order not found. Refresh the page.");
                    return;
                }

                if (this.dataset.paymentAction === "pay") {
                    await handleRecordPayment(order);
                } else {
                    await handleRecordRefund(order);
                }
            });
        });
}


// ==========================================
// RECORD PAYMENT
// ==========================================

async function handleRecordPayment(order) {
    const methods = [
        ["1", "cash"],
        ["2", "duitnow_qr"],
        ["3", "card"],
        ["4", "online_banking"],
        ["5", "other"]
    ];

    const choice = prompt(
        "Select payment method:\n\n" +
        "1. Cash\n2. DuitNow QR\n3. Card\n" +
        "4. Online Banking\n5. Other\n\n" +
        "Enter 1, 2, 3, 4 or 5:"
    );

    if (choice === null) return;

    const selected = methods.find(item => item[0] === choice.trim());

    if (!selected) {
        alert("Invalid payment method.");
        return;
    }

    const method = selected[1];

    if (!confirm(
        `Confirm that you received ${formatRM(order.total_amount_sen)} for Order #${order.id} using ${methodName(method)}?`
    )) {
        return;
    }

    const reference = prompt("Receipt or payment reference (optional):");

    if (reference === null) return;

    try {
        const result = await apiRequest(API.payments, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                orderId: Number(order.id),
                transactionType: "payment",
                amountSen: Number(order.total_amount_sen),
                paymentMethod: method,
                reference: reference.trim()
            })
        });

        alert(result.message || "Payment recorded successfully.");
        loadPayments();

    } catch (error) {
        alert(error.message);
    }
}


// ==========================================
// RECORD REFUND
// ==========================================

async function handleRecordRefund(order) {
    const paid = Number(order.payment_total_sen || 0);
    const refunded = Number(order.refund_total_sen || 0);
    const remaining = paid - refunded;

    if (remaining <= 0) {
        alert("No refundable balance remains.");
        return;
    }

    const enteredAmount = prompt(
        `Enter refund amount in RM.\n\n` +
        `Order #${order.id}\n` +
        `Maximum refundable: ${formatRM(remaining)}\n\n` +
        `Example: 10.50`
    );

    if (enteredAmount === null) return;

    const amountSen = parseRMToSen(enteredAmount);

    if (amountSen === null || amountSen > remaining) {
        alert("Enter a valid amount within the refundable balance.");
        return;
    }

    if (!confirm(
        `Confirm refund of ${formatRM(amountSen)} for Order #${order.id}?`
    )) {
        return;
    }

    const reference = prompt("Refund reference (optional):");

    if (reference === null) return;

    try {
        const result = await apiRequest(API.payments, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                orderId: Number(order.id),
                transactionType: "refund",
                amountSen,
                paymentMethod: "",
                reference: reference.trim()
            })
        });

        alert(result.message || "Refund recorded successfully.");
        loadPayments();

    } catch (error) {
        alert(error.message);
    }
}


// ==========================================
// FINANCIAL MANAGEMENT
// ==========================================

async function loadFinance() {
    pageContent.innerHTML = `
        <div class="loading-state">
            Loading financial information...
        </div>
    `;

    try {
        const query = new URLSearchParams({
            period: financePeriod
        });

        const result = await apiRequest(
            `${API.finance}?${query.toString()}`
        );

        if (!result.success) {
            throw new Error("Unable to load financial information.");
        }

        renderFinance(result.data);

    } catch (error) {
        if (currentPage !== "finance") return;

        pageContent.innerHTML = `
            <div class="error-state">
                ${escapeHTML(error.message)}
            </div>
        `;
    }
}


// ==========================================
// FINANCE PAGE DISPLAY
// ==========================================

function renderFinance(data) {
    if (currentPage !== "finance") return;

    const summary = data.summary || {};
    const expenses = data.expenses || [];
    const categories = data.categoryTotals || [];

    const maxCategoryAmount = Math.max(
        1,
        ...categories.map(item => Number(item.total_sen || 0))
    );

    const categoryRows = categories.length
        ? categories.map(item => {
            const amount = Number(item.total_sen || 0);
            const percentage = Math.min(
                100,
                (amount / maxCategoryAmount) * 100
            );

            return `
                <div style="margin-bottom:18px">
                    <div style="display:flex;justify-content:space-between;gap:10px;margin-bottom:7px;font-size:12px">
                        <strong>${escapeHTML(categoryName(item.category))}</strong>
                        <span>${formatRM(amount)}</span>
                    </div>

                    <div style="height:9px;background:#edf1f5;border-radius:20px;overflow:hidden">
                        <div style="width:${percentage.toFixed(2)}%;height:100%;background:#47728f;border-radius:20px"></div>
                    </div>

                    <div class="metric-note" style="margin-top:5px">
                        ${Number(item.transaction_count || 0)} expense records
                    </div>
                </div>
            `;
        }).join("")
        : `<div class="empty-state">No expenses recorded for this period.</div>`;

    const expenseRows = expenses.length
        ? expenses.map(expense => `
            <tr>
                <td>#${Number(expense.id)}</td>
                <td>${formatDate(expense.expense_date)}</td>
                <td>${escapeHTML(categoryName(expense.category))}</td>
                <td>${escapeHTML(expense.description)}</td>
                <td>${escapeHTML(expense.supplier || "—")}</td>
                <td>
                    <strong>${formatRM(expense.amount_sen)}</strong>
                </td>
                <td>${escapeHTML(methodName(expense.payment_method))}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="7">No expenses recorded yet.</td></tr>`;

    const periodLabels = {
        today: "Today",
        week: "This week",
        month: "This month",
        year: "This year",
        all: "All time"
    };

    pageContent.innerHTML = `
        <div class="page-intro">
            <div>
                <h2>Financial Management</h2>
                <p>Monitor restaurant revenue, expenses and cash performance.</p>
            </div>

            <button class="button button-quiet" id="refresh-finance">
                ↻ Refresh
            </button>
        </div>

        <article class="panel" style="margin-bottom:16px">
            <div class="panel-header">
                <h3>Financial Period</h3>
                <span>${escapeHTML(periodLabels[financePeriod] || "This month")}</span>
            </div>

            <select
                id="finance-period"
                aria-label="Select financial period"
                style="width:100%;max-width:260px;padding:11px;border:1px solid #e5eaf0;border-radius:9px;background:white"
            >
                <option value="today">Today</option>
                <option value="week">This week</option>
                <option value="month">This month</option>
                <option value="year">This year</option>
                <option value="all">All time</option>
            </select>

            <p class="metric-note" style="margin-top:12px">
                Period: ${escapeHTML(data.startDate || "—")} to ${escapeHTML(data.endDate || "—")}
            </p>
        </article>

        <section class="metric-grid">

            <article class="metric-card">
                <div class="metric-top">
                    Gross Revenue
                    <span class="metric-symbol">RM</span>
                </div>
                <div class="metric-value">
                    ${formatRM(summary.grossRevenueSen)}
                </div>
                <div class="metric-note">
                    Payments recorded during this period
                </div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Net Revenue
                    <span class="metric-symbol">↗</span>
                </div>
                <div class="metric-value">
                    ${formatRM(summary.netRevenueSen)}
                </div>
                <div class="metric-note">
                    After recorded refunds
                </div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Total Expenses
                    <span class="metric-symbol">−</span>
                </div>
                <div class="metric-value">
                    ${formatRM(summary.expensesSen)}
                </div>
                <div class="metric-note">
                    ${Number(summary.expenseCount || 0)} expense records
                </div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Cash Surplus
                    <span class="metric-symbol">RM</span>
                </div>
                <div class="metric-value">
                    ${formatRM(summary.profitSen)}
                </div>
                <div class="metric-note">
                    Net recorded collections minus expenses
                </div>
            </article>

        </section>

        <section class="content-grid">

            <article class="panel">
                <div class="panel-header">
                    <h3>Expenses by Category</h3>
                    <span>${categories.length} categories</span>
                </div>

                ${categoryRows}
            </article>

            <article class="panel">
                <div class="panel-header">
                    <h3>Financial Summary</h3>
                </div>

                <div class="status-summary">

                    <div class="summary-row">
                        <span>Gross revenue</span>
                        <strong>${formatRM(summary.grossRevenueSen)}</strong>
                    </div>

                    <div class="summary-row">
                        <span>Refunds</span>
                        <strong>${formatRM(summary.refundedSen)}</strong>
                    </div>

                    <div class="summary-row">
                        <span>Net revenue</span>
                        <strong>${formatRM(summary.netRevenueSen)}</strong>
                    </div>

                    <div class="summary-row">
                        <span>Expenses</span>
                        <strong>${formatRM(summary.expensesSen)}</strong>
                    </div>

                    <div class="summary-row">
                        <span>Cash surplus</span>
                        <strong>${formatRM(summary.profitSen)}</strong>
                    </div>

                    <div class="summary-row">
                        <span>Outstanding orders</span>
                        <strong>${formatRM(summary.outstandingSen)}</strong>
                    </div>

                </div>
            </article>

        </section>

        <article class="panel" style="margin-top:16px">
            <div class="panel-header">
                <h3>Record a Business Expense</h3>
                <span>New expense</span>
            </div>

            <form id="expense-form" class="form-stack">

                <label for="expense-amount">Amount (RM)</label>
                <input
                    id="expense-amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    max="99999999"
                    placeholder="Example: 150.00"
                    required
                >

                <label for="expense-category">Expense category</label>
                <select id="expense-category" required
                    style="width:100%;min-height:44px;padding:10px;border:1px solid #d9e1e9;border-radius:9px;background:white">
                    <option value="">Select category</option>
                    <option value="ingredients">Ingredients</option>
                    <option value="rent">Rent</option>
                    <option value="utilities">Utilities</option>
                    <option value="salary">Salary</option>
                    <option value="equipment">Equipment</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="packaging">Packaging</option>
                    <option value="delivery">Delivery</option>
                    <option value="marketing">Marketing</option>
                    <option value="other">Other</option>
                </select>

                <label for="expense-description">Description</label>
                <input
                    id="expense-description"
                    type="text"
                    maxlength="200"
                    placeholder="Example: Fresh chicken and vegetables"
                    required
                >

                <label for="expense-supplier">Supplier (optional)</label>
                <input
                    id="expense-supplier"
                    type="text"
                    maxlength="120"
                    placeholder="Supplier name"
                >

                <label for="expense-date">Expense date</label>
                <input
                    id="expense-date"
                    type="date"
                    value="${todayMY()}"
                    required
                >

                <label for="expense-method">Payment method</label>
                <select id="expense-method"
                    style="width:100%;min-height:44px;padding:10px;border:1px solid #d9e1e9;border-radius:9px;background:white">
                    <option value="">Select payment method</option>
                    <option value="cash">Cash</option>
                    <option value="duitnow_qr">DuitNow QR</option>
                    <option value="card">Card</option>
                    <option value="online_banking">Online Banking</option>
                    <option value="other">Other</option>
                </select>

                <label for="expense-reference">Receipt / Reference (optional)</label>
                <input
                    id="expense-reference"
                    type="text"
                    maxlength="100"
                    placeholder="Receipt number or reference"
                >

                <label for="expense-notes">Additional notes (optional)</label>
                <textarea
                    id="expense-notes"
                    rows="3"
                    maxlength="500"
                    placeholder="Additional information about this expense"
                    style="width:100%;padding:11px;border:1px solid #d9e1e9;border-radius:9px;font:inherit;resize:vertical"
                ></textarea>

                <button
                    class="button button-primary"
                    id="expense-submit"
                    type="submit"
                >
                    Save Expense
                </button>

                <p id="expense-message" class="form-message" role="alert"></p>

            </form>
        </article>

        <article class="panel" style="margin-top:16px">
            <div class="panel-header">
                <h3>Expense History</h3>
                <span>Latest ${expenses.length} records</span>
            </div>

            <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Date</th>
                            <th>Category</th>
                            <th>Description</th>
                            <th>Supplier</th>
                            <th>Amount</th>
                            <th>Method</th>
                        </tr>
                    </thead>

                    <tbody>${expenseRows}</tbody>
                </table>
            </div>
        </article>

        <div class="finance-note">
            Accounting note: Cash surplus is calculated as recorded payments
            minus refunds minus recorded expenses. Unpaid orders are shown
            separately and are not counted as collected revenue. This is a
            cash-basis management estimate, not a full statutory profit
            statement. Taxes, stock valuation, depreciation and unrecorded
            expenses are not included.
        </div>
    `;

    // Period filter
    const periodSelect = document.getElementById("finance-period");
    periodSelect.value = financePeriod;

    periodSelect.addEventListener("change", function() {
        financePeriod = this.value;
        loadFinance();
    });

    // Refresh
    document.getElementById("refresh-finance")
        .addEventListener("click", loadFinance);

    // Expense form
    document.getElementById("expense-form")
        .addEventListener("submit", submitExpense);
}


// ==========================================
// SAVE BUSINESS EXPENSE
// ==========================================

async function submitExpense(event) {
    event.preventDefault();

    const amountSen = parseRMToSen(
        document.getElementById("expense-amount").value
    );

    const category = document.getElementById("expense-category").value;

    const description = document.getElementById("expense-description")
        .value.trim();

    const supplier = document.getElementById("expense-supplier")
        .value.trim();

    const expenseDate = document.getElementById("expense-date").value;

    const paymentMethod = document.getElementById("expense-method").value;

    const reference = document.getElementById("expense-reference")
        .value.trim();

    const notes = document.getElementById("expense-notes")
        .value.trim();

    const message = document.getElementById("expense-message");
    const button = document.getElementById("expense-submit");

    if (amountSen === null) {
        showMessage(message, "Enter a valid amount in RM.");
        return;
    }

    if (!category || !description || !expenseDate) {
        showMessage(message, "Complete all required fields.");
        return;
    }

    const selectedDate = new Date(expenseDate + "T00:00:00Z");

    if (
        Number.isNaN(selectedDate.getTime()) ||
        selectedDate.toISOString().slice(0, 10) !== expenseDate
    ) {
        showMessage(message, "Enter a valid expense date.");
        return;
    }

    if (expenseDate > todayMY()) {
        showMessage(message, "Expense date cannot be in the future.");
        return;
    }

    if (!confirm(
        `Save expense of ${formatRM(amountSen)} for ${categoryName(category)}?`
    )) {
        return;
    }

    button.disabled = true;
    button.textContent = "Saving expense...";

    showMessage(message, "");

    try {
        const result = await apiRequest(API.expenses, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                amountSen,
                category,
                description,
                supplier,
                expenseDate,
                paymentMethod,
                reference,
                notes
            })
        });

        if (!result.success) {
            throw new Error("Unable to record expense.");
        }

        alert("Expense recorded successfully.");

        await loadFinance();

    } catch (error) {
        showMessage(message, error.message);

        button.disabled = false;
        button.textContent = "Save Expense";
    }
}



// ==========================================
// BUSINESS ANALYTICS
// ==========================================

async function loadAnalytics() {
    pageContent.innerHTML = `
        <div class="loading-state">Loading business analytics...</div>
    `;

    try {
        const query = new URLSearchParams({
            period: analyticsPeriod
        });

        const result = await apiRequest(
            `${API.analytics}?${query.toString()}`
        );

        if (!result.success || !result.data) {
            throw new Error(result.message || "Unable to load business analytics.");
        }

        if (currentPage !== "analytics") return;
        renderAnalytics(result.data);

    } catch (error) {
        if (currentPage !== "analytics") return;

        pageContent.innerHTML = `
            <div class="page-intro">
                <div>
                    <h2>Business Analytics</h2>
                    <p>Understand your restaurant's sales performance.</p>
                </div>
                <button class="button button-quiet" id="refresh-analytics">↻ Try again</button>
            </div>
            <div class="error-state">${escapeHTML(error.message)}</div>
        `;

        document.getElementById("refresh-analytics")
            .addEventListener("click", loadAnalytics);
    }
}

function analyticsPeriodName(period) {
    const labels = {
        today: "Today",
        week: "This week",
        month: "This month",
        year: "This year",
        all: "All time"
    };

    return labels[period] || "Selected period";
}

function analyticsChangeLabel(value) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
        return "No previous-period comparison";
    }

    const number = Number(value);
    const sign = number > 0 ? "+" : "";
    return `${sign}${number.toFixed(1)}% vs previous period`;
}

function analyticsTrendLabel(value, period) {
    if (!value) return "—";

    const text = String(value);
    const isMonthly = /^\d{4}-\d{2}$/.test(text);
    const date = new Date(
        (isMonthly ? `${text}-01` : text) + "T00:00:00+08:00"
    );

    if (Number.isNaN(date.getTime())) return text;

    return new Intl.DateTimeFormat("en-MY", isMonthly
        ? { month: "short", year: "2-digit", timeZone: "Asia/Kuala_Lumpur" }
        : { day: "numeric", month: "short", timeZone: "Asia/Kuala_Lumpur" }
    ).format(date);
}

function renderAnalytics(data) {
    if (currentPage !== "analytics") return;

    const summary = data.summary || {};
    const bestSellers = Array.isArray(data.bestSellers) ? data.bestSellers : [];
    const categories = Array.isArray(data.categoryPerformance)
        ? data.categoryPerformance : [];
    const trend = Array.isArray(data.salesTrend) ? data.salesTrend : [];

    const periodLabels = {
        today: "Today",
        week: "This week",
        month: "This month",
        year: "This year",
        all: "All time"
    };

    const bestSellerRows = bestSellers.length
        ? bestSellers.map((item, index) => `
            <tr>
                <td>${index + 1}</td>
                <td><strong>${escapeHTML(item.itemName || "Unnamed item")}</strong></td>
                <td>${escapeHTML(item.category || "Uncategorised")}</td>
                <td>${Number(item.quantitySold || 0)}</td>
                <td><strong>${formatRM(item.revenueSen)}</strong></td>
            </tr>
        `).join("")
        : `<tr><td colspan="5">No paid item sales recorded for this period.</td></tr>`;

    const categoryRows = categories.length
        ? categories.map(item => `
            <tr>
                <td><strong>${escapeHTML(item.category || "Uncategorised")}</strong></td>
                <td>${Number(item.quantitySold || 0)}</td>
                <td><strong>${formatRM(item.revenueSen)}</strong></td>
            </tr>
        `).join("")
        : `<tr><td colspan="3">No paid category sales recorded for this period.</td></tr>`;

    const maxTrendSales = Math.max(
        1,
        ...trend.map(item => Number(item.salesSen || 0))
    );

    const trendBars = trend.length
        ? trend.map(item => {
            const sales = Number(item.salesSen || 0);
            const height = sales > 0
                ? Math.max(5, (sales / maxTrendSales) * 100)
                : 3;

            return `
                <div style="display:flex;flex:0 0 54px;min-width:54px;flex-direction:column;justify-content:flex-end;align-items:center;gap:7px">
                    <span style="font-size:10px;color:#64748b;white-space:nowrap">${formatRM(sales)}</span>
                    <div style="height:130px;width:26px;display:flex;align-items:flex-end;background:#edf1f5;border-radius:7px 7px 3px 3px;overflow:hidden">
                        <div style="width:100%;height:${height.toFixed(1)}%;background:#47728f;border-radius:7px 7px 3px 3px"></div>
                    </div>
                    <span style="font-size:10px;color:#64748b;white-space:nowrap">${escapeHTML(analyticsTrendLabel(item.date, data.period))}</span>
                    <span style="font-size:10px;color:#64748b">${Number(item.orderCount || 0)} orders</span>
                </div>
            `;
        }).join("")
        : `<div class="empty-state">No paid sales recorded for this period yet.</div>`;

    pageContent.innerHTML = `
        <div class="page-intro">
            <div>
                <h2>Business Analytics</h2>
                <p>Understand sales performance and customer ordering patterns.</p>
            </div>
            <button class="button button-quiet" id="refresh-analytics">↻ Refresh</button>
        </div>

        <article class="panel" style="margin-bottom:16px">
            <div class="panel-header">
                <h3>Analytics Period</h3>
                <span>${escapeHTML(periodLabels[data.period] || analyticsPeriodName(analyticsPeriod))}</span>
            </div>
            <select id="analytics-period" aria-label="Select analytics period"
                style="width:100%;max-width:260px;padding:11px;border:1px solid #e5eaf0;border-radius:9px;background:white">
                <option value="today">Today</option>
                <option value="week">This week</option>
                <option value="month">This month</option>
                <option value="year">This year</option>
                <option value="all">All time</option>
            </select>
            <p class="metric-note" style="margin-top:12px">
                Data from ${escapeHTML(data.startDate || "—")} to ${escapeHTML(data.endDate || "—")}
            </p>
        </article>

        <section class="metric-grid">
            <article class="metric-card">
                <div class="metric-top">Paid Sales <span class="metric-symbol">RM</span></div>
                <div class="metric-value">${formatRM(summary.paidSalesSen)}</div>
                <div class="metric-note">${escapeHTML(analyticsChangeLabel(summary.salesChangePercent))}</div>
            </article>
            <article class="metric-card">
                <div class="metric-top">Paid Orders <span class="metric-symbol">▤</span></div>
                <div class="metric-value">${Number(summary.paidOrderCount || 0)}</div>
                <div class="metric-note">${escapeHTML(analyticsChangeLabel(summary.orderCountChangePercent))}</div>
            </article>
            <article class="metric-card">
                <div class="metric-top">Average Order Value <span class="metric-symbol">RM</span></div>
                <div class="metric-value">${formatRM(summary.averageOrderValueSen)}</div>
                <div class="metric-note">Average value per paid order</div>
            </article>
            <article class="metric-card">
                <div class="metric-top">Sales Change <span class="metric-symbol">↗</span></div>
                <div class="metric-value">${summary.salesChangePercent === null || summary.salesChangePercent === undefined ? "—" : `${Number(summary.salesChangePercent) > 0 ? "+" : ""}${Number(summary.salesChangePercent).toFixed(1)}%`}</div>
                <div class="metric-note">Compared with the previous period</div>
            </article>
        </section>

        <article class="panel" style="margin-top:16px">
            <div class="panel-header">
                <h3>Sales Trend</h3>
                <span>${trend.length} data points</span>
            </div>
            <div style="display:flex;align-items:flex-end;gap:12px;overflow-x:auto;padding:14px 4px 8px;min-height:190px">
                ${trendBars}
            </div>
        </article>

        <article class="panel" style="margin-top:16px">
            <div class="panel-header">
                <h3>Best-Selling Menu Items</h3>
                <span>Top ${bestSellers.length}</span>
            </div>
            <div class="table-wrap">
                <table>
                    <thead><tr><th>Rank</th><th>Menu Item</th><th>Category</th><th>Quantity Sold</th><th>Revenue</th></tr></thead>
                    <tbody>${bestSellerRows}</tbody>
                </table>
            </div>
        </article>

        <article class="panel" style="margin-top:16px">
            <div class="panel-header">
                <h3>Category Performance</h3>
                <span>${categories.length} categories</span>
            </div>
            <div class="table-wrap">
                <table>
                    <thead><tr><th>Category</th><th>Quantity Sold</th><th>Revenue</th></tr></thead>
                    <tbody>${categoryRows}</tbody>
                </table>
            </div>
        </article>

        <div class="finance-note" style="margin-top:16px">
            ${escapeHTML(data.note || "Analytics are based on paid, non-cancelled orders. Unpaid and test orders are excluded.")}
        </div>
    `;

    const periodSelect = document.getElementById("analytics-period");
    periodSelect.value = analyticsPeriod;
    periodSelect.addEventListener("change", function() {
        analyticsPeriod = this.value;
        loadAnalytics();
    });

    document.getElementById("refresh-analytics")
        .addEventListener("click", loadAnalytics);
}


// ==========================================
// INVENTORY MANAGEMENT
// ==========================================

const INVENTORY_TYPES = {
    stock_in: "Stock in",
    stock_out: "Stock out",
    adjustment: "Adjustment"
};

const FIELD_STYLE =
    "width:100%;min-height:44px;padding:10px;border:1px solid #d9e1e9;border-radius:9px;background:white";

function formatQty(value) {
    return Number(value || 0).toLocaleString("en-MY", {
        maximumFractionDigits: 3
    });
}

// Like parseRMToSen, but blank = 0 and "0" is allowed. Returns null if invalid.
function parseCostToSen(value) {
    const text = String(value).trim();

    if (text === "") return 0;
    if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;

    const parts = text.split(".");
    const result = Number(parts[0]) * 100 + Number((parts[1] || "").padEnd(2, "0"));

    return Number.isSafeInteger(result) ? result : null;
}

function inventoryStatus(item) {
    if (item.quantity <= 0) {
        return { label: "Out of stock", cls: "", style: "background:#fdecea;color:#b42318" };
    }
    if (item.quantity <= item.reorder_level) {
        return { label: "Low stock", cls: "pending", style: "" };
    }
    return { label: "In stock", cls: "paid", style: "" };
}

async function loadInventory() {
    pageContent.innerHTML = `
        <div class="loading-state">Loading inventory...</div>
    `;

    try {
        const result = await apiRequest(API.inventory);

        if (!result.success) {
            throw new Error("Unable to load inventory.");
        }

        inventoryData = result.data;
        renderInventory(inventoryData);

    } catch (error) {
        if (currentPage !== "inventory") return;

        pageContent.innerHTML = `
            <div class="error-state">${escapeHTML(error.message)}</div>
        `;
    }
}

function renderInventoryRows() {
    const body = document.getElementById("inventory-rows");
    if (!body || !inventoryData) return;

    const items = inventoryData.items.filter(item => {
        const label = inventoryStatus(item).label;
        return inventoryFilter === "all" ||
            (inventoryFilter === "low" && label === "Low stock") ||
            (inventoryFilter === "out" && label === "Out of stock");
    });

    body.innerHTML = items.length
        ? items.map(item => {
            const status = inventoryStatus(item);
            return `
                <tr>
                    <td><strong>${escapeHTML(item.name)}</strong></td>
                    <td>${escapeHTML(item.category)}</td>
                    <td>${formatQty(item.quantity)} ${escapeHTML(item.unit)}</td>
                    <td>${formatQty(item.reorder_level)} ${escapeHTML(item.unit)}</td>
                    <td>${formatRM(item.cost_per_unit_sen)}</td>
                    <td>${formatRM(Math.round(item.quantity * item.cost_per_unit_sen))}</td>
                    <td>${escapeHTML(item.supplier_name || "—")}</td>
                    <td><span class="status ${status.cls}" style="${status.style}">${status.label}</span></td>
                </tr>
            `;
        }).join("")
        : `<tr><td colspan="8" class="empty-state">No ingredients to show.</td></tr>`;
}

function renderInventory(data) {
    if (currentPage !== "inventory") return;

    const summary = data.summary || {};
    const items = data.items || [];
    const suppliers = data.suppliers || [];
    const movements = data.movements || [];

    const attention = (summary.lowStockCount || 0) + (summary.outOfStockCount || 0);

    const itemOptions = items.map(item => `
        <option value="${item.id}">
            ${escapeHTML(item.name)} (${formatQty(item.quantity)} ${escapeHTML(item.unit)} in stock)
        </option>
    `).join("");

    const supplierOptions = suppliers.map(supplier => `
        <option value="${supplier.id}">${escapeHTML(supplier.name)}</option>
    `).join("");

    const movementRows = movements.length
        ? movements.map(movement => `
            <tr>
                <td>${formatDate(movement.created_at)}</td>
                <td><strong>${escapeHTML(movement.item_name)}</strong></td>
                <td>
                    <span class="status ${movement.movement_type === "stock_in" ? "paid" : movement.movement_type === "stock_out" ? "pending" : ""}">
                        ${escapeHTML(INVENTORY_TYPES[movement.movement_type] || movement.movement_type)}
                    </span>
                </td>
                <td>${formatQty(movement.quantity)} ${escapeHTML(movement.unit)}</td>
                <td>${movement.cost_per_unit_sen === null ? "—" : formatRM(movement.cost_per_unit_sen)}</td>
                <td>${escapeHTML(movement.reference || "—")}</td>
                <td>${escapeHTML(movement.recorded_by_name || "—")}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="7" class="empty-state">No stock movements recorded yet.</td></tr>`;

    const supplierRows = suppliers.length
        ? suppliers.map(supplier => `
            <tr>
                <td><strong>${escapeHTML(supplier.name)}</strong></td>
                <td>${escapeHTML(supplier.contact_person || "—")}</td>
                <td>${escapeHTML(supplier.phone || "—")}</td>
                <td>${escapeHTML(supplier.email || "—")}</td>
                <td>${escapeHTML(supplier.address || "—")}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="5" class="empty-state">No suppliers added yet.</td></tr>`;

    const summaryStyle = "cursor:pointer;font-weight:700;font-size:13px";

    pageContent.innerHTML = `
        <div class="page-intro">
            <div>
                <h2>Inventory Management</h2>
                <p>Track ingredients, stock levels and suppliers.</p>
            </div>
            <button class="button button-quiet" id="refresh-inventory" type="button">Refresh</button>
        </div>

        <section class="metric-grid">
            <article class="metric-card">
                <div class="metric-top"><span>Ingredients</span><span class="metric-symbol">▣</span></div>
                <div class="metric-value">${summary.itemCount || 0}</div>
                <div class="metric-note">Active ingredients</div>
            </article>
            <article class="metric-card">
                <div class="metric-top"><span>Low stock</span><span class="metric-symbol">!</span></div>
                <div class="metric-value">${summary.lowStockCount || 0}</div>
                <div class="metric-note">At or below reorder level</div>
            </article>
            <article class="metric-card">
                <div class="metric-top"><span>Out of stock</span><span class="metric-symbol">×</span></div>
                <div class="metric-value">${summary.outOfStockCount || 0}</div>
                <div class="metric-note">Needs restocking</div>
            </article>
            <article class="metric-card">
                <div class="metric-top"><span>Stock value</span><span class="metric-symbol">RM</span></div>
                <div class="metric-value">${formatRM(summary.stockValueSen)}</div>
                <div class="metric-note">Quantity × cost per unit</div>
            </article>
        </section>

        ${attention ? `
            <div class="finance-note">
                Attention: ${summary.outOfStockCount || 0} ingredient(s) out of stock
                and ${summary.lowStockCount || 0} running low.
            </div>
        ` : ""}

        <article class="panel" style="margin-top:16px">
            <div class="panel-header">
                <h3>Ingredient Stock</h3>
                <select id="inventory-filter" style="min-height:34px;padding:6px 10px;border:1px solid #d9e1e9;border-radius:8px;background:white">
                    <option value="all">All ingredients</option>
                    <option value="low">Low stock only</option>
                    <option value="out">Out of stock only</option>
                </select>
            </div>
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Ingredient</th><th>Category</th><th>In stock</th>
                            <th>Reorder level</th><th>Cost / unit</th><th>Value</th>
                            <th>Supplier</th><th>Status</th>
                        </tr>
                    </thead>
                    <tbody id="inventory-rows"></tbody>
                </table>
            </div>
        </article>

        <details class="panel" style="margin-top:16px" open>
            <summary style="${summaryStyle}">Record Stock Movement</summary>
            <form id="movement-form" class="form-stack">
                <label for="movement-item">Ingredient</label>
                <select id="movement-item" required style="${FIELD_STYLE}">
                    <option value="">${items.length ? "Select ingredient" : "Add an ingredient first"}</option>
                    ${itemOptions}
                </select>

                <label for="movement-type">Movement type</label>
                <select id="movement-type" style="${FIELD_STYLE}">
                    <option value="stock_in">Stock in (received new stock)</option>
                    <option value="stock_out">Stock out (used, wasted or removed)</option>
                    <option value="adjustment">Adjustment (stock count correction)</option>
                </select>

                <label for="movement-quantity">Quantity <span id="movement-unit"></span></label>
                <input id="movement-quantity" type="number" min="0" step="any" placeholder="Example: 5" required>

                <div id="movement-cost-wrap">
                    <label for="movement-cost">Cost per unit in RM (optional)</label>
                    <input id="movement-cost" type="number" min="0" step="0.01" placeholder="Example: 12.50">
                </div>

                <label for="movement-reference">Reference (optional)</label>
                <input id="movement-reference" type="text" maxlength="100" placeholder="Invoice or delivery note number">

                <label for="movement-notes">Notes (optional)</label>
                <textarea id="movement-notes" rows="2" maxlength="500" style="${FIELD_STYLE};font:inherit;resize:vertical"></textarea>

                <button class="button button-primary" id="movement-submit" type="submit">Save Stock Movement</button>
                <p id="movement-message" class="form-message" role="alert"></p>
            </form>
        </details>

        <article class="panel" style="margin-top:16px">
            <div class="panel-header">
                <h3>Recent Stock Movements</h3>
                <span>Latest ${movements.length} records</span>
            </div>
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Date</th><th>Ingredient</th><th>Type</th><th>Quantity</th>
                            <th>Cost / unit</th><th>Reference</th><th>Recorded by</th>
                        </tr>
                    </thead>
                    <tbody>${movementRows}</tbody>
                </table>
            </div>
        </article>

        <details class="panel" style="margin-top:16px">
            <summary style="${summaryStyle}">Add New Ingredient</summary>
            <form id="item-form" class="form-stack">
                <label for="item-name">Ingredient name</label>
                <input id="item-name" type="text" maxlength="120" placeholder="Example: Chicken breast" required>

                <label for="item-category">Category</label>
                <input id="item-category" type="text" maxlength="60" list="item-categories" placeholder="Example: Meat" required>
                <datalist id="item-categories">
                    <option value="Meat"><option value="Seafood"><option value="Vegetables">
                    <option value="Dairy"><option value="Dry goods"><option value="Sauces &amp; condiments">
                    <option value="Beverages"><option value="Packaging"><option value="Other">
                </datalist>

                <label for="item-unit">Measurement unit</label>
                <input id="item-unit" type="text" maxlength="30" list="item-units" placeholder="Example: kg" required>
                <datalist id="item-units">
                    <option value="kg"><option value="g"><option value="L"><option value="ml">
                    <option value="pcs"><option value="pack"><option value="bottle"><option value="can">
                </datalist>

                <label for="item-quantity">Opening stock</label>
                <input id="item-quantity" type="number" min="0" step="any" value="0">

                <label for="item-reorder">Low-stock level (alert when stock reaches this)</label>
                <input id="item-reorder" type="number" min="0" step="any" value="0">

                <label for="item-cost">Cost per unit in RM</label>
                <input id="item-cost" type="number" min="0" step="0.01" placeholder="Example: 12.50">

                <label for="item-supplier">Supplier (optional)</label>
                <select id="item-supplier" style="${FIELD_STYLE}">
                    <option value="">No supplier</option>
                    ${supplierOptions}
                </select>

                <button class="button button-primary" id="item-submit" type="submit">Save Ingredient</button>
                <p id="item-message" class="form-message" role="alert"></p>
            </form>
        </details>

        <details class="panel" style="margin-top:16px">
            <summary style="${summaryStyle}">Add New Supplier</summary>
            <form id="supplier-form" class="form-stack">
                <label for="supplier-name">Supplier name</label>
                <input id="supplier-name" type="text" maxlength="120" required>

                <label for="supplier-contact">Contact person (optional)</label>
                <input id="supplier-contact" type="text" maxlength="120">

                <label for="supplier-phone">Phone (optional)</label>
                <input id="supplier-phone" type="tel" maxlength="40">

                <label for="supplier-email">Email (optional)</label>
                <input id="supplier-email" type="email" maxlength="254">

                <label for="supplier-address">Address (optional)</label>
                <input id="supplier-address" type="text" maxlength="300">

                <label for="supplier-notes">Notes (optional)</label>
                <input id="supplier-notes" type="text" maxlength="500">

                <button class="button button-primary" id="supplier-submit" type="submit">Save Supplier</button>
                <p id="supplier-message" class="form-message" role="alert"></p>
            </form>
        </details>

        <article class="panel" style="margin-top:16px">
            <div class="panel-header">
                <h3>Suppliers</h3>
                <span>${suppliers.length} active</span>
            </div>
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr><th>Name</th><th>Contact</th><th>Phone</th><th>Email</th><th>Address</th></tr>
                    </thead>
                    <tbody>${supplierRows}</tbody>
                </table>
            </div>
        </article>
    `;

    // Ingredient table + filter
    const filter = document.getElementById("inventory-filter");
    filter.value = inventoryFilter;
    filter.addEventListener("change", function() {
        inventoryFilter = this.value;
        renderInventoryRows();
    });
    renderInventoryRows();

    document.getElementById("refresh-inventory")
        .addEventListener("click", loadInventory);

    // Movement form: show the unit, and only ask for cost on stock in
    const itemSelect = document.getElementById("movement-item");
    const typeSelect = document.getElementById("movement-type");

    function updateMovementForm() {
        const item = items.find(entry => String(entry.id) === itemSelect.value);
        document.getElementById("movement-unit").textContent =
            item ? "(" + item.unit + ")" : "";
        document.getElementById("movement-cost-wrap").hidden =
            typeSelect.value !== "stock_in";
    }

    itemSelect.addEventListener("change", updateMovementForm);
    typeSelect.addEventListener("change", updateMovementForm);
    updateMovementForm();

    document.getElementById("movement-form")
        .addEventListener("submit", submitInventoryMovement);
    document.getElementById("item-form")
        .addEventListener("submit", submitInventoryItem);
    document.getElementById("supplier-form")
        .addEventListener("submit", submitInventorySupplier);
}

// Sends one inventory form to the Worker, then reloads the page data.
async function saveInventoryForm(url, body, prefix, buttonLabel) {
    const button = document.getElementById(prefix + "-submit");
    const message = document.getElementById(prefix + "-message");

    button.disabled = true;
    button.textContent = "Saving...";
    showMessage(message, "");

    try {
        const result = await apiRequest(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });

        if (!result.success) {
            throw new Error("Unable to save. Please try again.");
        }

        alert(result.message || "Saved successfully.");
        await loadInventory();

    } catch (error) {
        showMessage(message, error.message);
        button.disabled = false;
        button.textContent = buttonLabel;
    }
}

function submitInventoryMovement(event) {
    event.preventDefault();

    const message = document.getElementById("movement-message");
    const itemId = Number(document.getElementById("movement-item").value);
    const movementType = document.getElementById("movement-type").value;
    const quantityText = document.getElementById("movement-quantity").value.trim();
    const quantity = Number(quantityText);
    const costText = document.getElementById("movement-cost").value;
    const item = inventoryData.items.find(entry => entry.id === itemId);

    if (!item) {
        showMessage(message, "Select an ingredient.");
        return;
    }

    if (
        quantityText === "" || !Number.isFinite(quantity) || quantity < 0 ||
        (movementType !== "adjustment" && quantity <= 0)
    ) {
        showMessage(message, "Enter a valid quantity.");
        return;
    }

    let costPerUnitSen = null;

    if (movementType === "stock_in" && costText.trim() !== "") {
        costPerUnitSen = parseCostToSen(costText);

        if (costPerUnitSen === null) {
            showMessage(message, "Enter a valid cost in RM, such as 12.50.");
            return;
        }
    }

    if (movementType === "stock_out" && quantity > item.quantity) {
        showMessage(
            message,
            `Not enough stock. Only ${formatQty(item.quantity)} ${item.unit} available.`
        );
        return;
    }

    if (!confirm(
        `Record ${INVENTORY_TYPES[movementType].toLowerCase()} of ${formatQty(quantity)} ${item.unit} for ${item.name}?`
    )) {
        return;
    }

    saveInventoryForm(API.inventoryMovements, {
        itemId,
        movementType,
        quantity,
        costPerUnitSen,
        reference: document.getElementById("movement-reference").value.trim(),
        notes: document.getElementById("movement-notes").value.trim()
    }, "movement", "Save Stock Movement");
}

function submitInventoryItem(event) {
    event.preventDefault();

    const message = document.getElementById("item-message");
    const name = document.getElementById("item-name").value.trim();
    const category = document.getElementById("item-category").value.trim();
    const unit = document.getElementById("item-unit").value.trim();
    const initialQuantity = Number(document.getElementById("item-quantity").value || 0);
    const reorderLevel = Number(document.getElementById("item-reorder").value || 0);
    const costPerUnitSen = parseCostToSen(document.getElementById("item-cost").value);
    const supplierValue = document.getElementById("item-supplier").value;

    if (!name || !category || !unit) {
        showMessage(message, "Enter the ingredient name, category and unit.");
        return;
    }

    if (
        !Number.isFinite(initialQuantity) || initialQuantity < 0 ||
        !Number.isFinite(reorderLevel) || reorderLevel < 0
    ) {
        showMessage(message, "Stock quantities cannot be negative.");
        return;
    }

    if (costPerUnitSen === null) {
        showMessage(message, "Enter a valid cost in RM, such as 12.50.");
        return;
    }

    saveInventoryForm(API.inventoryItems, {
        name,
        category,
        unit,
        initialQuantity,
        reorderLevel,
        costPerUnitSen,
        supplierId: supplierValue ? Number(supplierValue) : null
    }, "item", "Save Ingredient");
}

function submitInventorySupplier(event) {
    event.preventDefault();

    const message = document.getElementById("supplier-message");
    const name = document.getElementById("supplier-name").value.trim();

    if (!name) {
        showMessage(message, "Enter the supplier name.");
        return;
    }

    saveInventoryForm(API.inventorySuppliers, {
        name,
        contactPerson: document.getElementById("supplier-contact").value.trim(),
        phone: document.getElementById("supplier-phone").value.trim(),
        email: document.getElementById("supplier-email").value.trim(),
        address: document.getElementById("supplier-address").value.trim(),
        notes: document.getElementById("supplier-notes").value.trim()
    }, "supplier", "Save Supplier");
}


// ==========================================
// BUSINESS REPORTS
// Uses the existing Sales (analytics), Finance and Inventory APIs.
// Every report is built into the same simple structure, so the
// on-screen view, the CSV file and the PDF all show the same data.
// ==========================================

const REPORT_TYPES = {
    sales: "Sales Report",
    finance: "Expense & Profit Report",
    inventory: "Inventory Report"
};

const REPORT_PERIODS = {
    today: "Today",
    week: "Weekly",
    month: "Monthly",
    all: "All time"
};

let reportType = "sales";
let reportPeriod = "month";
let currentReport = null;
let reportRequestId = 0;

// Money cell: "t" is shown on screen/PDF, "c" is the plain number for CSV.
function moneyCell(sen) {
    return {
        t: formatRM(sen),
        c: (Number(sen || 0) / 100).toFixed(2)
    };
}

function percentText(value) {
    if (value === null || value === undefined) return "—";
    return (value > 0 ? "+" : "") + Number(value).toFixed(1) + "%";
}

function reportDay(value) {
    const text = String(value || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return String(value || "—");

    return new Date(text + "T00:00:00Z").toLocaleDateString("en-MY", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC"
    });
}

function reportTrendLabel(value) {
    if (/^\d{4}-\d{2}$/.test(value)) {
        return new Date(value + "-01T00:00:00Z").toLocaleDateString("en-MY", {
            month: "long",
            year: "numeric",
            timeZone: "UTC"
        });
    }
    return reportDay(value);
}

function reportPeriodLabel(period, data) {
    if (period === "all") return "All time";

    let endDate = data.endDate;

    // Weekly = Monday to Sunday. Monthly = 1st to last day of the month.
    if (period === "week") {
        endDate = new Date(
            new Date(data.startDate + "T00:00:00Z").getTime() + 6 * 86400000
        ).toISOString().slice(0, 10);
    }

    if (period === "month") {
        const [year, month] = data.startDate.split("-").map(Number);
        endDate = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
    }

    const range = data.startDate === endDate
        ? reportDay(data.startDate)
        : reportDay(data.startDate) + " – " + reportDay(endDate);

    return REPORT_PERIODS[period] + " (" + range + ")";
}

// ---------- Build each report ----------

async function buildSalesReport(period) {
    const result = await apiRequest(
        `${API.analytics}?${new URLSearchParams({ period })}`
    );

    if (!result.success) throw new Error("Unable to load sales data.");

    const data = result.data;
    const s = data.summary || {};
    const monthly = period === "year" || period === "all";

    const notes = [
        "Includes real, paid, non-cancelled orders only. Test orders and unpaid orders are excluded."
    ];

    if (data.comparison) {
        notes.push(
            "Previous period used for comparison: " +
            reportDay(data.comparison.startDate) + " – " +
            reportDay(data.comparison.endDate) + "."
        );
    }

    return {
        title: "Sales Report",
        period: reportPeriodLabel(period, data),
        sections: [
            {
                heading: "Summary",
                columns: ["Measure", "Value"],
                right: [1],
                rows: [
                    ["Paid orders", String(s.paidOrderCount || 0)],
                    ["Total sales", moneyCell(s.paidSalesSen)],
                    ["Average order value", moneyCell(s.averageOrderValueSen)],
                    ["Sales vs previous period", percentText(s.salesChangePercent)],
                    ["Orders vs previous period", percentText(s.orderCountChangePercent)]
                ]
            },
            {
                heading: monthly ? "Monthly sales" : "Daily sales",
                columns: [monthly ? "Month" : "Date", "Orders", "Sales"],
                right: [1, 2],
                rows: (data.salesTrend || []).map(row => [
                    reportTrendLabel(row.date),
                    row.orderCount,
                    moneyCell(row.salesSen)
                ])
            },
            {
                heading: "Best-selling items (top 10)",
                columns: ["#", "Item", "Category", "Qty sold", "Revenue"],
                right: [0, 3, 4],
                rows: (data.bestSellers || []).map((row, index) => [
                    index + 1,
                    row.itemName,
                    row.category,
                    row.quantitySold,
                    moneyCell(row.revenueSen)
                ])
            },
            {
                heading: "Sales by category",
                columns: ["Category", "Qty sold", "Revenue"],
                right: [1, 2],
                rows: (data.categoryPerformance || []).map(row => [
                    row.category,
                    row.quantitySold,
                    moneyCell(row.revenueSen)
                ])
            }
        ],
        notes
    };
}

async function buildFinanceReport(period) {
    const result = await apiRequest(
        `${API.finance}?${new URLSearchParams({ period })}`
    );

    if (!result.success) throw new Error("Unable to load financial data.");

    const data = result.data;
    const s = data.summary || {};
    const expenses = data.expenses || [];
    const totalExpenses = Number(s.expensesSen || 0);

    const notes = [
        "Cash-basis management estimate: cash surplus = payments received − refunds − recorded expenses. " +
        "This is not a full statutory profit statement. Taxes, stock valuation, depreciation and unrecorded expenses are not included."
    ];

    if (Number(s.expenseCount || 0) > expenses.length) {
        notes.push(
            `The expense list shows the latest ${expenses.length} of ${s.expenseCount} expenses. ` +
            "All totals include every expense."
        );
    }

    return {
        title: "Expense & Profit Report",
        period: reportPeriodLabel(period, data),
        sections: [
            {
                heading: "Summary",
                columns: ["Measure", "Value"],
                right: [1],
                rows: [
                    ["Payments received", moneyCell(s.grossRevenueSen)],
                    ["Refunds", moneyCell(s.refundedSen)],
                    ["Net revenue", moneyCell(s.netRevenueSen)],
                    ["Expenses", moneyCell(s.expensesSen)],
                    ["Cash surplus", moneyCell(s.profitSen)],
                    ["Unpaid orders (outstanding)", moneyCell(s.outstandingSen)],
                    ["Number of unpaid orders", String(s.outstandingCount || 0)]
                ]
            },
            {
                heading: "Expenses by category",
                columns: ["Category", "Records", "Total", "Share"],
                right: [1, 2, 3],
                rows: (data.categoryTotals || []).map(item => [
                    categoryName(item.category),
                    Number(item.transaction_count || 0),
                    moneyCell(item.total_sen),
                    totalExpenses > 0
                        ? (Number(item.total_sen || 0) / totalExpenses * 100).toFixed(1) + "%"
                        : "—"
                ])
            },
            {
                heading: "Expense records",
                columns: ["Date", "Category", "Description", "Supplier", "Method", "Reference", "Amount"],
                right: [6],
                rows: expenses.map(expense => [
                    reportDay(expense.expense_date),
                    categoryName(expense.category),
                    expense.description || "—",
                    expense.supplier || "—",
                    expense.payment_method ? methodName(expense.payment_method) : "—",
                    expense.reference || "—",
                    moneyCell(expense.amount_sen)
                ])
            }
        ],
        notes
    };
}

async function buildInventoryReport() {
    const result = await apiRequest(API.inventory);

    if (!result.success) throw new Error("Unable to load inventory data.");

    const data = result.data;
    const s = data.summary || {};
    const items = data.items || [];
    const movements = data.movements || [];

    const restock = items
        .filter(item => inventoryStatus(item).label !== "In stock")
        .sort((a, b) => a.quantity - b.quantity);

    const sections = [
        {
            heading: "Summary",
            columns: ["Measure", "Value"],
            right: [1],
            rows: [
                ["Active ingredients", String(s.itemCount || 0)],
                ["Low stock", String(s.lowStockCount || 0)],
                ["Out of stock", String(s.outOfStockCount || 0)],
                ["Total stock value", moneyCell(s.stockValueSen)]
            ]
        }
    ];

    if (restock.length) {
        sections.push({
            heading: "Needs restocking",
            columns: ["Ingredient", "In stock", "Reorder level", "Supplier", "Status"],
            right: [1, 2],
            rows: restock.map(item => [
                item.name,
                formatQty(item.quantity) + " " + item.unit,
                formatQty(item.reorder_level) + " " + item.unit,
                item.supplier_name || "—",
                inventoryStatus(item).label
            ])
        });
    }

    sections.push(
        {
            heading: "Stock levels",
            columns: ["Ingredient", "Category", "In stock", "Reorder level", "Cost / unit", "Value", "Supplier", "Status"],
            right: [2, 3, 4, 5],
            rows: items.map(item => [
                item.name,
                item.category,
                formatQty(item.quantity) + " " + item.unit,
                formatQty(item.reorder_level) + " " + item.unit,
                moneyCell(item.cost_per_unit_sen),
                moneyCell(Math.round(item.quantity * item.cost_per_unit_sen)),
                item.supplier_name || "—",
                inventoryStatus(item).label
            ])
        },
        {
            heading: "Recent stock movements (latest 50)",
            columns: ["Date", "Ingredient", "Type", "Quantity", "Cost / unit", "Reference", "Recorded by"],
            right: [3, 4],
            rows: movements.map(movement => [
                formatDate(movement.created_at),
                movement.item_name,
                INVENTORY_TYPES[movement.movement_type] || movement.movement_type,
                formatQty(movement.quantity) + " " + movement.unit,
                movement.cost_per_unit_sen === null ? "—" : moneyCell(movement.cost_per_unit_sen),
                movement.reference || "—",
                movement.recorded_by_name || "—"
            ])
        }
    );

    return {
        title: "Inventory Report",
        period: "Stock position on " + formatDate(new Date().toISOString()),
        sections,
        notes: ["Stock value = quantity × cost per unit. Low stock means at or below the reorder level."]
    };
}

async function buildReport(type, period) {
    let report;

    if (type === "finance") report = await buildFinanceReport(period);
    else if (type === "inventory") report = await buildInventoryReport();
    else report = await buildSalesReport(period);

    report.generated = formatDate(new Date().toISOString());

    if (type !== "inventory" && (period === "week" || period === "month")) {
        report.notes.push(
            "This report covers the full week or month shown. Figures include everything recorded up to the time it was generated."
        );
    }

    report.fileName = `urban-bites-${type}-report-` +
        (type === "inventory" ? "" : period + "-") + todayMY();

    return report;
}

// ---------- Show a report (screen, CSV, PDF) ----------

function reportCell(cell) {
    if (cell && typeof cell === "object") return cell.t;
    if (typeof cell === "number") {
        return cell.toLocaleString("en-MY", { maximumFractionDigits: 3 });
    }
    return String(cell ?? "—");
}

function reportTableHTML(section) {
    const right = section.right || [];
    const align = index => right.includes(index) ? ' style="text-align:right"' : "";

    const head = section.columns
        .map((column, index) => `<th${align(index)}>${escapeHTML(column)}</th>`)
        .join("");

    const body = section.rows.length
        ? section.rows.map(row => `
            <tr>${row.map((cell, index) =>
                `<td${align(index)}>${escapeHTML(reportCell(cell))}</td>`
            ).join("")}</tr>
        `).join("")
        : `<tr><td colspan="${section.columns.length}">No records for this period.</td></tr>`;

    return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function reportScreenHTML(report) {
    return `
        <article class="panel">
            <div class="panel-header">
                <h3>${escapeHTML(report.title)}</h3>
                <span>${escapeHTML(report.period)}</span>
            </div>
            <p class="muted" style="margin:0;font-size:11px">
                Generated ${escapeHTML(report.generated)}
            </p>
        </article>

        ${report.sections.map(section => `
            <article class="panel" style="margin-top:16px">
                <div class="panel-header">
                    <h3>${escapeHTML(section.heading)}</h3>
                </div>
                <div class="table-wrap">${reportTableHTML(section)}</div>
            </article>
        `).join("")}

        <div class="finance-note">
            ${report.notes.map(note => `<div>${escapeHTML(note)}</div>`).join("")}
        </div>
    `;
}

function reportPrintHTML(report) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHTML(report.fileName)}</title>
<style>
@page { margin: 14mm; }
body { margin: 0; color: #1c2b39; font: 12px/1.45 Arial, Helvetica, sans-serif; }
.brand { color: #5b6b7b; font-size: 11px; font-weight: 700; letter-spacing: .12em; }
h1 { margin: 4px 0 2px; font-size: 22px; }
.meta { margin: 0 0 12px; color: #667687; }
h2 { margin: 20px 0 6px; font-size: 14px; break-after: avoid; }
table { width: 100%; border-collapse: collapse; }
th { padding: 6px; background: #172f46; color: #fff; font-size: 10px; letter-spacing: .04em;
     text-align: left; text-transform: uppercase;
     -webkit-print-color-adjust: exact; print-color-adjust: exact; }
td { padding: 6px; border-bottom: 1px solid #dde3ea; vertical-align: top; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
.note { margin-top: 18px; padding: 10px; border: 1px solid #e3d9bd; background: #fffaf0; font-size: 11px; }
</style>
</head>
<body>
<div class="brand">URBAN BITES · RESTAURANT MANAGEMENT</div>
<h1>${escapeHTML(report.title)}</h1>
<p class="meta">${escapeHTML(report.period)} · Generated ${escapeHTML(report.generated)}</p>
${report.sections.map(section => `
<h2>${escapeHTML(section.heading)}</h2>
${reportTableHTML(section)}
`).join("")}
<div class="note">${report.notes.map(note => `<div>${escapeHTML(note)}</div>`).join("")}</div>
</body>
</html>`;
}

function reportCSV(report) {
    const clean = value => {
        let text = value && typeof value === "object"
            ? value.c
            : String(value ?? "");

        // Stops spreadsheet programs from running text that starts with = + - @
        if (!/^[+-]?\d+(\.\d+)?%?$/.test(text) && /^[=+\-@]/.test(text)) {
            text = "'" + text;
        }

        return /[",\r\n]/.test(text)
            ? '"' + text.replace(/"/g, '""') + '"'
            : text;
    };

    const lines = [];
    const add = row => lines.push(row.map(clean).join(","));

    add(["Urban Bites - " + report.title]);
    add(["Period", report.period]);
    add(["Generated", report.generated]);
    add(["All money amounts are in Malaysian Ringgit (RM)."]);
    lines.push("");

    report.sections.forEach(section => {
        add([section.heading]);
        add(section.columns);
        section.rows.forEach(add);
        lines.push("");
    });

    report.notes.forEach(note => add(["Note", note]));

    return "\uFEFF" + lines.join("\r\n");
}

function downloadReportCSV() {
    if (!currentReport) return;

    const blob = new Blob([reportCSV(currentReport)], {
        type: "text/csv;charset=utf-8"
    });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = currentReport.fileName + ".csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function printReport() {
    if (!currentReport) return;

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups for this website, then try again.");
        return;
    }

    printWindow.document.write(reportPrintHTML(currentReport));
    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => printWindow.print(), 400);
}

// ---------- Reports page ----------

async function generateReport() {
    const requestId = ++reportRequestId;
    const output = document.getElementById("report-output");
    const csvButton = document.getElementById("report-csv");
    const pdfButton = document.getElementById("report-pdf");

    currentReport = null;
    csvButton.disabled = true;
    pdfButton.disabled = true;

    output.innerHTML = `<div class="loading-state">Preparing report...</div>`;

    try {
        const report = await buildReport(reportType, reportPeriod);

        if (requestId !== reportRequestId || currentPage !== "reports") return;

        currentReport = report;
        output.innerHTML = reportScreenHTML(report);
        csvButton.disabled = false;
        pdfButton.disabled = false;

    } catch (error) {
        if (requestId !== reportRequestId || currentPage !== "reports") return;

        output.innerHTML = `
            <div class="error-state">${escapeHTML(error.message)}</div>
        `;
    }
}

function loadReports() {
    const typeOptions = Object.entries(REPORT_TYPES).map(([value, label]) =>
        `<option value="${value}">${escapeHTML(label)}</option>`
    ).join("");

    const periodOptions = Object.entries(REPORT_PERIODS).map(([value, label]) =>
        `<option value="${value}">${escapeHTML(label)}</option>`
    ).join("");

    const labelStyle = "display:block;margin-bottom:6px;font-size:12px;font-weight:700;color:#3d4b59";

    pageContent.innerHTML = `
        <div class="page-intro">
            <div>
                <h2>Business Reports</h2>
                <p>Create a report, download it as CSV, or save it as a PDF.</p>
            </div>
        </div>

        <article class="panel">
            <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end">
                <div style="flex:1;min-width:200px">
                    <label for="report-type" style="${labelStyle}">Report</label>
                    <select id="report-type" style="${FIELD_STYLE}">${typeOptions}</select>
                </div>

                <div id="report-period-wrap" style="flex:1;min-width:160px">
                    <label for="report-period" style="${labelStyle}">Period</label>
                    <select id="report-period" style="${FIELD_STYLE}">${periodOptions}</select>
                </div>

                <div style="display:flex;gap:8px;flex-wrap:wrap">
                    <button class="button button-quiet" id="report-csv" type="button"
                        style="min-height:44px" disabled>Download CSV</button>
                    <button class="button button-primary" id="report-pdf" type="button"
                        style="min-height:44px;margin-top:0" disabled>Save as PDF</button>
                </div>
            </div>

            <p class="muted" style="margin:12px 0 0;font-size:11px">
                Save as PDF opens your browser’s print window. Choose “Save as PDF” as the destination.
            </p>
        </article>

        <div id="report-output" style="margin-top:16px"></div>
    `;

    const typeSelect = document.getElementById("report-type");
    const periodSelect = document.getElementById("report-period");
    const periodWrap = document.getElementById("report-period-wrap");

    typeSelect.value = reportType;
    periodSelect.value = reportPeriod;
    periodWrap.hidden = reportType === "inventory";

    typeSelect.addEventListener("change", function() {
        reportType = this.value;
        periodWrap.hidden = reportType === "inventory";
        generateReport();
    });

    periodSelect.addEventListener("change", function() {
        reportPeriod = this.value;
        generateReport();
    });

    document.getElementById("report-csv")
        .addEventListener("click", downloadReportCSV);
    document.getElementById("report-pdf")
        .addEventListener("click", printReport);

    generateReport();
}


// ==========================================
// URBAN BITES AI ASSISTANT
// Cloudflare Workers AI + secure owner-only API
// ==========================================

const AI_TOOL_LABELS = {
    quotation: "Quotation",
    invoice: "Invoice",
    letter: "Business Letter",
    report: "Business Report",
    pdf: "PDF Reader"
};

async function loadAIAssistant() {
    // Load saved restaurant details so quotation/invoice forms can start prefilled.
    if (!settingsData) {
        try {
            const settingsResult = await apiRequest(API.settings);
            if (settingsResult.success && settingsResult.data) settingsData = settingsResult.data;
        } catch (error) {
            // AI drafting remains available even before the Settings migration is installed.
        }
    }
    if (currentPage === "ai") renderAIAssistant();
}

function aiField(id, label, options = {}) {
    const type = options.type || "text";
    const value = options.value || "";
    const placeholder = options.placeholder || "";
    const required = options.required ? "required" : "";
    const maxLength = options.maxLength || 180;
    const rows = options.rows || 0;
    const labelHtml = `<label class="ai-field-label" for="${id}">${escapeHTML(label)}</label>`;

    if (rows) {
        return `<div class="ai-field">${labelHtml}<textarea class="ai-input" id="${id}" rows="${rows}" maxlength="${maxLength}" placeholder="${escapeHTML(placeholder)}" ${required}>${escapeHTML(value)}</textarea></div>`;
    }

    return `<div class="ai-field">${labelHtml}<input class="ai-input" id="${id}" type="${type}" value="${escapeHTML(value)}" maxlength="${maxLength}" placeholder="${escapeHTML(placeholder)}" ${required}></div>`;
}

function aiCommercialFormHTML() {
    const isQuote = aiTool === "quotation";
    const title = isQuote ? "Create a quotation" : "Create an invoice";
    const helper = isQuote
        ? "Prepare a clear price quotation for a customer."
        : "Prepare a professional customer invoice.";
    const dateLabel = isQuote ? "Quotation valid until" : "Payment due date";

    return `
        <div class="ai-form-heading"><div><h3>${title}</h3><p>${helper}</p></div></div>
        <form id="ai-document-form" class="ai-form">
            <div class="ai-section-label">Restaurant details</div>
            <div class="ai-form-grid">
                ${aiField("ai-business-name", "Business name", { value: settingsData?.restaurant?.restaurant_name || "Urban Bites", required: true, maxLength: 100 })}
                ${aiField("ai-business-phone", "Business phone", { value: settingsData?.restaurant?.phone || "", placeholder: "Optional contact number", maxLength: 40 })}
                ${aiField("ai-business-email", "Business email", { type: "email", value: settingsData?.restaurant?.email || "", placeholder: "Optional email address", maxLength: 254 })}
                ${aiField("ai-business-address", "Business address", { value: settingsData?.restaurant?.address || "", placeholder: "Restaurant address", maxLength: 250 })}
            </div>

            <div class="ai-section-label">Customer details</div>
            <div class="ai-form-grid">
                ${aiField("ai-customer-name", "Customer / company name", { required: true, maxLength: 120 })}
                ${aiField("ai-customer-contact", "Customer contact", { placeholder: "Phone or email (optional)", maxLength: 160 })}
                ${aiField("ai-customer-address", "Customer address", { placeholder: "Optional billing address", maxLength: 250 })}
                ${aiField("ai-document-date", "Document date", { type: "date", value: todayMY(), required: true })}
                ${aiField("ai-valid-date", dateLabel, { type: "date" })}
                ${aiField("ai-reference", "Reference / PO number", { placeholder: "Optional reference", maxLength: 80 })}
            </div>

            <div class="ai-section-label">Items and pricing</div>
            <div class="ai-field">
                <label class="ai-field-label" for="ai-items">Enter one item per line</label>
                <textarea class="ai-input ai-items-input" id="ai-items" rows="5" required placeholder="Example format:\nChicken Chop | 2 | 18.00\nFresh Juice | 3 | 6.50\n\nFormat: Item name | Quantity | Unit price in RM"></textarea>
                <p class="ai-help">Use the format: item name | quantity | unit price (RM). The system calculates totals automatically. No tax or discount is added.</p>
            </div>

            <div class="ai-field">
                <label class="ai-field-label" for="ai-instructions">Additional instructions / terms</label>
                <textarea class="ai-input" id="ai-instructions" rows="3" maxlength="1800" placeholder="Example: Mention that the quotation is valid for 14 days. Payment by bank transfer."></textarea>
            </div>

            <div id="ai-form-message" class="form-message" role="alert"></div>
            <button class="button button-primary ai-submit" id="ai-generate-button" type="submit">✦ Generate ${isQuote ? "quotation" : "invoice"}</button>
        </form>
    `;
}

function aiWritingFormHTML() {
    const isLetter = aiTool === "letter";
    return `
        <div class="ai-form-heading"><div><h3>${isLetter ? "Write a business letter" : "Prepare a business report"}</h3><p>${isLetter ? "Draft a professional letter for a customer, supplier or business contact." : "Turn your notes into a structured business report."}</p></div></div>
        <form id="ai-document-form" class="ai-form">
            <div class="ai-form-grid">
                ${aiField("ai-document-title", isLetter ? "Subject / letter title" : "Report title", { required: true, maxLength: 160, placeholder: isLetter ? "Example: Supplier payment follow-up" : "Example: Monthly restaurant operations report" })}
                ${aiField("ai-recipient", isLetter ? "Recipient name / company" : "Prepared for (optional)", { maxLength: 160, placeholder: "Name or company" })}
                <div class="ai-field">
                    <label class="ai-field-label" for="ai-tone">Writing tone</label>
                    <select class="ai-input" id="ai-tone">
                        <option value="professional">Professional</option>
                        <option value="formal">Formal</option>
                        <option value="friendly">Friendly and polite</option>
                        <option value="concise">Short and direct</option>
                    </select>
                </div>
                <div class="ai-field">
                    <label class="ai-field-label" for="ai-language">Language</label>
                    <select class="ai-input" id="ai-language">
                        <option value="English">English</option>
                        <option value="Bahasa Melayu">Bahasa Melayu</option>
                    </select>
                </div>
            </div>
            <div class="ai-field">
                <label class="ai-field-label" for="ai-brief">Information and points to include</label>
                <textarea class="ai-input" id="ai-brief" rows="9" maxlength="6000" required placeholder="Write your main points here. Include relevant dates, figures, names and background. The AI will organise them into a professional document."></textarea>
            </div>
            <div id="ai-form-message" class="form-message" role="alert"></div>
            <button class="button button-primary ai-submit" id="ai-generate-button" type="submit">✦ Generate ${isLetter ? "letter" : "report"}</button>
        </form>
    `;
}

function aiPdfFormHTML() {
    return `
        <div class="ai-form-heading"><div><h3>Read and summarise a PDF</h3><p>Upload a PDF document and let the assistant extract its contents and prepare a useful summary.</p></div></div>
        <form id="ai-pdf-form" class="ai-form">
            <div class="ai-upload-box">
                <div class="ai-upload-symbol">⇧</div>
                <strong>Select a PDF document</strong>
                <p>PDF only · Maximum file size 8 MB</p>
                <input id="ai-pdf-file" type="file" accept="application/pdf,.pdf" required>
            </div>
            <div class="ai-field">
                <label class="ai-field-label" for="ai-pdf-focus">What should the AI focus on? (optional)</label>
                <textarea class="ai-input" id="ai-pdf-focus" rows="3" maxlength="1000" placeholder="Example: Summarise the payment terms, important dates and actions required."></textarea>
            </div>
            <div id="ai-pdf-message" class="form-message" role="alert"></div>
            <button class="button button-primary ai-submit" id="ai-pdf-button" type="submit">✦ Read and summarise PDF</button>
        </form>
    `;
}

function renderAIAssistant() {
    if (currentPage !== "ai") return;

    const tools = [
        ["quotation", "Quotation", "▤", "Price proposal"],
        ["invoice", "Invoice", "▧", "Customer billing"],
        ["letter", "Business Letter", "✉", "Formal writing"],
        ["report", "Business Report", "▥", "Structured reports"],
        ["pdf", "PDF Reader", "PDF", "Read documents"]
    ];

    pageContent.innerHTML = `
        <div class="ai-hero">
            <div class="ai-hero-mark">✦</div>
            <div><p class="eyebrow">URBAN BITES INTELLIGENCE</p><h2>AI Assistant</h2><p>Your administrative and document assistant, powered by Cloudflare Workers AI.</p></div>
        </div>
        <div class="ai-tool-grid">
            ${tools.map(([key, label, icon, description]) => `
                <button type="button" class="ai-tool-card ${aiTool === key ? "active" : ""}" data-ai-tool="${key}">
                    <span class="ai-tool-icon">${escapeHTML(icon)}</span>
                    <strong>${escapeHTML(label)}</strong>
                    <small>${escapeHTML(description)}</small>
                </button>
            `).join("")}
        </div>
        <div class="ai-workspace">
            <section class="panel ai-builder-panel">
                ${aiTool === "quotation" || aiTool === "invoice" ? aiCommercialFormHTML() : aiTool === "letter" || aiTool === "report" ? aiWritingFormHTML() : aiPdfFormHTML()}
            </section>
            <section class="panel ai-result-panel" id="ai-result-panel">
                <div class="ai-empty-result"><div class="ai-empty-icon">✦</div><h3>Your document will appear here</h3><p>Choose a tool, enter your information and generate a draft. You can review it before printing or saving it as PDF.</p></div>
            </section>
        </div>
        <div class="ai-disclaimer">AI-generated drafts may contain errors. Review all names, dates, terms and details before sending documents to customers. Financial totals in quotations and invoices are calculated by the website, not by AI.</div>
    `;

    pageContent.querySelectorAll("[data-ai-tool]").forEach(button => {
        button.addEventListener("click", () => {
            aiRequestId += 1; // Ignore any older response from the previous tool.
            aiTool = button.dataset.aiTool;
            aiCurrentDocument = null;
            renderAIAssistant();
        });
    });

    const documentForm = document.getElementById("ai-document-form");
    if (documentForm) documentForm.addEventListener("submit", submitAIGeneration);

    const pdfForm = document.getElementById("ai-pdf-form");
    if (pdfForm) pdfForm.addEventListener("submit", submitAIPdf);
}

function aiParseItems(rawText) {
    const lines = String(rawText || "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (!lines.length || lines.length > 30) {
        throw new Error("Enter between 1 and 30 line items.");
    }

    const items = lines.map((line, index) => {
        const parts = line.split("|").map(part => part.trim());
        if (parts.length !== 3) {
            throw new Error(`Line ${index + 1}: use Item name | Quantity | Unit price in RM.`);
        }
        const name = parts[0];
        const quantity = Number(parts[1]);
        const unitPriceSen = parseRMToSen(parts[2]);

        if (!name || name.length > 120) throw new Error(`Line ${index + 1}: enter an item name up to 120 characters.`);
        if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10000) throw new Error(`Line ${index + 1}: quantity must be a whole number from 1 to 10,000.`);
        if (unitPriceSen === null) throw new Error(`Line ${index + 1}: enter a valid unit price in RM.`);

        const subtotalSen = quantity * unitPriceSen;
        if (!Number.isSafeInteger(subtotalSen)) throw new Error(`Line ${index + 1}: subtotal is too large.`);
        return { name, quantity, unitPriceSen, subtotalSen };
    });

    const totalSen = items.reduce((sum, item) => sum + item.subtotalSen, 0);
    if (!Number.isSafeInteger(totalSen)) throw new Error("The total amount is too large.");
    return { items, totalSen };
}

function aiGetValue(id) {
    return (document.getElementById(id)?.value || "").trim();
}

async function submitAIGeneration(event) {
    event.preventDefault();
    const button = document.getElementById("ai-generate-button");
    const message = document.getElementById("ai-form-message");
    const requestId = ++aiRequestId;
    let details = {};
    let items = [];
    let totalSen = 0;

    try {
        if (aiTool === "quotation" || aiTool === "invoice") {
            details = {
                businessName: aiGetValue("ai-business-name"),
                businessPhone: aiGetValue("ai-business-phone"),
                businessEmail: aiGetValue("ai-business-email"),
                businessAddress: aiGetValue("ai-business-address"),
                customerName: aiGetValue("ai-customer-name"),
                customerContact: aiGetValue("ai-customer-contact"),
                customerAddress: aiGetValue("ai-customer-address"),
                documentDate: aiGetValue("ai-document-date"),
                referenceDate: aiGetValue("ai-valid-date"),
                reference: aiGetValue("ai-reference"),
                instructions: aiGetValue("ai-instructions")
            };
            if (!details.businessName || !details.customerName || !details.documentDate) {
                throw new Error("Complete the business name, customer name and document date.");
            }
            const parsed = aiParseItems(aiGetValue("ai-items"));
            items = parsed.items;
            totalSen = parsed.totalSen;
        } else {
            details = {
                title: aiGetValue("ai-document-title"),
                recipient: aiGetValue("ai-recipient"),
                tone: aiGetValue("ai-tone"),
                language: aiGetValue("ai-language"),
                brief: aiGetValue("ai-brief")
            };
            if (!details.title || !details.brief) throw new Error("Enter a document title and the information to include.");
        }
    } catch (error) {
        showMessage(message, error.message);
        return;
    }

    button.disabled = true;
    button.textContent = "Generating draft...";
    showMessage(message, "The AI is preparing your document. Please keep this page open.");

    try {
        const result = await apiRequest(API.aiGenerate, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                documentType: aiTool,
                details,
                items: items.map(item => ({ name: item.name, quantity: item.quantity, unitPrice: formatRM(item.unitPriceSen), subtotal: formatRM(item.subtotalSen) })),
                total: totalSen ? formatRM(totalSen) : ""
            })
        });

        if (!result.success || !result.content) throw new Error(result.message || "The AI could not generate the document.");
        if (requestId !== aiRequestId || currentPage !== "ai") return;

        const configuredPrefix = aiTool === "quotation"
            ? (settingsData?.preferences?.quotation_prefix || "QUO")
            : aiTool === "invoice"
                ? (settingsData?.preferences?.invoice_prefix || "INV")
                : aiTool.toUpperCase();
        const documentNumber = `UB-${configuredPrefix}-${todayMY().replace(/-/g, "")}-${String(Date.now()).slice(-4)}`;
        aiCurrentDocument = {
            type: aiTool,
            number: documentNumber,
            details,
            items,
            totalSen,
            content: result.content,
            createdAt: new Date().toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" }),
            fileName: `UrbanBites_${aiTool}_${documentNumber}`
        };
        renderAIDocumentPreview(aiCurrentDocument);
        showMessage(message, "Draft generated. Review it on the right before printing or saving as PDF.");

    } catch (error) {
        if (requestId === aiRequestId && currentPage === "ai") showMessage(message, error.message);
    } finally {
        if (requestId === aiRequestId && currentPage === "ai") {
            button.disabled = false;
            button.textContent = `✦ Generate ${AI_TOOL_LABELS[aiTool].toLowerCase()}`;
        }
    }
}

function aiDocumentPreviewHTML(doc) {
    const d = doc.details;
    const isCommercial = doc.type === "quotation" || doc.type === "invoice";
    const title = AI_TOOL_LABELS[doc.type] || "Business Document";
    let commercialDetails = "";

    if (isCommercial) {
        const itemRows = doc.items.map(item => `
            <tr><td>${escapeHTML(item.name)}</td><td class="ai-right">${item.quantity}</td><td class="ai-right">${escapeHTML(formatRM(item.unitPriceSen))}</td><td class="ai-right">${escapeHTML(formatRM(item.subtotalSen))}</td></tr>
        `).join("");
        commercialDetails = `
            <div class="ai-doc-parties">
                <div><small>FROM</small><strong>${escapeHTML(d.businessName)}</strong><span>${escapeHTML(d.businessAddress || "")}</span><span>${escapeHTML(d.businessPhone || "")}</span><span>${escapeHTML(d.businessEmail || "")}</span></div>
                <div><small>BILL TO</small><strong>${escapeHTML(d.customerName)}</strong><span>${escapeHTML(d.customerAddress || "")}</span><span>${escapeHTML(d.customerContact || "")}</span></div>
            </div>
            <div class="ai-doc-meta"><span><b>${doc.type === "quotation" ? "Quotation date" : "Invoice date"}:</b> ${escapeHTML(d.documentDate || "—")}</span><span><b>${doc.type === "quotation" ? "Valid until" : "Due date"}:</b> ${escapeHTML(d.referenceDate || "Not specified")}</span><span><b>Reference:</b> ${escapeHTML(d.reference || "—")}</span></div>
            <div class="table-wrap"><table class="ai-doc-table"><thead><tr><th>Description</th><th class="ai-right">Qty</th><th class="ai-right">Unit price</th><th class="ai-right">Amount</th></tr></thead><tbody>${itemRows}</tbody></table></div>
            <div class="ai-total"><span>Total (RM)</span><strong>${escapeHTML(formatRM(doc.totalSen))}</strong></div>
        `;
    } else {
        commercialDetails = `<div class="ai-doc-meta"><span><b>To:</b> ${escapeHTML(d.recipient || "—")}</span><span><b>Date:</b> ${escapeHTML(todayMY())}</span></div><h3 class="ai-doc-subject">${escapeHTML(d.title || title)}</h3>`;
    }

    return `
        <div class="ai-preview-toolbar"><div><strong>Document preview</strong><small>${escapeHTML(doc.number)}</small></div><button type="button" class="button button-primary" id="ai-print-document">Print / Save PDF</button></div>
        <article class="ai-document-paper">
            <div class="ai-doc-brand">URBAN BITES</div>
            <h2>${escapeHTML(title)}</h2>
            <p class="ai-doc-number">${escapeHTML(doc.number)}</p>
            ${commercialDetails}
            <div class="ai-doc-body">${escapeHTML(doc.content).replace(/\r?\n/g, "<br>")}</div>
            <div class="ai-doc-footer">Prepared using Urban Bites AI Assistant · ${escapeHTML(doc.createdAt)}</div>
        </article>
    `;
}

function renderAIDocumentPreview(doc) {
    const panel = document.getElementById("ai-result-panel");
    if (!panel || currentPage !== "ai") return;
    panel.innerHTML = aiDocumentPreviewHTML(doc);
    document.getElementById("ai-print-document").addEventListener("click", () => printAIDocument(doc));
}

function aiPrintHTML(doc) {
    const d = doc.details;
    const isCommercial = doc.type === "quotation" || doc.type === "invoice";
    const title = AI_TOOL_LABELS[doc.type] || "Business Document";
    const itemsHTML = isCommercial ? `
        <div class="parties"><div><b>FROM</b><br>${escapeHTML(d.businessName)}<br>${escapeHTML(d.businessAddress || "")}<br>${escapeHTML(d.businessPhone || "")}<br>${escapeHTML(d.businessEmail || "")}</div>
        <div><b>BILL TO</b><br>${escapeHTML(d.customerName)}<br>${escapeHTML(d.customerAddress || "")}<br>${escapeHTML(d.customerContact || "")}</div></div>
        <p><b>Date:</b> ${escapeHTML(d.documentDate || "—")} &nbsp; <b>${doc.type === "quotation" ? "Valid until" : "Due date"}:</b> ${escapeHTML(d.referenceDate || "Not specified")} &nbsp; <b>Reference:</b> ${escapeHTML(d.reference || "—")}</p>
        <table><thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>${doc.items.map(item => `<tr><td>${escapeHTML(item.name)}</td><td>${item.quantity}</td><td>${escapeHTML(formatRM(item.unitPriceSen))}</td><td>${escapeHTML(formatRM(item.subtotalSen))}</td></tr>`).join("")}</tbody></table>
        <h2 class="total">Total: ${escapeHTML(formatRM(doc.totalSen))}</h2>
    ` : `<p><b>To:</b> ${escapeHTML(d.recipient || "—")} &nbsp; <b>Date:</b> ${escapeHTML(todayMY())}</p><h2>${escapeHTML(d.title || title)}</h2>`;

    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${escapeHTML(doc.fileName)}</title><style>
      @page{margin:16mm}body{font:12px/1.55 Arial,sans-serif;color:#1c2b39;margin:0}.brand{font-weight:800;letter-spacing:.14em;color:#172f46;font-size:12px}h1{font-size:24px;margin:8px 0 2px}h2{font-size:16px}.number{color:#718096;font-size:10px}.parties{display:grid;grid-template-columns:1fr 1fr;gap:25px;margin:24px 0}.parties b{font-size:10px;letter-spacing:.08em;color:#718096}.parties div{line-height:1.7}table{width:100%;border-collapse:collapse;margin-top:20px}th{background:#172f46;color:white;text-align:left;padding:8px;font-size:10px}td{border-bottom:1px solid #e5eaf0;padding:9px 8px}.total{text-align:right;margin-top:18px}.body{margin-top:25px;white-space:pre-wrap;line-height:1.7}.footer{margin-top:45px;padding-top:10px;border-top:1px solid #e5eaf0;color:#84919e;font-size:9px}@media print{tr{break-inside:avoid}}
    </style></head><body><div class="brand">URBAN BITES</div><h1>${escapeHTML(title)}</h1><p class="number">${escapeHTML(doc.number)}</p>${itemsHTML}<div class="body">${escapeHTML(doc.content)}</div><div class="footer">Prepared using Urban Bites AI Assistant · ${escapeHTML(doc.createdAt)}</div></body></html>`;
}

function printAIDocument(doc) {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
        alert("Please allow pop-ups for this website, then try again.");
        return;
    }
    printWindow.document.write(aiPrintHTML(doc));
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 400);
}

async function submitAIPdf(event) {
    event.preventDefault();
    const fileInput = document.getElementById("ai-pdf-file");
    const button = document.getElementById("ai-pdf-button");
    const message = document.getElementById("ai-pdf-message");
    const file = fileInput.files && fileInput.files[0];
    const requestId = ++aiRequestId;

    if (!file) {
        showMessage(message, "Choose a PDF file first.");
        return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
        showMessage(message, "Only PDF documents are supported.");
        return;
    }
    if (file.size > 8 * 1024 * 1024) {
        showMessage(message, "The PDF is too large. Maximum size is 8 MB.");
        return;
    }

    const formData = new FormData();
    formData.append("file", file, file.name);
    formData.append("focus", aiGetValue("ai-pdf-focus"));

    button.disabled = true;
    button.textContent = "Reading PDF...";
    showMessage(message, "Uploading and extracting the PDF. Larger documents may take longer.");

    try {
        const result = await apiRequest(API.aiPdf, { method: "POST", body: formData });
        if (!result.success || !result.summary) throw new Error(result.message || "The PDF could not be summarised.");
        if (requestId !== aiRequestId || currentPage !== "ai") return;

        const doc = {
            type: "pdf",
            number: file.name,
            title: file.name,
            content: result.summary,
            extractedText: result.extractedText || "",
            createdAt: new Date().toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" }),
            fileName: `UrbanBites_PDF_Summary_${file.name.replace(/[^a-z0-9_-]/gi, "_")}`
        };
        aiCurrentDocument = doc;
        renderAIPdfPreview(doc, Boolean(result.truncated));
        showMessage(message, "PDF summarised successfully. Review the summary before using it.");
    } catch (error) {
        if (requestId === aiRequestId && currentPage === "ai") showMessage(message, error.message);
    } finally {
        if (requestId === aiRequestId && currentPage === "ai") {
            button.disabled = false;
            button.textContent = "✦ Read and summarise PDF";
        }
    }
}

function renderAIPdfPreview(doc, truncated) {
    const panel = document.getElementById("ai-result-panel");
    if (!panel || currentPage !== "ai") return;
    panel.innerHTML = `
        <div class="ai-preview-toolbar"><div><strong>PDF summary</strong><small>${escapeHTML(doc.title)}</small></div><button type="button" class="button button-primary" id="ai-print-pdf-summary">Print / Save PDF</button></div>
        <article class="ai-document-paper"><div class="ai-doc-brand">URBAN BITES · AI DOCUMENT REVIEW</div><h2>PDF Summary</h2><p class="ai-doc-number">Source: ${escapeHTML(doc.title)}</p><div class="ai-doc-body">${escapeHTML(doc.content).replace(/\r?\n/g, "<br>")}</div>${truncated ? `<p class="ai-help">Note: Only an excerpt of the extracted PDF text is shown here.</p>` : ""}<details class="ai-extracted-details"><summary>View extracted text excerpt</summary><pre>${escapeHTML(doc.extractedText)}</pre></details><div class="ai-doc-footer">AI summaries can omit details. Check the original PDF before making decisions.</div></article>
    `;
    document.getElementById("ai-print-pdf-summary").addEventListener("click", () => {
        const printDoc = { ...doc, type: "pdf", details: { title: doc.title }, content: doc.content };
        printAIDocument(printDoc);
    });
}




// ==========================================
// RESTAURANT SETTINGS
// ==========================================

const SETTINGS_TABS = {
    account: "Owner Account",
    restaurant: "Restaurant Information",
    menu: "Menu Management",
    preferences: "System Preferences"
};

function settingsMessage(id, message, success = false) {
    const element = document.getElementById(id);
    if (!element) return;
    element.textContent = message;
    element.className = success ? "settings-message success" : "settings-message";
}

function settingsField(id, label, value, options = {}) {
    const type = options.type || "text";
    const placeholder = options.placeholder || "";
    const maxLength = options.maxLength || 180;
    const required = options.required ? "required" : "";
    const help = options.help ? `<small class="settings-help">${escapeHTML(options.help)}</small>` : "";
    return `
        <div class="settings-field">
            <label for="${id}">${escapeHTML(label)}</label>
            <input id="${id}" name="${id}" type="${type}"
                value="${escapeHTML(value ?? "")}" maxlength="${maxLength}"
                placeholder="${escapeHTML(placeholder)}" ${required}>
            ${help}
        </div>
    `;
}

function renderSettings(data) {
    if (currentPage !== "settings") return;
    settingsData = data || {};
    const owner = settingsData.owner || currentOwner || {};
    const restaurant = settingsData.restaurant || {};
    const preferences = settingsData.preferences || {};
    const menu = Array.isArray(settingsData.menu) ? settingsData.menu : [];

    const tabs = Object.entries(SETTINGS_TABS).map(([key, label]) => `
        <button type="button" class="settings-tab ${settingsActiveTab === key ? "active" : ""}"
            data-settings-tab="${key}" aria-selected="${settingsActiveTab === key ? "true" : "false"}">
            ${escapeHTML(label)}
        </button>
    `).join("");

    const menuRows = menu.length ? menu.map(item => {
        const available = Number(item.is_available) === 1;
        return `
            <tr>
                <td><strong>${escapeHTML(item.name)}</strong><small class="settings-table-sub">${escapeHTML(item.description || "No description")}</small></td>
                <td>${escapeHTML(item.category || "Other")}</td>
                <td>${formatRM(item.price_sen)}</td>
                <td><span class="status ${available ? "paid" : "unpaid"}">${available ? "Available" : "Unavailable"}</span></td>

            </tr>
        `;
    }).join("") : `<tr><td colspan="4">No menu items found in the database.</td></tr>`;

    pageContent.innerHTML = `
        <div class="page-intro">
            <div>
                <h2>Restaurant Settings</h2>
                <p>Manage your owner account, restaurant details, menu records and system preferences.</p>
            </div>
            <button type="button" class="button button-quiet" id="settings-refresh">↻ Refresh</button>
        </div>

        <div class="settings-tab-bar" role="tablist" aria-label="Settings sections">${tabs}</div>

        <section class="settings-panel" data-settings-panel="account" ${settingsActiveTab !== "account" ? "hidden" : ""}>
            <article class="panel">
                <div class="settings-section-heading"><div><h3>Owner Profile</h3><p>Update the name and email address used for your owner account.</p></div></div>
                <form id="settings-profile-form" class="settings-form">
                    <div class="settings-form-grid">
                        ${settingsField("settings-full-name", "Full name", owner.fullName || owner.full_name || "", {required:true,maxLength:80})}
                        ${settingsField("settings-email", "Email address", owner.email || "", {type:"email",required:true,maxLength:254})}
                        ${settingsField("settings-profile-current-password", "Confirm with current password", "", {type:"password",required:true,maxLength:128,placeholder:"Enter your current password"})}
                    </div>
                    <p class="settings-help">Your current password is required to change account details.</p>
                    <button class="button button-primary" type="submit" id="settings-profile-submit">Save owner profile</button>
                    <p class="settings-message" id="settings-profile-message" role="status"></p>
                </form>
            </article>

            <article class="panel settings-panel-gap">
                <div class="settings-section-heading"><div><h3>Change Password</h3><p>Use a strong password that you do not use on other websites.</p></div></div>
                <form id="settings-password-form" class="settings-form">
                    <div class="settings-form-grid">
                        ${settingsField("settings-password-current", "Current password", "", {type:"password",required:true,maxLength:128})}
                        ${settingsField("settings-password-new", "New password", "", {type:"password",required:true,maxLength:128,placeholder:"At least 12 characters"})}
                        ${settingsField("settings-password-confirm", "Confirm new password", "", {type:"password",required:true,maxLength:128})}
                    </div>
                    <p class="settings-help">Changing your password will sign out other active sessions. This session will remain active.</p>
                    <button class="button button-primary" type="submit" id="settings-password-submit">Update password</button>
                    <p class="settings-message" id="settings-password-message" role="status"></p>
                </form>
            </article>
        </section>

        <section class="settings-panel" data-settings-panel="restaurant" ${settingsActiveTab !== "restaurant" ? "hidden" : ""}>
            <article class="panel">
                <div class="settings-section-heading"><div><h3>Restaurant Information</h3><p>These details can be used on quotations, invoices and business documents.</p></div></div>
                <form id="settings-restaurant-form" class="settings-form">
                    <div class="settings-form-grid">
                        ${settingsField("settings-restaurant-name", "Restaurant name", restaurant.restaurant_name || "Urban Bites", {required:true,maxLength:120})}
                        ${settingsField("settings-restaurant-phone", "Phone number", restaurant.phone || "", {maxLength:40,placeholder:"e.g. 03-1234 5678"})}
                        ${settingsField("settings-restaurant-email", "Business email", restaurant.email || "", {type:"email",maxLength:254})}
                        ${settingsField("settings-restaurant-website", "Website", restaurant.website || "", {type:"url",maxLength:200,placeholder:"https://example.com"})}
                        ${settingsField("settings-registration-number", "Business registration number", restaurant.registration_number || "", {maxLength:80})}
                    </div>
                    <div class="settings-field">
                        <label for="settings-restaurant-address">Restaurant address</label>
                        <textarea id="settings-restaurant-address" maxlength="500" rows="3" placeholder="Enter the restaurant's full address">${escapeHTML(restaurant.address || "")}</textarea>
                    </div>
                    <button class="button button-primary" type="submit" id="settings-restaurant-submit">Save restaurant information</button>
                    <p class="settings-message" id="settings-restaurant-message" role="status"></p>
                </form>
            </article>
        </section>

        <section class="settings-panel" data-settings-panel="menu" ${settingsActiveTab !== "menu" ? "hidden" : ""}>
            <article class="panel">
                <div class="panel-header"><h3>Menu Database (${menu.length})</h3><span>Current database records</span></div>
                <div class="table-wrap">
                    <table class="settings-menu-table">
                        <thead><tr><th>Item</th><th>Category</th><th>Price</th><th>Status</th></tr></thead>
                        <tbody>${menuRows.replace(/<td><div class="settings-row-actions">[\s\S]*?<\/div><\/td>/g, "")}</tbody>
                    </table>
                </div>
                <div class="settings-sync-note">
                    Menu management is currently view-only. The customer QR menu needs to be connected to the D1 menu database before editing prices or availability is safe. This prevents a customer seeing one price on the menu while the order backend calculates another. Once you share the latest customer menu JavaScript, we can connect it without changing the QR destination and then enable menu editing here.
                </div>
            </article>
        </section>

        <section class="settings-panel" data-settings-panel="preferences" ${settingsActiveTab !== "preferences" ? "hidden" : ""}>
            <article class="panel">
                <div class="settings-section-heading"><div><h3>System Preferences</h3><p>Choose how dates and business document references are displayed.</p></div></div>
                <form id="settings-preferences-form" class="settings-form">
                    <div class="settings-form-grid">
                        <div class="settings-field"><label for="settings-currency">Currency</label><select id="settings-currency" disabled><option value="MYR" selected>MYR – Malaysian Ringgit (RM)</option></select><small class="settings-help">Urban Bites stores monetary values in sen and currently uses MYR.</small></div>
                        <div class="settings-field"><label for="settings-timezone">Time zone</label><select id="settings-timezone" disabled><option value="Asia/Kuala_Lumpur" selected>Malaysia Time (Asia/Kuala_Lumpur)</option></select><small class="settings-help">Dates and times are currently handled using Malaysia Time.</small></div>
                        <div class="settings-field"><label for="settings-date-format">Date display</label><select id="settings-date-format"><option value="DD MMM YYYY">08 Dec 2026</option><option value="YYYY-MM-DD">2026-12-08</option></select></div>
                        ${settingsField("settings-quotation-prefix", "Quotation reference prefix", preferences.quotation_prefix || "QUO", {required:true,maxLength:12,placeholder:"QUO"})}
                        ${settingsField("settings-invoice-prefix", "Invoice reference prefix", preferences.invoice_prefix || "INV", {required:true,maxLength:12,placeholder:"INV"})}
                    </div>
                    <button class="button button-primary" type="submit" id="settings-preferences-submit">Save preferences</button>
                    <p class="settings-message" id="settings-preferences-message" role="status"></p>
                </form>
                <div class="settings-sync-note">Currency and time zone are locked to MYR and Malaysia Time so they remain consistent with your existing finance, payment and reporting calculations.</div>
            </article>
        </section>
    `;

    const dateFormat = document.getElementById("settings-date-format");
    dateFormat.value = preferences.date_format || "DD MMM YYYY";

    pageContent.querySelectorAll("[data-settings-tab]").forEach(button => {
        button.addEventListener("click", () => {
            settingsActiveTab = button.dataset.settingsTab;
            pageContent.querySelectorAll("[data-settings-tab]").forEach(tab => {
                const active = tab.dataset.settingsTab === settingsActiveTab;
                tab.classList.toggle("active", active);
                tab.setAttribute("aria-selected", active ? "true" : "false");
            });
            pageContent.querySelectorAll("[data-settings-panel]").forEach(panel => {
                panel.hidden = panel.dataset.settingsPanel !== settingsActiveTab;
            });
        });
    });

    document.getElementById("settings-refresh").addEventListener("click", loadSettings);
    document.getElementById("settings-profile-form").addEventListener("submit", submitSettingsProfile);
    document.getElementById("settings-password-form").addEventListener("submit", submitSettingsPassword);
    document.getElementById("settings-restaurant-form").addEventListener("submit", submitRestaurantSettings);
    document.getElementById("settings-preferences-form").addEventListener("submit", submitSystemPreferences);

}

async function loadSettings() {
    pageContent.innerHTML = `<div class="loading-state">Loading restaurant settings...</div>`;
    try {
        const result = await apiRequest(API.settings);
        if (!result.success || !result.data) throw new Error(result.message || "Unable to load settings.");
        if (currentPage !== "settings") return;
        renderSettings(result.data);
    } catch (error) {
        if (currentPage !== "settings") return;
        pageContent.innerHTML = `
            <div class="page-intro"><div><h2>Restaurant Settings</h2><p>Manage your restaurant configuration.</p></div>
            <button class="button button-quiet" id="settings-try-again">↻ Try again</button></div>
            <div class="error-state">${escapeHTML(error.message)}</div>
            <p class="muted">If this is the first time opening Settings, make sure the Settings database setup SQL has been run in Cloudflare D1.</p>
        `;
        document.getElementById("settings-try-again").addEventListener("click", loadSettings);
    }
}

async function submitSettingsProfile(event) {
    event.preventDefault();
    const button = document.getElementById("settings-profile-submit");
    const body = {
        fullName: document.getElementById("settings-full-name").value.trim(),
        email: document.getElementById("settings-email").value.trim(),
        currentPassword: document.getElementById("settings-profile-current-password").value
    };
    button.disabled = true;
    button.textContent = "Saving...";
    settingsMessage("settings-profile-message", "");
    try {
        const result = await apiRequest(API.settingsProfile, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
        });
        currentOwner = result.owner || currentOwner;
        if (currentOwner) {
            document.getElementById("owner-name").textContent = currentOwner.fullName || "Owner";
            document.getElementById("owner-email").textContent = currentOwner.email || "";
            document.getElementById("owner-avatar").textContent = (currentOwner.fullName || "O").charAt(0).toUpperCase();
        }
        document.getElementById("settings-profile-current-password").value = "";
        settingsMessage("settings-profile-message", result.message || "Owner profile updated.", true);
    } catch (error) {
        settingsMessage("settings-profile-message", error.message);
    } finally {
        button.disabled = false;
        button.textContent = "Save owner profile";
    }
}

async function submitSettingsPassword(event) {
    event.preventDefault();
    const button = document.getElementById("settings-password-submit");
    const currentPassword = document.getElementById("settings-password-current").value;
    const newPassword = document.getElementById("settings-password-new").value;
    const confirmPassword = document.getElementById("settings-password-confirm").value;
    if (newPassword !== confirmPassword) {
        settingsMessage("settings-password-message", "The new passwords do not match.");
        return;
    }
    if (newPassword.length < 12) {
        settingsMessage("settings-password-message", "New password must contain at least 12 characters.");
        return;
    }
    button.disabled = true;
    button.textContent = "Updating...";
    settingsMessage("settings-password-message", "");
    try {
        const result = await apiRequest(API.settingsPassword, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ currentPassword, newPassword })
        });
        document.getElementById("settings-password-form").reset();
        settingsMessage("settings-password-message", result.message || "Password updated successfully.", true);
    } catch (error) {
        settingsMessage("settings-password-message", error.message);
    } finally {
        button.disabled = false;
        button.textContent = "Update password";
    }
}

async function submitRestaurantSettings(event) {
    event.preventDefault();
    const button = document.getElementById("settings-restaurant-submit");
    const body = {
        restaurantName: document.getElementById("settings-restaurant-name").value.trim(),
        phone: document.getElementById("settings-restaurant-phone").value.trim(),
        email: document.getElementById("settings-restaurant-email").value.trim(),
        website: document.getElementById("settings-restaurant-website").value.trim(),
        registrationNumber: document.getElementById("settings-registration-number").value.trim(),
        address: document.getElementById("settings-restaurant-address").value.trim()
    };
    button.disabled = true;
    button.textContent = "Saving...";
    settingsMessage("settings-restaurant-message", "");
    try {
        const result = await apiRequest(API.settingsRestaurant, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
        });
        settingsData.restaurant = result.restaurant;
        settingsMessage("settings-restaurant-message", result.message || "Restaurant information saved.", true);
    } catch (error) {
        settingsMessage("settings-restaurant-message", error.message);
    } finally {
        button.disabled = false;
        button.textContent = "Save restaurant information";
    }
}

async function submitSystemPreferences(event) {
    event.preventDefault();
    const button = document.getElementById("settings-preferences-submit");
    const body = {
        dateFormat: document.getElementById("settings-date-format").value,
        quotationPrefix: document.getElementById("settings-quotation-prefix").value.trim(),
        invoicePrefix: document.getElementById("settings-invoice-prefix").value.trim()
    };
    button.disabled = true;
    button.textContent = "Saving...";
    settingsMessage("settings-preferences-message", "");
    try {
        const result = await apiRequest(API.settingsPreferences, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
        });
        settingsData.preferences = result.preferences;
        settingsMessage("settings-preferences-message", result.message || "Preferences saved.", true);
    } catch (error) {
        settingsMessage("settings-preferences-message", error.message);
    } finally {
        button.disabled = false;
        button.textContent = "Save preferences";
    }
}

// ==========================================
// OTHER DASHBOARD MODULES
// ==========================================

function renderComingSoon(page) {
    const descriptions = {

        analytics: {
            title: "Business Analytics",
            icon: "⌁",
            text: "Understand sales performance and customer ordering patterns.",
            list: [
                "Best-selling menu items",
                "Category performance",
                "Average order value",
                "Sales trends and comparisons"
            ]
        },

        inventory: {
            title: "Inventory Management",
            icon: "▣",
            text: "Manage restaurant ingredients, stock and suppliers.",
            list: [
                "Ingredient quantities",
                "Stock-in and stock-out records",
                "Supplier details",
                "Low-stock notifications"
            ]
        },

        reports: {
            title: "Business Reports",
            icon: "▧",
            text: "Generate professional restaurant reports.",
            list: [
                "Daily and monthly sales reports",
                "Expense and profit reports",
                "Inventory reports",
                "PDF and CSV exports"
            ]
        },


        settings: {
            title: "Restaurant Settings",
            icon: "⚙",
            text: "Manage your owner account and restaurant configuration.",
            list: [
                "Owner profile and password",
                "Restaurant information",
                "Menu management",
                "System preferences"
            ]
        }
    };

    const module = descriptions[page];

    if (!module) return;

    pageContent.innerHTML = `
        <div class="page-intro">
            <div>
                <h2>${escapeHTML(module.title)}</h2>
                <p>Urban Bites Restaurant Management System</p>
            </div>
        </div>

        <article class="coming-card">
            <div class="coming-icon">
                ${escapeHTML(module.icon)}
            </div>

            <h2>${escapeHTML(module.title)}</h2>
            <p>${escapeHTML(module.text)}</p>

            <ul class="coming-list">
                ${module.list.map(item => `
                    <li>${escapeHTML(item)}</li>
                `).join("")}
            </ul>

            <div class="finance-note">
                This module is planned for the next development stage.
            </div>
        </article>
    `;
}


// ==========================================
// CHECK OWNER SESSION
// ==========================================

async function initialiseApp() {
    try {
        const result = await apiRequest(API.me);

        if (!result.success || !result.owner) {
            showLogin();
            return;
        }

        showDashboard(result.owner);

    } catch (error) {
        showLogin(
            "Unable to connect to the owner portal. Please refresh and try again."
        );
    }
}


// ==========================================
// START APPLICATION
// ==========================================

document.addEventListener(
    "DOMContentLoaded",
    initialiseApp
);
