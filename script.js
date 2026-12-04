
// ==========================================
// URBAN BITES - MENU DATABASE
// ==========================================

const menuItems = [

    // CHICKEN (7)
    {
        id: 1,
        name: "Chicken Chop",
        category: "Chicken",
        price: 18,
        description: "Crispy chicken chop served with delicious sauce.",
        image: "https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=500"
    },
    {
        id: 2,
        name: "Grilled Chicken",
        category: "Chicken",
        price: 20,
        description: "Juicy grilled chicken with rich seasoning.",
        image: "https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=500"
    },
    {
        id: 3,
        name: "Chicken Maryland",
        category: "Chicken",
        price: 22,
        description: "Classic chicken Maryland served with sides.",
        image: "https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=500"
    },
    {
        id: 4,
        name: "Chicken Parmigiana",
        category: "Chicken",
        price: 24,
        description: "Chicken topped with tomato sauce and melted cheese.",
        image: "https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=500"
    },
    {
        id: 5,
        name: "Roast Chicken",
        category: "Chicken",
        price: 19,
        description: "Tender roasted chicken with delicious seasoning.",
        image: "https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=500"
    },
    {
        id: 6,
        name: "Chicken Steak",
        category: "Chicken",
        price: 23,
        description: "Grilled chicken steak served with sauce.",
        image: "https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=500"
    },
    {
        id: 7,
        name: "Chicken Schnitzel",
        category: "Chicken",
        price: 21,
        description: "Golden crispy breaded chicken.",
        image: "https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=500"
    },

    // MEAT (7)
    {
        id: 8,
        name: "Lamb Chop",
        category: "Meat",
        price: 32,
        description: "Grilled lamb chops with special seasoning.",
        image: "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=500"
    },
    {
        id: 9,
        name: "Beef Steak",
        category: "Meat",
        price: 35,
        description: "Tender beef steak cooked to perfection.",
        image: "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=500"
    },
    {
        id: 10,
        name: "Ribeye Steak",
        category: "Meat",
        price: 45,
        description: "Premium juicy ribeye steak.",
        image: "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=500"
    },
    {
        id: 11,
        name: "Sirloin Steak",
        category: "Meat",
        price: 38,
        description: "Classic grilled sirloin beef steak.",
        image: "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=500"
    },
    {
        id: 12,
        name: "T-Bone Steak",
        category: "Meat",
        price: 48,
        description: "Premium T-bone steak with rich flavour.",
        image: "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=500"
    },
    {
        id: 13,
        name: "Beef Ribs",
        category: "Meat",
        price: 36,
        description: "Slow-cooked beef ribs with special sauce.",
        image: "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=500"
    },
    {
        id: 14,
        name: "Lamb Shank",
        category: "Meat",
        price: 40,
        description: "Slow-braised tender lamb shank.",
        image: "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=500"
    },

    // FISH & SEAFOOD (5)
    {
        id: 15,
        name: "Fish and Chips",
        category: "Fish & Seafood",
        price: 20,
        description: "Crispy battered fish served with fries.",
        image: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=500"
    },
    {
        id: 16,
        name: "Grilled Salmon",
        category: "Fish & Seafood",
        price: 35,
        description: "Fresh grilled salmon with seasoning.",
        image: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=500"
    },
    {
        id: 17,
        name: "Fish Fillet",
        category: "Fish & Seafood",
        price: 19,
        description: "Golden fish fillet with crispy coating.",
        image: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=500"
    },
    {
        id: 18,
        name: "Grilled Dory",
        category: "Fish & Seafood",
        price: 22,
        description: "Soft and tender grilled dory fish.",
        image: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=500"
    },
    {
        id: 19,
        name: "Garlic Butter Prawns",
        category: "Fish & Seafood",
        price: 28,
        description: "Juicy prawns cooked in garlic butter sauce.",
        image: "https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=500"
    },

    // PASTA (6)
    {
        id: 20,
        name: "Spaghetti Carbonara",
        category: "Pasta",
        price: 19,
        description: "Creamy carbonara pasta with rich flavour.",
        image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=500"
    },
    {
        id: 21,
        name: "Spaghetti Bolognese",
        category: "Pasta",
        price: 20,
        description: "Classic spaghetti with meat sauce.",
        image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=500"
    },
    {
        id: 22,
        name: "Aglio Olio",
        category: "Pasta",
        price: 18,
        description: "Italian pasta with garlic and olive oil.",
        image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=500"
    },
    {
        id: 23,
        name: "Mac and Cheese",
        category: "Pasta",
        price: 17,
        description: "Creamy macaroni with melted cheese.",
        image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=500"
    },
    {
        id: 24,
        name: "Fettuccine Alfredo",
        category: "Pasta",
        price: 21,
        description: "Fettuccine pasta with creamy Alfredo sauce.",
        image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=500"
    },
    {
        id: 25,
        name: "Lasagna",
        category: "Pasta",
        price: 23,
        description: "Layered pasta with meat sauce and cheese.",
        image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=500"
    },

    // OTHERS (7)
    {
        id: 26,
        name: "Burger",
        category: "Others",
        price: 15,
        description: "Juicy burger served with fresh ingredients.",
        image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500"
    },
    {
        id: 27,
        name: "Hot Dog",
        category: "Others",
        price: 12,
        description: "Classic hot dog with delicious toppings.",
        image: "https://images.unsplash.com/photo-1612392062798-2dbaa9f8f5ec?w=500"
    },
    {
        id: 28,
        name: "Sausage and Mash",
        category: "Others",
        price: 18,
        description: "Sausages served with creamy mashed potato.",
        image: "https://images.unsplash.com/photo-1544025162-d76694265947?w=500"
    },
    {
        id: 29,
        name: "Shepherd's Pie",
        category: "Others",
        price: 20,
        description: "Traditional pie topped with mashed potato.",
        image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=500"
    },
    {
        id: 30,
        name: "Mashed Potato",
        category: "Others",
        price: 8,
        description: "Smooth and creamy mashed potatoes.",
        image: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=500"
    },
    {
        id: 31,
        name: "French Fries",
        category: "Others",
        price: 7,
        description: "Golden crispy potato fries.",
        image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500"
    },
    {
        id: 32,
        name: "Caesar Salad",
        category: "Others",
        price: 16,
        description: "Fresh salad with classic Caesar dressing.",
        image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500"
    },

    // DRINKS (10)
    {
        id: 33,
        name: "Iced Lemon Tea",
        category: "Drinks",
        price: 6,
        description: "Refreshing chilled lemon tea.",
        image: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500"
    },
    {
        id: 34,
        name: "Iced Milo",
        category: "Drinks",
        price: 6,
        description: "Classic Malaysian chocolate malt drink.",
        image: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500"
    },
    {
        id: 35,
        name: "Fresh Orange Juice",
        category: "Drinks",
        price: 8,
        description: "Fresh and naturally sweet orange juice.",
        image: "https://images.unsplash.com/photo-1613478223719-2ab802602423?w=500"
    },
    {
        id: 36,
        name: "Iced Chocolate",
        category: "Drinks",
        price: 8,
        description: "Rich chocolate drink served cold.",
        image: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500"
    },
    {
        id: 37,
        name: "Cappuccino",
        category: "Drinks",
        price: 9,
        description: "Espresso with steamed milk and foam.",
        image: "https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=500"
    },
    {
        id: 38,
        name: "Latte",
        category: "Drinks",
        price: 9,
        description: "Smooth espresso with creamy steamed milk.",
        image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500"
    },
    {
        id: 39,
        name: "Mineral Water",
        category: "Drinks",
        price: 3,
        description: "Chilled mineral drinking water.",
        image: "https://images.unsplash.com/photo-1523362628745-0c100150b504?w=500"
    },
    {
        id: 40,
        name: "Strawberry Milkshake",
        category: "Drinks",
        price: 11,
        description: "Creamy strawberry milkshake.",
        image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500"
    },
    {
        id: 41,
        name: "Vanilla Milkshake",
        category: "Drinks",
        price: 11,
        description: "Smooth and creamy vanilla milkshake.",
        image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500"
    },
    {
        id: 42,
        name: "Iced Coffee",
        category: "Drinks",
        price: 8,
        description: "Refreshing cold coffee.",
        image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500"
    },

    // DESSERTS (10)
    {
        id: 43,
        name: "Chocolate Brownie",
        category: "Desserts",
        price: 10,
        description: "Rich and fudgy chocolate brownie.",
        image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500"
    },
    {
        id: 44,
        name: "Cheesecake",
        category: "Desserts",
        price: 13,
        description: "Creamy cheesecake with a buttery crust.",
        image: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=500"
    },
    {
        id: 45,
        name: "Chocolate Lava Cake",
        category: "Desserts",
        price: 14,
        description: "Warm chocolate cake with a molten centre.",
        image: "https://images.unsplash.com/photo-1624353365286-3f8d62daad51?w=500"
    },
    {
        id: 46,
        name: "Tiramisu",
        category: "Desserts",
        price: 14,
        description: "Classic Italian coffee-flavoured dessert.",
        image: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=500"
    },
    {
        id: 47,
        name: "Waffles",
        category: "Desserts",
        price: 12,
        description: "Golden waffles served with sweet toppings.",
        image: "https://images.unsplash.com/photo-1562376552-0d160a2f238d?w=500"
    },
    {
        id: 48,
        name: "Pancakes",
        category: "Desserts",
        price: 12,
        description: "Soft fluffy pancakes with sweet toppings.",
        image: "https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=500"
    },
    {
        id: 49,
        name: "Ice Cream",
        category: "Desserts",
        price: 8,
        description: "Delicious creamy ice cream.",
        image: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=500"
    },
    {
        id: 50,
        name: "Chocolate Donut",
        category: "Desserts",
        price: 6,
        description: "Soft donut covered with chocolate.",
        image: "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=500"
    },
    {
        id: 51,
        name: "Apple Pie",
        category: "Desserts",
        price: 10,
        description: "Warm apple pie with a golden crust.",
        image: "https://images.unsplash.com/photo-1562007908-17c67e878c7b?w=500"
    },
    {
        id: 52,
        name: "Crème Brûlée",
        category: "Desserts",
        price: 15,
        description: "Creamy custard with caramelised sugar topping.",
        image: "https://images.unsplash.com/photo-1470324161839-ce2bb6fa6bc3?w=500"
    }

];


