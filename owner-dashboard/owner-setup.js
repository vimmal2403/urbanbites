
"use strict";

// ==========================================
// URBAN BITES - OWNER REGISTRATION
// ==========================================

const setupForm = document.getElementById("setup-form");
const setupButton = document.getElementById("setup-button");
const setupMessage = document.getElementById("setup-message");

function showSetupMessage(message, type = "error") {
    setupMessage.textContent = message;
    setupMessage.className = `form-message ${type}`;
}

setupForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const setupKey = document.getElementById("setup-key").value;
    const fullName = document.getElementById("full-name").value.trim();
    const email = document.getElementById("owner-email").value.trim();
    const password = document.getElementById("owner-password").value;
    const confirmPassword = document.getElementById("confirm-password").value;

    // Validate name
    if (!fullName || fullName.length > 80) {
        showSetupMessage("Please enter a valid full name.");
        return;
    }

    // Validate email
    if (!email || email.length > 254) {
        showSetupMessage("Please enter a valid email address.");
        return;
    }

    // Validate password
    if (password.length < 12 || password.length > 128) {
        showSetupMessage("Password must contain between 12 and 128 characters.");
        return;
    }

    // Confirm password
    if (password !== confirmPassword) {
        showSetupMessage("Your passwords do not match.");
        return;
    }

    if (!setupKey) {
        showSetupMessage("Please enter your setup security key.");
        return;
    }

    setupButton.disabled = true;
    setupButton.textContent = "Creating account...";

    showSetupMessage("");

    try {

        const response = await fetch("/api/auth/setup", {

            method: "POST",

            credentials: "same-origin",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                setupKey,
                fullName,
                email,
                password
            })

        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to create owner account."
            );
        }

        // Clear sensitive information
        setupForm.reset();

        showSetupMessage(
            "Owner account created successfully! Remove the OWNER_SETUP_KEY secret from Cloudflare, then sign in.",
            "success"
        );

        setupButton.textContent = "Account Created";

        setupButton.disabled = true;

    } catch (error) {

        showSetupMessage(
            error.message || "Something went wrong. Please try again."
        );

        setupButton.disabled = false;
        setupButton.textContent = "Create Owner Account";

    }

});
