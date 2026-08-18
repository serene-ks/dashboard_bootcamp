/* ==========================================================================
   SALES ANALYTICS DASHBOARD - JAVASCRIPT LOGIC
   College Project Implementation
   Connected to Supabase REST API Backend
   ========================================================================== */

// ==========================================================================
// 1. SUPABASE CONFIGURATION
// Base URL and Anonymous Public API Key for authentication
// ==========================================================================
const SUPABASE_URL = "https://uhogvkkgksfcujqrptdj.supabase.co";
const API_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVob2d2a2tna3NmY3VqcXJwdGRqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUwNDI2ODAsImV4cCI6MjEwMDYxODY4MH0.csTfMdx3O4Dy2PUhPj8Cy1kPuvUYac0wUN82_Qn0z_0";

// DOM Elements Selection
const fromDateInput = document.getElementById("fromDate");
const toDateInput = document.getElementById("toDate");
const searchBtn = document.getElementById("searchBtn");
const resetBtn = document.getElementById("resetBtn");

// Data Caching Variables (Avoids re-fetching from database on date filter changes)
let cachedOrders = [];
let cachedUsersMap = new Map();
let cachedProductsCount = 0;
let cachedUsersCount = 0;

// Default Date Constants matching dataset availability (Jan 2026 - Mar 2026)
const DEFAULT_FROM_DATE = "2026-01-01";
const DEFAULT_TO_DATE = "2026-03-31";

// ==========================================================================
// 2. INITIALIZATION & EVENT LISTENERS
// ==========================================================================
window.addEventListener("DOMContentLoaded", () => {
    // Initialize date inputs with default range
    if (fromDateInput) fromDateInput.value = DEFAULT_FROM_DATE;
    if (toDateInput) toDateInput.value = DEFAULT_TO_DATE;

    // Load initial dashboard data from Supabase
    fetchDashboardData();
});

// Event Listener: Apply Date Range Filter
if (searchBtn) {
    searchBtn.addEventListener("click", () => applyFilter());
}

// Event Listener: Reset Filter to Default Date Range
if (resetBtn) {
    resetBtn.addEventListener("click", () => {
        if (fromDateInput) fromDateInput.value = DEFAULT_FROM_DATE;
        if (toDateInput) toDateInput.value = DEFAULT_TO_DATE;
        applyFilter();
    });
}

// Helper: HTTP Request Headers for Supabase REST API
function getRequestHeaders() {
    return {
        "apikey": API_KEY,
        "Authorization": `Bearer ${API_KEY}`,
        "Range": "0-9999" // Overrides PostgREST default 1000 row limit to fetch complete dataset
    };
}

// ==========================================================================
// 3. FETCH DATA FROM SUPABASE
// Queries 'orders', 'users', and 'products' tables asynchronously in parallel
// ==========================================================================
async function fetchDashboardData() {
    try {
        setLoadingState(true);

        // Fetch datasets concurrently for faster dashboard load time
        const [ordersRes, usersRes, productsRes] = await Promise.all([
            fetch(`${SUPABASE_URL}/rest/v1/orders?select=*`, { headers: getRequestHeaders() }),
            fetch(`${SUPABASE_URL}/rest/v1/users?select=user_id,name,mobile,country_code`, { headers: getRequestHeaders() }),
            fetch(`${SUPABASE_URL}/rest/v1/products?select=prod_id`, { headers: getRequestHeaders() })
        ]);

        if (!ordersRes.ok) throw new Error(`Orders query failed (${ordersRes.status})`);
        if (!usersRes.ok) throw new Error(`Users query failed (${usersRes.status})`);
        if (!productsRes.ok) throw new Error(`Products query failed (${productsRes.status})`);

        cachedOrders = await ordersRes.json();
        const usersList = await usersRes.json();
        const productsList = await productsRes.json();

        cachedUsersCount = usersList.length;
        cachedProductsCount = productsList.length;

        // Build User lookup Map (Key: user_id -> Value: user name)
        cachedUsersMap.clear();
        usersList.forEach(user => {
            const cleanName = user.name ? user.name.trim() : `User #${user.user_id}`;
            cachedUsersMap.set(user.user_id, cleanName);
        });

        // Set static baseline KPI cards (Total Products & Total Users)
        const totalProductsElem = document.getElementById("totalProducts");
        const totalUsersElem = document.getElementById("totalUsers");
        if (totalProductsElem) totalProductsElem.innerText = cachedProductsCount.toLocaleString();
        if (totalUsersElem) totalUsersElem.innerText = cachedUsersCount.toLocaleString();

        // Render filtered data
        applyFilter();

    } catch (error) {
        console.error("Database connection error:", error);
        renderErrorMessage(error.message || "Failed to load dashboard data from Supabase.");
    } finally {
        setLoadingState(false);
    }
}