// ==========================================
// SHOPPING CART
// ==========================================

let cart = [];
let checkoutInProgress = false;


// ==========================================
// DISPLAY MENU
// ==========================================

const menuGrid = document.getElementById("menu-grid");

function displayMenu(category = "All") {

    const filteredItems = category === "All"
        ? menuItems
        : menuItems.filter(item => item.category === category);

    if (filteredItems.length === 0) {
        menuGrid.innerHTML = `
            <div class="no-results">
                No menu items found.
            </div>
        `;
        return;
    }

    menuGrid.innerHTML = filteredItems.map(item => `
        <div class="menu-card">

            <img
                src="${item.image}"
                alt="${item.name}"
                loading="lazy"
                onerror="this.onerror=null;this.src='https://placehold.co/500x300/F5F7F8/172B3A?text=Urban+Bites';"
            >

            <div class="menu-card-content">

                <h3>${item.name}</h3>

                <p>${item.description}</p>

                <div class="menu-card-bottom">

                    <span class="price">
                        RM ${item.price.toFixed(2)}
                    </span>

                    <button
                        class="add-btn"
                        onclick="addToCart(${item.id})"
                    >
                        + Add
                    </button>

                </div>

            </div>
        </div>
    `).join("");
}


// ==========================================
// CATEGORY FILTER
// ==========================================

