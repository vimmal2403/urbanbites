
// ==========================================
// URBAN BITES - OWNER DASHBOARD
// DASHBOARD + ORDERS + PAYMENTS + FINANCE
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
    analytics: "/api/admin/analytics"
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
                <td>${formatRM(order.total_amount_sen)}</td>
                <td>
                    <span class="status ${escapeHTML(order.payment_status)}">
                        ${escapeHTML(order.payment_status)}
                    </span>
                </td>
                <td>${formatDate(order.created_at_myt)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="6">No customer orders yet.</td></tr>`;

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
        : `<tr><td colspan="7">No orders found.</td></tr>`;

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

        ai: {
            title: "Urban Bites AI Assistant",
            icon: "✦",
            text: "Your future administrative and document assistant.",
            list: [
                "Generate professional quotations",
                "Create customer invoices",
                "Read and summarise PDF documents",
                "Prepare business letters and reports"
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
