
// ==========================================
// URBAN BITES - OWNER DASHBOARD
// ==========================================

"use strict";

const API = {
    login: "/api/auth/login",
    logout: "/api/auth/logout",
    me: "/api/auth/me",
    overview: "/api/dashboard/overview",
    orders: "/api/admin/orders"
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

let currentOwner = null;
let currentPage = "dashboard";
let orderFilter = "all";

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
    const amount = Number(sen || 0) / 100;

    return new Intl.NumberFormat("en-MY", {
        style: "currency",
        currency: "MYR"
    }).format(amount);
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
        throw new Error(
            result.message || "Something went wrong."
        );
    }

    return result;
}

function showMessage(element, message, type = "error") {
    if (!element) return;

    element.textContent = message;
    element.className = `form-message ${type}`;
}


// ==========================================
// LOGIN DISPLAY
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


// ==========================================
// OWNER LOGIN
// ==========================================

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
            body: JSON.stringify({
                email,
                password
            })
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

    renderComingSoon(page);
}


// ==========================================
// MOBILE NAVIGATION
// ==========================================

document.getElementById("mobile-menu")
    .addEventListener("click", function() {

        document.getElementById("sidebar")
            .classList.toggle("open");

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


// ==========================================
// DASHBOARD RENDERING
// ==========================================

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

                    <span class="chart-value">
                        ${formatRM(amount)}
                    </span>

                    <div class="chart-track">
                        <div
                            class="chart-bar"
                            style="height:${height.toFixed(2)}%"
                        ></div>
                    </div>

                    <span class="chart-label">
                        ${escapeHTML(label)}
                    </span>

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
        : `
            <tr>
                <td colspan="6">No customer orders yet.</td>
            </tr>
        `;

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
                <div class="metric-note">
                    Collected revenue today
                </div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Today's Orders
                    <span class="metric-symbol">▤</span>
                </div>
                <div class="metric-value">
                    ${Number(today.orderCount || 0)}
                </div>
                <div class="metric-note">
                    Non-cancelled orders
                </div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Monthly Paid Sales
                    <span class="metric-symbol">↗</span>
                </div>
                <div class="metric-value">
                    ${formatRM(month.paidSalesSen)}
                </div>
                <div class="metric-note">
                    Current month's collected revenue
                </div>
            </article>

            <article class="metric-card">
                <div class="metric-top">
                    Pending Orders
                    <span class="metric-symbol">◷</span>
                </div>
                <div class="metric-value">
                    ${Number(today.pendingOrders || 0)}
                </div>
                <div class="metric-note">
                    Awaiting completion
                </div>
            </article>

        </section>

        <section class="content-grid">

            <article class="panel">

                <div class="panel-header">
                    <h3>Weekly Sales Performance</h3>
                    <span>Malaysia Time</span>
                </div>

                <div class="chart">
                    ${weeklyBars}
                </div>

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

                    <tbody>
                        ${recentRows}
                    </tbody>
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
// ORDER MANAGEMENT
// ==========================================

async function loadOrders() {

    pageContent.innerHTML = `
        <div class="loading-state">
            Loading customer orders...
        </div>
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
            <div class="error-state">
                ${escapeHTML(error.message)}
            </div>
        `;

    }
}


// ==========================================
// ORDER TABLE
// ==========================================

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
        : `
            <tr>
                <td colspan="7">No orders found for this filter.</td>
            </tr>
        `;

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
                            <th>Date and Time</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${rows}
                    </tbody>
                </table>
            </div>

            <div class="finance-note">
                Test orders are excluded from this order list.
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
// FUTURE DASHBOARD MODULES
// ==========================================

function renderComingSoon(page) {

    const descriptions = {

        finance: {
            title: "Financial Management",
            icon: "RM",
            text: "Manage restaurant revenue, business expenses and profit and loss.",
            list: [
                "Daily, weekly and monthly revenue",
                "Business expense recording",
                "Ingredient and operating costs",
                "Profit and loss statements"
            ]
        },

        payments: {
            title: "Payment Management",
            icon: "◉",
            text: "Monitor payments and reconcile restaurant transactions.",
            list: [
                "Cash and DuitNow QR records",
                "Card and online banking",
                "Paid and unpaid orders",
                "Refund records and reconciliation"
            ]
        },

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
            text: "Generate professional restaurant and financial reports.",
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
                Your existing order and dashboard data remain available.
            </div>

        </article>

    `;
}


// ==========================================
// CHECK CURRENT OWNER SESSION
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
            error.message === "Not signed in."
                ? ""
                : "Unable to connect to the owner portal. Please refresh and try again."
        );

    }

}


// ==========================================
// START APPLICATION
// ==========================================

document.addEventListener("DOMContentLoaded", initialiseApp);