document.querySelectorAll(".category-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".category-btn")
            .forEach(btn => btn.classList.remove("active"));

        button.classList.add("active");

        const selectedCategory = button.dataset.category;

        displayMenu(selectedCategory);

    });

});


// ==========================================
// ADD ITEMS TO CART
// ==========================================

function addToCart(id) {

    if (checkoutInProgress) {
        alert("Please wait while your order is being saved.");
        return;
    }

    const item = menuItems.find(product => product.id === id);

    if (!item) return;

    const quantityInput = prompt(
        `How many ${item.name} would you like to order?`,
        "1"
    );

    if (quantityInput === null) return;

    const quantity = Number(quantityInput);

    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
        alert("Please enter a valid quantity between 1 and 99.");
        return;
    }

    const remarks = prompt(
        "Any special requests or remarks? (Optional)",
        ""
    );

    if (remarks === null) return;

    if (remarks.length > 200) {
        alert("Please keep your remarks within 200 characters.");
        return;
    }

    const existingItem = cart.find(
        cartItem => cartItem.id === id &&
                    cartItem.remarks === remarks.trim()
    );

    if (existingItem) {

        if (existingItem.quantity + quantity > 99) {
            alert("Maximum quantity is 99 per cart item.");
            return;
        }

        existingItem.quantity += quantity;

    } else {

        cart.push({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: quantity,
            remarks: remarks.trim()
        });

    }

    updateCart();

    alert(`${item.name} added to your cart!`);

}


// ==========================================
// UPDATE CART
// ==========================================

function updateCart() {

    const cartContainer = document.getElementById("cart-items");

    let totalItems = 0;
    let grandTotal = 0;

    if (cart.length === 0) {

        cartContainer.innerHTML = `
            <div class="empty-cart">
                <span>🛍️</span>
                <h3>Your cart is empty</h3>
                <p>Add something delicious from our menu!</p>
            </div>
        `;

    } else {

        cartContainer.innerHTML = cart.map(item => {

            const subtotal = item.price * item.quantity;

            totalItems += item.quantity;
            grandTotal += subtotal;

            return `
                <div class="cart-item">

                    <div class="cart-item-info">

                        <h4>${escapeHTML(item.name)}</h4>

                        <p>RM ${item.price.toFixed(2)} each</p>

                        ${
                            item.remarks
                            ? `<small>Remarks: ${escapeHTML(item.remarks)}</small>`
                            : ""
                        }

                        <small>
                            Subtotal: RM ${subtotal.toFixed(2)}
                        </small>

                    </div>

                    <div class="cart-controls">

                        <button
                            class="qty-btn"
                            onclick="changeQuantity(${item.id}, -1, '${encodeURIComponent(item.remarks)}')"
                        >−</button>

                        <strong>${item.quantity}</strong>

                        <button
                            class="qty-btn"
                            onclick="changeQuantity(${item.id}, 1, '${encodeURIComponent(item.remarks)}')"
                        >+</button>

                        <button
                            class="remove-btn"
                            onclick="removeItem(${item.id}, '${encodeURIComponent(item.remarks)}')"
                        >Remove</button>

                    </div>

                </div>
            `;

        }).join("");

    }

    document.getElementById("cart-count").textContent = totalItems;

    document.getElementById("total-items").textContent = totalItems;

    document.getElementById("grand-total").textContent =
        `RM ${grandTotal.toFixed(2)}`;

}


