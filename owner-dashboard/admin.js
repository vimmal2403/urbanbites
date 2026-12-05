
// ==========================================
// URBAN BITES - OWNER DASHBOARD
// Dashboard + Orders + Payment Management
// ==========================================

"use strict";

const API = {
    login: "/api/auth/login",
    logout: "/api/auth/logout",
    me: "/api/auth/me",
    overview: "/api/dashboard/overview",
    orders: "/api/admin/orders",
    payments: "/api/admin/payments"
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

let currentOwner = null;
let currentPage = "dashboard";
let orderFilter = "all";
let paymentStatusFilter = "all";
let paymentMethodFilter = "all";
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

    const date = new Date(
        String(value).replace(" ", "T") + "+08:00"
    );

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

function methodName(method) {
    return PAYMENT_METHODS[method] || method || "Not recorded";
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
// LOGIN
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
// LOGOUT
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
// DASHBOARD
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
                <div class="metric-value">
                    ${formatRM(today.paidSalesSen)}
                </div>
                <div class="metric-note">Collected revenue today</div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Today's Orders
                    <span class="metric-symbol">▤</span>
                </div>
                <div class="metric-value">
                    ${Number(today.orderCount || 0)}
                </div>
                <div class="metric-note">Non-cancelled orders</div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Monthly Paid Sales
                    <span class="metric-symbol">↗</span>
                </div>
                <div class="metric-value">
                    ${formatRM(month.paidSalesSen)}
                </div>
                <div class="metric-note">Current month's collected revenue</div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Pending Orders
                    <span class="metric-symbol">◷</span>
                </div>
                <div class="metric-value">
                    ${Number(today.pendingOrders || 0)}
                </div>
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
                <div class="panel-header"><h3>Order Summary</h3></div>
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
            <div class="error-state">
                ${escapeHTML(error.message)}
            </div>
        `;
    }
}


// ==========================================
// PAYMENT DASHBOARD DISPLAY
// ==========================================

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
                (order.payment_status === "paid" ||
                 order.payment_status === "refunded") &&
                remaining > 0
            ) {
                action = `
                    <button class="button button-quiet"
                        data-payment-action="refund"
                        data-order-id="${Number(order.id)}">
                        Record refund
                    </button>
                `;
            } else if (order.payment_status === "refunded") {
                action = `<span class="status refunded">Fully refunded</span>`;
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
                <div class="metric-top">
                    Net Collected
                    <span class="metric-symbol">RM</span>
                </div>
                <div class="metric-value">
                    ${formatRM(summary.netCollectedSen)}
                </div>
                <div class="metric-note">
                    Payments minus recorded refunds
                </div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Outstanding
                    <span class="metric-symbol">◷</span>
                </div>
                <div class="metric-value">
                    ${formatRM(summary.outstandingSen)}
                </div>
                <div class="metric-note">Unpaid non-cancelled orders</div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Total Refunds
                    <span class="metric-symbol">↩</span>
                </div>
                <div class="metric-value">
                    ${formatRM(summary.refundedSen)}
                </div>
                <div class="metric-note">Recorded refund transactions</div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Paid Orders
                    <span class="metric-symbol">✓</span>
                </div>
                <div class="metric-value">
                    ${Number(summary.paidCount || 0)}
                </div>
                <div class="metric-note">
                    ${Number(summary.unpaidCount || 0)} unpaid orders
                </div>
            </article>
        </section>

        <article class="panel" style="margin-top:16px">
            <div class="panel-header">
                <h3>Customer Payments</h3>
                <span>${orders.length} orders</span>
            </div>

            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px">
                <select id="payment-status-filter"
                    aria-label="Payment status"
                    style="padding:9px;border:1px solid #e5eaf0;border-radius:8px;background:white">
                    <option value="all">All statuses</option>
                    <option value="paid">Paid</option>
                    <option value="unpaid">Unpaid</option>
                    <option value="refunded">Refunded</option>
                </select>

                <select id="payment-method-filter"
                    aria-label="Payment method"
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
            Payments are recorded manually by the owner after verifying
            the actual cash received or payment confirmation. This page
            does not automatically connect to a bank or payment gateway.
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
                const action = this.dataset.paymentAction;

                const order = currentPaymentOrders.find(
                    item => Number(item.id) === orderId
                );

                if (!order) {
                    alert("Order not found. Refresh the page.");
                    return;
                }

                if (action === "pay") {
                    await handleRecordPayment(order);
                }

                if (action === "refund") {
                    await handleRecordRefund(order);
                }
            });
        });
}


// ==========================================
// RECORD A PAYMENT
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
        "Select the payment method:\n\n" +
        "1. Cash\n" +
        "2. DuitNow QR\n" +
        "3. Card\n" +
        "4. Online Banking\n" +
        "5. Other\n\n" +
        "Enter 1, 2, 3, 4 or 5:"
    );

    if (choice === null) return;

    const selected = methods.find(item => item[0] === choice.trim());

    if (!selected) {
        alert("Invalid payment method selection.");
        return;
    }

    const method = selected[1];

    if (!confirm(
        `Confirm that you have received ${formatRM(order.total_amount_sen)} for Order #${order.id} using ${methodName(method)}?`
    )) {
        return;
    }

    const reference = prompt(
        "Enter a receipt or payment reference (optional):"
    );

    if (reference === null) return;

    try {
        const result = await apiRequest(API.payments, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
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
// RECORD A REFUND
// ==========================================

async function handleRecordRefund(order) {
    const paid = Number(order.payment_total_sen || 0);
    const refunded = Number(order.refund_total_sen || 0);
    const remaining = paid - refunded;

    if (remaining <= 0) {
        alert("There is no refundable balance for this order.");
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
        alert("Enter a valid refund amount within the remaining refundable balance.");
        return;
    }

    if (!confirm(
        `Confirm recording a refund of ${formatRM(amountSen)} for Order #${order.id}?`
    )) {
        return;
    }

    const reference = prompt(
        "Enter a refund reference (optional):"
    );

    if (reference === null) return;

    try {
        const result = await apiRequest(API.payments, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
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
// FUTURE DASHBOARD MODULES
// ==========================================

function renderComingSoon(page) {
    const descriptions = {

        finance: {
            title: "Financial Management",
            icon: "RM",
            text: "Manage revenue, business expenses and profit.",
            list: [
                "Daily, weekly and monthly revenue",
                "Business expense recording",
                "Ingredient and operating costs",
                "Profit and loss statements"
            ]
        },

        analytics: {
            title: "Business Analytics",
            icon: "⌁",
            text: "Understand sales performance and customer patterns.",
            list: [
                "Best-selling menu items",
                "Category performance",
                "Average order value",
                "Sales trends"
            ]
        },

        inventory: {
            title: "Inventory Management",
            icon: "▣",
            text: "Manage restaurant ingredients and suppliers.",
            list: [
                "Ingredient quantities",
                "Stock-in and stock-out",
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
                "Read and summarise PDFs",
                "Prepare business reports"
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
// INITIALISE OWNER SESSION
// ==========================================

async function initialiseApp() {
    try {
        const result = await apiRequest(API.me);

        if (!result.success || !result.owner) {
            showLogin();
            return;
        }

        showDashboard(result.owner);

    } catch {
        showLogin(
            "Unable to connect to the owner portal. Please refresh."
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
