
// ==========================================
// URBAN BITES - CLOUDFLARE WORKER
// ==========================================

const JSON_HEADERS = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
};

function jsonResponse(data, status = 200) {

    return new Response(JSON.stringify(data), {
        status,
        headers: JSON_HEADERS
    });

}


// ==========================================
// CREATE CUSTOMER ORDER
// ==========================================

async function createOrder(request, env) {

    let body;

    try {

        const requestText = await request.text();

        if (requestText.length > 50000) {
            return jsonResponse({
                success: false,
                message: "Order request is too large."
            }, 413);
        }

        body = JSON.parse(requestText);

    } catch {

        return jsonResponse({
            success: false,
            message: "Invalid order request."
        }, 400);

    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {

        return jsonResponse({
            success: false,
            message: "Invalid order information."
        }, 400);

    }

    // ==========================================
    // CUSTOMER DETAILS
    // ==========================================

    const customerName =
        typeof body.customerName === "string"
            ? body.customerName.trim()
            : "";

    const tableNumber =
        typeof body.tableNumber === "string"
            ? body.tableNumber.trim()
            : "";

    if (!customerName || customerName.length > 80) {

        return jsonResponse({
            success: false,
            message: "Please enter a valid customer name."
        }, 400);

    }

    if (!tableNumber || tableNumber.length > 20) {

        return jsonResponse({
            success: false,
            message: "Please enter a valid table number."
        }, 400);

    }


    // ==========================================
    // VALIDATE ORDER ITEMS
    // ==========================================

    if (
        !Array.isArray(body.items) ||
        body.items.length === 0 ||
        body.items.length > 100
    ) {

        return jsonResponse({
            success: false,
            message: "Your order contains an invalid number of items."
        }, 400);

    }

    const submittedItems = [];

    for (const item of body.items) {

        if (
            !item ||
            !Number.isSafeInteger(item.id) ||
            item.id < 1 ||
            !Number.isSafeInteger(item.quantity) ||
            item.quantity < 1 ||
            item.quantity > 99
        ) {

            return jsonResponse({
                success: false,
                message: "Invalid food item or quantity."
            }, 400);

        }

        const remarks =
            item.remarks === undefined || item.remarks === null
                ? ""
                : item.remarks;

        if (
            typeof remarks !== "string" ||
            remarks.length > 200
        ) {

            return jsonResponse({
                success: false,
                message: "Invalid order remarks."
            }, 400);

        }

        submittedItems.push({
            id: item.id,
            quantity: item.quantity,
            remarks: remarks.trim()
        });

    }


    // ==========================================
    // VERIFY MENU PRICES FROM D1
    // ==========================================

    const uniqueIds = [
        ...new Set(submittedItems.map(item => item.id))
    ];

    const placeholders = uniqueIds.map(() => "?").join(", ");

    const menuResult = await env.DB.prepare(`
        SELECT id, name, price_sen
        FROM menu_items
        WHERE is_available = 1
        AND id IN (${placeholders})
    `).bind(...uniqueIds).all();

    const menuMap = new Map(
        (menuResult.results || []).map(item => [
            Number(item.id),
            item
        ])
    );

    if (menuMap.size !== uniqueIds.length) {

        return jsonResponse({
            success: false,
            message: "Some menu items are unavailable. Please refresh your menu."
        }, 409);

    }


    // ==========================================
    // CALCULATE TOTAL USING DATABASE PRICES
    // ==========================================

    let totalAmountSen = 0;

    const verifiedItems = [];

    for (const submitted of submittedItems) {

        const menuItem = menuMap.get(submitted.id);

        const unitPriceSen = Number(menuItem.price_sen);

        if (
            !Number.isSafeInteger(unitPriceSen) ||
            unitPriceSen <= 0
        ) {

            throw new Error("Invalid menu price in database.");

        }

        const subtotalSen = unitPriceSen * submitted.quantity;

        if (!Number.isSafeInteger(subtotalSen)) {
            throw new Error("Order subtotal is too large.");
        }

        totalAmountSen += subtotalSen;

        if (!Number.isSafeInteger(totalAmountSen)) {
            throw new Error("Order total is too large.");
        }

        verifiedItems.push({

            id: menuItem.id,
            name: menuItem.name,
            quantity: submitted.quantity,
            unitPriceSen,
            subtotalSen,
            remarks: submitted.remarks

        });

    }


    // ==========================================
    // GENERATE UNIQUE ORDER REFERENCE
    // ==========================================

    const orderToken = crypto.randomUUID();


    // ==========================================
    // SAVE ORDER AND ITEMS TO D1
    // ==========================================

    const statements = [

        // Save the main customer order
        env.DB.prepare(`
            INSERT INTO orders (
                customer_name,
                table_number,
                total_amount_sen,
                payment_status,
                order_status,
                order_token
            )
            VALUES (?, ?, ?, 'unpaid', 'pending', ?)
        `).bind(
            customerName,
            tableNumber,
            totalAmountSen,
            orderToken
        ),

        // Save every food item using the unique order reference
        ...verifiedItems.map(item => {

            return env.DB.prepare(`
                INSERT INTO order_items (
                    order_id,
                    menu_item_id,
                    item_name,
                    quantity,
                    unit_price_sen,
                    subtotal_sen,
                    remarks
                )
                SELECT
                    id,
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    ?
                FROM orders
                WHERE order_token = ?
            `).bind(
                item.id,
                item.name,
                item.quantity,
                item.unitPriceSen,
                item.subtotalSen,
                item.remarks,
                orderToken
            );

        })

    ];

    // D1 executes the statements together as one transaction
    const results = await env.DB.batch(statements);


    // ==========================================
    // GET SAVED ORDER ID
    // ==========================================

    const orderId = Number(
        results[0]?.meta?.last_row_id
    );

    if (!Number.isSafeInteger(orderId) || orderId < 1) {

        throw new Error("Could not retrieve the saved order ID.");

    }


    // ==========================================
    // SUCCESS RESPONSE
    // ==========================================

    return jsonResponse({

        success: true,

        message: "Your order has been saved successfully!",

        orderId,

        totalAmountSen,

        totalAmount: (totalAmountSen / 100).toFixed(2),

        paymentStatus: "unpaid",

        orderStatus: "pending"

    }, 201);

}


// ==========================================
// MAIN WORKER
// ==========================================

export default {

    async fetch(request, env) {

        const url = new URL(request.url);


        // ======================================
        // DATABASE CONNECTION TEST
        // ======================================

        if (url.pathname === "/api/health") {

            if (request.method !== "GET") {

                return jsonResponse({
                    success: false,
                    message: "Method not allowed."
                }, 405);

            }

            try {

                await env.DB.prepare("SELECT 1").first();

                return jsonResponse({

                    success: true,

                    message: "Urban Bites database connected!"

                });

            } catch (error) {

                console.error("Database health check failed:", error);

                return jsonResponse({
                    success: false,
                    message: "Database connection failed."
                }, 500);

            }

        }


        // ======================================
        // CUSTOMER ORDER API
        // ======================================

        if (url.pathname === "/api/orders") {

            if (request.method !== "POST") {

                return jsonResponse({
                    success: false,
                    message: "Method not allowed."
                }, 405);

            }

            try {

                return await createOrder(request, env);

            } catch (error) {

                console.error("Order creation failed:", error);

                return jsonResponse({
                    success: false,
                    message: "Unable to save your order. Please try again."
                }, 500);

            }

        }


        // ======================================
        // UNKNOWN API ROUTES
        // ======================================

        if (url.pathname.startsWith("/api/")) {

            return jsonResponse({
                success: false,
                message: "API endpoint not found."
            }, 404);

        }


        // ======================================
        // EXISTING CUSTOMER WEBSITE
        // ======================================

        return env.ASSETS.fetch(request);

    }

};