// ==========================================
// ESCAPE USER INPUT
// ==========================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);

}


// ==========================================
// CHANGE ITEM QUANTITY
// ==========================================

function changeQuantity(id, change, encodedRemarks) {

    if (checkoutInProgress) return;

    const remarks = decodeURIComponent(encodedRemarks);

    const item = cart.find(
        cartItem => cartItem.id === id &&
                    cartItem.remarks === remarks
    );

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {

        cart = cart.filter(cartItem => cartItem !== item);

    }

    if (item.quantity > 99) {
        item.quantity = 99;
    }

    updateCart();

}


// ==========================================
// REMOVE ITEM
// ==========================================

function removeItem(id, encodedRemarks) {

    if (checkoutInProgress) return;

    const remarks = decodeURIComponent(encodedRemarks);

    cart = cart.filter(
        item => !(item.id === id && item.remarks === remarks)
    );

    updateCart();

}


// ==========================================
// CHECKOUT - SAVE ORDER TO DATABASE
// ==========================================

async function checkout() {

    if (checkoutInProgress) return;

    if (cart.length === 0) {

        alert("Your cart is empty! Please add some food first.");

        return;

    }

    const customerName = prompt("Please enter your name:");

    if (customerName === null) return;

    if (!customerName.trim() || customerName.trim().length > 80) {

        alert("Please enter a valid name (maximum 80 characters).");

        return;

    }

    const tableNumber = prompt("Please enter your table number:");

    if (tableNumber === null) return;

    if (!tableNumber.trim() || tableNumber.trim().length > 20) {

        alert("Please enter a valid table number.");

        return;

    }

    const checkoutButton = document.getElementById("checkout-btn");

    // Save a copy of the current cart
    const orderedItems = cart.map(item => ({ ...item }));

    checkoutInProgress = true;

    checkoutButton.disabled = true;
    checkoutButton.textContent = "Saving Order...";

    try {

        const response = await fetch("/api/orders", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                customerName: customerName.trim(),

                tableNumber: tableNumber.trim(),

                items: orderedItems.map(item => ({
                    id: item.id,
                    quantity: item.quantity,
                    remarks: item.remarks || ""
                }))

            })

        });

        let result;

        try {

            result = await response.json();

        } catch {

            throw new Error("The server returned an invalid response.");

        }

        if (!response.ok || !result.success) {

            throw new Error(
                result.message || "Unable to save your order."
            );

        }

        // Build order confirmation
        const orderDetails = orderedItems.map(item => {

            return `
${item.name}
Quantity: ${item.quantity}
${item.remarks ? "Remarks: " + item.remarks : ""}
`;

        }).join("\n");

        alert(`
================================
         URBAN BITES
       ORDER CONFIRMED
================================

Order Number: #${result.orderId}
Customer: ${customerName.trim()}
Table: ${tableNumber.trim()}

--------------------------------
             ORDER
--------------------------------

${orderDetails}

--------------------------------

TOTAL: RM ${result.totalAmount}

Payment: UNPAID
Status: PENDING

================================
      THANK YOU FOR ORDERING!
================================
        `);

        // Clear cart only after successful database response
        cart = [];

        updateCart();

    } catch (error) {

        console.error("Checkout error:", error);

        alert(
            (error.message || "Something went wrong.") +
            "\n\nYour cart has been kept. Please try again."
        );

    } finally {

        checkoutInProgress = false;

        checkoutButton.disabled = false;
        checkoutButton.textContent = "Proceed to Checkout →";

    }

}


// ==========================================
// CHECKOUT BUTTON
// ==========================================

document.getElementById("checkout-btn")
    .addEventListener("click", checkout);


// ==========================================
// INITIALISE WEBSITE
// ==========================================

displayMenu();

updateCart();

console.log("Urban Bites website loaded successfully!");
console.log("Total menu items:", menuItems.length);