// ==========================================================================
// 4. DATE FILTERING LOGIC
// Filters cached orders by comparing YYYY-MM-DD date strings
// ==========================================================================
function applyFilter() {
    if (!cachedOrders || cachedOrders.length === 0) return;

    const fromDate = fromDateInput ? fromDateInput.value : "";
    const toDate = toDateInput ? toDateInput.value : "";

    // Timezone-safe string filtering
    const filteredOrders = cachedOrders.filter(order => {
        if (!order.order_date_time) return true;
        const orderDate = order.order_date_time.substring(0, 10);

        let inRange = true;
        if (fromDate && orderDate < fromDate) inRange = false;
        if (toDate && orderDate > toDate) inRange = false;

        return inRange;
    });

    // Update all dashboard components with filtered data
    updateKpiCards(filteredOrders);
    renderLeaderboard(filteredOrders);
    renderPerformanceSummary(filteredOrders);
    renderRecentOrders(filteredOrders);
}

// ==========================================================================
// 5. UPDATE KPI METRIC COUNTERS
// ==========================================================================
function updateKpiCards(filteredOrders) {
    const totalOrdersElem = document.getElementById("totalOrders");
    const totalRevenueElem = document.getElementById("totalRevenue");
    const totalOrdersSubtext = document.getElementById("totalOrdersSubtext");
    const totalRevenueSubtext = document.getElementById("totalRevenueSubtext");

    const filteredRevenue = filteredOrders.reduce((sum, order) => sum + (Number(order.amount) || 0), 0);
    const totalRevenue = cachedOrders.reduce((sum, order) => sum + (Number(order.amount) || 0), 0);

    if (totalOrdersElem) totalOrdersElem.innerText = filteredOrders.length.toLocaleString();
    if (totalOrdersSubtext) totalOrdersSubtext.innerText = `Out of ${cachedOrders.length.toLocaleString()} total`;

    if (totalRevenueElem) {
        totalRevenueElem.innerText = "₹" + Math.round(filteredRevenue).toLocaleString("en-IN");
    }
    if (totalRevenueSubtext) {
        totalRevenueSubtext.innerText = `Total: ₹${Math.round(totalRevenue).toLocaleString("en-IN")}`;
    }
}

// ==========================================================================
// 6. RENDER SALES REPRESENTATIVE LEADERBOARD
// Joins 'orders' table (created_by column) with 'users' table (name column)
// ==========================================================================
function renderLeaderboard(filteredOrders) {
    const leaderboardBody = document.getElementById("leaderboard");
    if (!leaderboardBody) return;

    // Map to aggregate orders & revenue per sales rep
    const repStatsMap = new Map();

    filteredOrders.forEach(order => {
        const repId = order.created_by || order.user_id;
        if (!repId) return;

        if (!repStatsMap.has(repId)) {
            repStatsMap.set(repId, {
                repId: repId,
                name: cachedUsersMap.get(repId) || `Sales Rep #${repId}`,
                ordersCount: 0,
                revenue: 0
            });
        }

        const stats = repStatsMap.get(repId);
        stats.ordersCount += 1;
        stats.revenue += Number(order.amount) || 0;
    });

    // Convert map values to array and sort descending by Revenue
    const sortedReps = Array.from(repStatsMap.values()).sort((a, b) => b.revenue - a.revenue);

    if (sortedReps.length === 0) {
        leaderboardBody.innerHTML = `<tr><td colspan="4" class="table-message">No sales rep activity in selected period</td></tr>`;
        return;
    }

    let rowsHtml = "";
    sortedReps.forEach((rep, index) => {
        const rank = index + 1;
        let rankBadge = `<span class="rank-badge rank-default">#${rank}</span>`;

        if (rank === 1) rankBadge = `<span class="rank-badge rank-gold">🥇 1st</span>`;
        else if (rank === 2) rankBadge = `<span class="rank-badge rank-silver">🥈 2nd</span>`;
        else if (rank === 3) rankBadge = `<span class="rank-badge rank-bronze">🥉 3rd</span>`;

        rowsHtml += `
        <tr>
            <td>${rankBadge}</td>
            <td><strong>${escapeHtml(rep.name)}</strong></td>
            <td>${rep.ordersCount}</td>
            <td><span class="amount-highlight">₹${Math.round(rep.revenue).toLocaleString("en-IN")}</span></td>
        </tr>
        `;
    });

    leaderboardBody.innerHTML = rowsHtml;
}

