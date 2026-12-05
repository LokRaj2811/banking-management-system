
const BASE_URL = "http://127.0.0.1:8000/api";

// ===============================
// CUSTOMER ELEMENTS
// ===============================

const customerForm = document.getElementById("customerForm");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const viewCustomersBtn = document.getElementById("viewCustomersBtn");
const customerList = document.getElementById("customerList");
const message = document.getElementById("message");

let editingCustomerId = null;


// ===============================
// ACCOUNT ELEMENTS
// ===============================

const accountForm = document.getElementById("accountForm");
const accountCustomer = document.getElementById("accountCustomer");
const accountType = document.getElementById("accountType");
const openingBalance = document.getElementById("openingBalance");
const accountMessage = document.getElementById("accountMessage");
const accountList = document.getElementById("accountList");
const viewAccountsBtn = document.getElementById("viewAccountsBtn");


// ===============================
// TRANSACTION ELEMENTS
// ===============================

const transactionAccount = document.getElementById("transactionAccount");
const transactionAmount = document.getElementById("transactionAmount");
const transactionMessage = document.getElementById("transactionMessage");
const transactionList = document.getElementById("transactionList");

const depositBtn = document.getElementById("depositBtn");
const withdrawBtn = document.getElementById("withdrawBtn");
const historyBtn = document.getElementById("historyBtn");


// ===============================
// COMMON API FUNCTION
// ===============================

async function apiRequest(url, options = {}) {

    const response = await fetch(url, options);

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.detail || "Something went wrong");
    }

    return result;
}


// ===============================
// MESSAGE FUNCTION
// ===============================

function showMessage(element, text, isError = false) {

    element.textContent = text;

    element.className = isError ? "error" : "success";
}


// ===============================
// CUSTOMER MANAGEMENT
// ===============================

// Register or update customer

customerForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const customerData = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim()
    };

    try {

        let result;

        if (editingCustomerId === null) {

            result = await apiRequest(`${BASE_URL}/customers`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(customerData)
            });

            showMessage(message, result.message);

        } else {

            result = await apiRequest(
                `${BASE_URL}/customers/${editingCustomerId}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(customerData)
                }
            );

            showMessage(message, result.message);
        }

        resetForm();

        await loadCustomers();

    } catch(error) {

        showMessage(message, error.message, true);
    }
});


// Load all customers

async function loadCustomers() {

    try {

        const customers = await apiRequest(`${BASE_URL}/customers`);

        customerList.replaceChildren();
        accountCustomer.replaceChildren();

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = "Select a customer";

        accountCustomer.appendChild(defaultOption);

        if (customers.length === 0) {

            customerList.textContent = "No customers registered yet.";

            return;
        }

        customers.forEach(function(customer) {

            // Customer card

            const card = document.createElement("div");
            card.className = "customer-card";

            const details = document.createElement("p");

            details.textContent =
                `ID: ${customer.id} | Name: ${customer.name} | Email: ${customer.email}`;

            const editBtn = document.createElement("button");
            editBtn.textContent = "Edit";
            editBtn.type = "button";

            editBtn.addEventListener("click", function() {
                editCustomer(customer);
            });

            const deleteBtn = document.createElement("button");
            deleteBtn.textContent = "Delete";
            deleteBtn.type = "button";

            deleteBtn.addEventListener("click", function() {
                deleteCustomer(customer.id);
            });

            card.append(details, editBtn, deleteBtn);
            customerList.appendChild(card);


            // Add customer to account dropdown

            const option = document.createElement("option");

            option.value = customer.id;

            option.textContent =
                `${customer.name} (ID: ${customer.id})`;

            accountCustomer.appendChild(option);

        });

    } catch(error) {

        showMessage(message, error.message, true);
    }
}


// Edit customer

function editCustomer(customer) {

    editingCustomerId = customer.id;

    nameInput.value = customer.name;
    emailInput.value = customer.email;

    submitBtn.textContent = "Update Customer";
    cancelBtn.hidden = false;

    showMessage(message, `Editing customer ID: ${customer.id}`);
}


// Delete customer

async function deleteCustomer(customerId) {

    if (!confirm("Are you sure you want to delete this customer?")) {
        return;
    }

    try {

        const result = await apiRequest(
            `${BASE_URL}/customers/${customerId}`,
            {
                method: "DELETE"
            }
        );

        showMessage(message, result.message);

        if (editingCustomerId === customerId) {
            resetForm();
        }

        await loadCustomers();

    } catch(error) {

        showMessage(message, error.message, true);
    }
}


// Reset customer form

function resetForm() {

    customerForm.reset();

    editingCustomerId = null;

    submitBtn.textContent = "Register Customer";

    cancelBtn.hidden = true;
}


// Cancel editing

cancelBtn.addEventListener("click", resetForm);


// View customers

viewCustomersBtn.addEventListener("click", loadCustomers);


// ===============================
// BANK ACCOUNT MANAGEMENT
// ===============================


// Create bank account

accountForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const accountData = {
        customer_id: Number(accountCustomer.value),
        account_type: accountType.value,
        opening_balance: Number(openingBalance.value)
    };

    try {

        const result = await apiRequest(`${BASE_URL}/accounts`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(accountData)
        });

        showMessage(
            accountMessage,
            `Account created successfully! Account Number: ${result.account_number}`
        );

        accountForm.reset();

        await loadAccounts();

    } catch(error) {

        showMessage(accountMessage, error.message, true);
    }
});


// Load all bank accounts

async function loadAccounts() {

    try {

        const accounts = await apiRequest(`${BASE_URL}/accounts`);

        accountList.replaceChildren();
        transactionAccount.replaceChildren();

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = "Select an account";

        transactionAccount.appendChild(defaultOption);

        if (accounts.length === 0) {

            accountList.textContent = "No bank accounts available.";

            return;
        }

        accounts.forEach(function(account) {

            // Display account details

            const card = document.createElement("div");

            card.className = "account-item";

            const heading = document.createElement("h3");

            heading.textContent = `${account.account_type} Account`;

            const details = document.createElement("p");

            details.textContent =
                `Account ID: ${account.id} | Account Number: ${account.account_number} | Customer ID: ${account.customer_id} | Balance: ₹${account.balance}`;

            card.append(heading, details);

            accountList.appendChild(card);


            // Populate transaction account dropdown

            const option = document.createElement("option");

            option.value = account.id;

            option.textContent =
                `${account.account_number} - ${account.account_type}`;

            transactionAccount.appendChild(option);

        });

    } catch(error) {

        showMessage(accountMessage, error.message, true);
    }
}


// View accounts button

viewAccountsBtn.addEventListener("click", loadAccounts);


// ===============================
// DEPOSIT AND WITHDRAWAL
// ===============================


async function performTransaction(type) {
    const accountId = transactionAccount.value;
    const amount = Number(transactionAmount.value);

    if (!accountId) {
        showMessage(
            transactionMessage,
            "Please select an account.",
            true
        );
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        showMessage(
            transactionMessage,
            "Please enter an amount greater than zero.",
            true
        );

        return;
    }

    const transactionData = {
        account_id: Number(accountId),
        amount: amount
    };

    try {

        const result = await apiRequest(
            `${BASE_URL}/transactions/${type}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(transactionData)
            }
        );

        showMessage(
            transactionMessage,
            `${type === "deposit" ? "Deposit" : "Withdrawal"} successful! Transaction ID: ${result.id}`
        );

        transactionAmount.value = "";
        await loadAccounts();

        // Restore selected account after refreshing dropdown
        transactionAccount.value = accountId;

    } catch(error) {
        showMessage(transactionMessage, error.message, true);
    }
}

// Deposit button
depositBtn.addEventListener("click", function() {
    performTransaction("deposit");
});

// Withdrawal button
withdrawBtn.addEventListener("click", function() {
    performTransaction("withdraw");
});

// ===============================
// TRANSACTION HISTORY
// ===============================

async function loadTransactionHistory() {
    const accountId = transactionAccount.value;
    if (!accountId) {
        showMessage(
            transactionMessage,
            "Please select an account first.",
            true
        );
        return;
    }
    try {

        const transactions = await apiRequest(
            `${BASE_URL}/transactions/${accountId}`
        );
        transactionList.replaceChildren();
        if (transactions.length === 0) {
            transactionList.textContent =
                "No transactions found for this account.";
            return;
        }

        transactions.forEach(function(transaction) {

            const card = document.createElement("div");

            card.className = "transaction-item";

            const details = document.createElement("p");

            details.textContent =
                `Transaction ID: ${transaction.id} | Type: ${transaction.transaction_type} | Amount: ₹${transaction.amount} | Account ID: ${transaction.account_id}`;

            card.appendChild(details);

            transactionList.appendChild(card);

        });

    } catch(error) {

        showMessage(transactionMessage, error.message, true);
    }
}


// View transaction history button

historyBtn.addEventListener("click", loadTransactionHistory);

// ===============================
// INITIAL PAGE LOAD
// ===============================
loadCustomers();
loadAccounts();