// ==========================================================================
// 7. RENDER PERFORMANCE SUMMARY
// Calculates key business summary indicators
// ==========================================================================
function renderPerformanceSummary(filteredOrders) {
    const summaryContainer = document.getElementById("monthlyList");
    if (!summaryContainer) return;

    const filteredRevenue = filteredOrders.reduce((sum, order) => sum + (Number(order.amount) || 0), 0);
    const totalRevenue = cachedOrders.reduce((sum, order) => sum + (Number(order.amount) || 0), 0);
    const avgOrderValue = filteredOrders.length > 0 ? (filteredRevenue / filteredOrders.length) : 0;
    const activeRepsCount = new Set(filteredOrders.map(o => o.created_by || o.user_id)).size;

    summaryContainer.innerHTML = `
        <div class="summary-item">
            <span class="summary-label">Filtered Orders</span>
            <span class="summary-value">${filteredOrders.length.toLocaleString()}</span>
        </div>
        <div class="summary-item">
            <span class="summary-label">Filtered Revenue</span>
            <span class="summary-value text-emerald">₹${Math.round(filteredRevenue).toLocaleString("en-IN")}</span>
        </div>
        <div class="summary-item">
            <span class="summary-label">Total DB Orders</span>
            <span class="summary-value">${cachedOrders.length.toLocaleString()}</span>
        </div>
        <div class="summary-item">
            <span class="summary-label">Total DB Revenue</span>
            <span class="summary-value">₹${Math.round(totalRevenue).toLocaleString("en-IN")}</span>
        </div>
        <div class="summary-item">
            <span class="summary-label">Avg Order Value</span>
            <span class="summary-value">₹${Math.round(avgOrderValue).toLocaleString("en-IN")}</span>
        </div>
        <div class="summary-item">
            <span class="summary-label">Active Sales Reps</span>
            <span class="summary-value">${activeRepsCount}</span>
        </div>
    `;
}

// ==========================================================================
// 8. RENDER RECENT ORDERS TABLE
// Lists recent orders with customer name & sales rep name lookup
// ==========================================================================
function renderRecentOrders(filteredOrders) {
    const tableBody = document.getElementById("dailyTable");
    const countBadge = document.getElementById("recentOrdersCount");
    if (!tableBody) return;

    if (countBadge) {
        countBadge.innerText = `${filteredOrders.length.toLocaleString()} Orders`;
    }

    if (filteredOrders.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" class="table-message">No orders match the selected date filter.</td></tr>`;
        return;
    }

    // Sort descending by order date & time
    const sortedOrders = [...filteredOrders].sort((a, b) => {
        if (b.order_date_time !== a.order_date_time) {
            return b.order_date_time.localeCompare(a.order_date_time);
        }
        return b.order_no - a.order_no;
    });

    // Display top 50 recent orders for crisp table rendering
    const recentSample = sortedOrders.slice(0, 50);

    let rowsHtml = "";
    recentSample.forEach(order => {
        const customerName = cachedUsersMap.get(order.user_id) || `Customer #${order.user_id}`;
        const repName = cachedUsersMap.get(order.created_by) || `Rep #${order.created_by}`;
        const orderDate = order.order_date_time ? order.order_date_time.substring(0, 10) : "N/A";
        const formattedAmount = "₹" + Number(order.amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

        rowsHtml += `
        <tr>
            <td><span class="order-code">#${order.order_no}</span></td>
            <td><strong>${escapeHtml(customerName)}</strong></td>
            <td>${orderDate}</td>
            <td><span class="amount-highlight">${formattedAmount}</span></td>
            <td><span class="rep-pill">${escapeHtml(repName)}</span></td>
        </tr>
        `;
    });

    tableBody.innerHTML = rowsHtml;
}

// ==========================================================================
// 9. UI HELPER FUNCTIONS
// ==========================================================================
function setLoadingState(isLoading) {
    if (searchBtn) {
        searchBtn.disabled = isLoading;
        searchBtn.style.opacity = isLoading ? "0.6" : "1";
    }
}

function renderErrorMessage(message) {
    const leaderboardBody = document.getElementById("leaderboard");
    const dailyTable = document.getElementById("dailyTable");

    const errorHtml = `<tr><td colspan="5" class="table-message" style="color: #ef4444;">⚠️ ${escapeHtml(message)}</td></tr>`;
    if (leaderboardBody) leaderboardBody.innerHTML = errorHtml;
    if (dailyTable) dailyTable.innerHTML = errorHtml;
}

function escapeHtml(str) {
    if (!str) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
