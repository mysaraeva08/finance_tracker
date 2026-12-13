
// ========================================
// FINANCE TRACKER
// JavaScript + LocalStorage
// ========================================


// 1. HTML ELEMENTS
// ========================================

const homeBtn = document.getElementById("homeBtn");
const addBtn = document.getElementById("addBtn");
const themeToggle = document.getElementById("themeToggle");

const homePage = document.getElementById("homePage");
const addPage = document.getElementById("addPage");

const transactionForm = document.getElementById("transactionForm");
const transactionType = document.getElementById("transactionType");
const categoryInput = document.getElementById("categoryInput");
const categoryOptions = document.getElementById("categoryOptions");
const amountInput = document.getElementById("amount");
const notesInput = document.getElementById("notes");

const totalIncome = document.getElementById("totalIncome");
const totalExpense = document.getElementById("totalExpense");
const totalBalance = document.getElementById("totalBalance");

const foodBudget = document.getElementById("foodBudget");
const needsBudget = document.getElementById("needsBudget");
const funBudget = document.getElementById("funBudget");
const savingsBudget = document.getElementById("savingsBudget");

const transactionList = document.getElementById("transactionList");
const expenseChart = document.getElementById("expenseChart");


// 2. CATEGORIES
// ========================================

const categories = {
    income: ["Gaji", "Duit Ganti"],
    expense: ["Makan Minum", "Keperluan", "Hiburan"]
};


// 3. LOCAL STORAGE
// ========================================

function loadData() {
    try {
        const savedData = localStorage.getItem("financeTrackerData");

        if (savedData) {
            const parsedData = JSON.parse(savedData);

            return {
                transactions: Array.isArray(parsedData.transactions)
                    ? parsedData.transactions
                    : []
            };
        }
    } catch (error) {
        console.error("Unable to load finance data:", error);
    }

    return { transactions: [] };
}

let financeData = loadData();
let expenseChartInstance = null;

function saveData() {
    localStorage.setItem(
        "financeTrackerData",
        JSON.stringify(financeData)
    );
}


// 4. MONEY HELPERS
// ========================================

function toCents(amount) {
    return Math.round(Number(amount) * 100);
}

function fromCents(cents) {
    return cents / 100;
}

function formatRM(amount) {
    return new Intl.NumberFormat("ms-MY", {
        style: "currency",
        currency: "MYR",
        minimumFractionDigits: 2
    }).format(amount);
}


// 5. NAVIGATION
// ========================================

function showPage(page) {
    homePage.classList.remove("active");
    addPage.classList.remove("active");

    page.classList.add("active");
}

homeBtn.addEventListener("click", () => {
    showPage(homePage);
});

addBtn.addEventListener("click", () => {
    showPage(addPage);
});


// 6. DARK / LIGHT MODE
// ========================================

const savedTheme = localStorage.getItem("financeTrackerTheme");

if (savedTheme === "light") {
    document.body.classList.add("light-mode");
}

themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("light-mode");

    const currentTheme = document.body.classList.contains("light-mode")
        ? "light"
        : "dark";

    localStorage.setItem("financeTrackerTheme", currentTheme);

    updateExpenseChart();
});


// 7. DYNAMIC CATEGORY OPTIONS
// ========================================

function getTransactionType() {
    const value = transactionType.value.toLowerCase();

    return (
        value.includes("expense") ||
        value.includes("perbelanjaan")
    ) ? "expense" : "income";
}

function updateCategories() {
    const selectedCategories = categories[getTransactionType()];

    categoryOptions.innerHTML = "";

    selectedCategories.forEach(category => {
        const button = document.createElement("button");

        button.type = "button";
        button.textContent = category;

        button.addEventListener("click", () => {
            categoryInput.value = category;

            categoryOptions.querySelectorAll("button").forEach(btn => {
                btn.classList.remove("selected");
            });

            button.classList.add("selected");
        });

        categoryOptions.appendChild(button);
    });
}

transactionType.addEventListener("change", () => {
    categoryInput.value = "";
    updateCategories();
});


// 8. EXPENSE CATEGORY MAPPING
// ========================================

function getBudgetCategory(category) {
    const name = category.trim().toLowerCase();

    if (
        name === "makan minum" ||
        name.includes("makan") ||
        name.includes("minum") ||
        name.includes("food")
    ) {
        return "food";
    }

    if (
        name === "hiburan" ||
        name.includes("hiburan") ||
        name.includes("entertainment")
    ) {
        return "fun";
    }

    return "needs";
}


// 9. CALCULATE BUDGETS FROM TRANSACTIONS
// ========================================

function calculateBudgets() {
    const budgets = {
        food: 0,
        needs: 0,
        savings: 0,
        fun: 0
    };

    financeData.transactions.forEach(transaction => {
        const amount = toCents(transaction.amount);

        if (transaction.type === "income") {
            // Allocate each income independently.
            const food = Math.round(amount * 0.45);
            const needs = Math.round(amount * 0.20);
            const savings = Math.round(amount * 0.20);

            // Remaining cents go to entertainment.
            const fun = amount - food - needs - savings;

            budgets.food += food;
            budgets.needs += needs;
            budgets.savings += savings;
            budgets.fun += fun;

        } else {
            const category = getBudgetCategory(transaction.category);

            budgets[category] -= amount;
        }
    });

    return {
        food: fromCents(budgets.food),
        needs: fromCents(budgets.needs),
        savings: fromCents(budgets.savings),
        fun: fromCents(budgets.fun)
    };
}


// 10. ADD TRANSACTION
// ========================================

transactionForm.addEventListener("submit", event => {
    event.preventDefault();

    const type = getTransactionType();
    const category = categoryInput.value.trim();
    const amount = Number(amountInput.value);
    const notes = notesInput.value.trim();

    if (!category) {
        alert("Sila masukkan kategori transaksi.");
        categoryInput.focus();
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Sila masukkan jumlah yang sah.");
        amountInput.focus();
        return;
    }

    const transaction = {
        id: crypto.randomUUID
            ? crypto.randomUUID()
            : Date.now().toString() + Math.random().toString(16).slice(2),

        type,
        category,
        amount: fromCents(toCents(amount)),
        notes,
        date: new Date().toISOString()
    };

    financeData.transactions.push(transaction);

    saveData();
    updateDashboard();

    transactionForm.reset();
    updateCategories();

    showPage(homePage);

    alert("Transaksi berjaya disimpan");
});


// 11. DELETE TRANSACTION
// ========================================

function deleteTransaction(transactionId) {
    const transaction = financeData.transactions.find(item =>
        item.id === transactionId
    );

    if (!transaction) return;

    const confirmed = confirm(
        `Adakah anda pasti mahu memadam transaksi ini?\n\n` +
        `${transaction.category} - ${formatRM(transaction.amount)}`
    );

    if (!confirmed) return;

    financeData.transactions = financeData.transactions.filter(item =>
        item.id !== transactionId
    );

    // Recalculate everything after deletion.
    saveData();
    updateDashboard();
}


// 12. CALCULATE TOTALS
// ========================================

function calculateTotals() {
    let income = 0;
    let expense = 0;

    financeData.transactions.forEach(transaction => {
        if (transaction.type === "income") {
            income += toCents(transaction.amount);
        } else {
            expense += toCents(transaction.amount);
        }
    });

    return {
        income: fromCents(income),
        expense: fromCents(expense),
        balance: fromCents(income - expense)
    };
}


// 13. UPDATE DASHBOARD
// ========================================

function updateDashboard() {
    const totals = calculateTotals();
    const budgets = calculateBudgets();

    totalIncome.textContent = formatRM(totals.income);
    totalExpense.textContent = formatRM(totals.expense);
    totalBalance.textContent = formatRM(totals.balance);

    foodBudget.textContent = formatRM(budgets.food);
    needsBudget.textContent = formatRM(budgets.needs);
    funBudget.textContent = formatRM(budgets.fun);
    savingsBudget.textContent = formatRM(budgets.savings);

    renderTransactions();
    updateExpenseChart();
}


// 14. DISPLAY TRANSACTION HISTORY
// ========================================

function renderTransactions() {
    transactionList.innerHTML = "";

    if (financeData.transactions.length === 0) {
        const message = document.createElement("p");

        message.className = "empty-message";
        message.textContent = "Belum ada transaksi.";

        transactionList.appendChild(message);
        return;
    }

    const sortedTransactions = [...financeData.transactions].reverse();

    sortedTransactions.forEach(transaction => {
        const item = document.createElement("div");
        item.className = "transaction-item";

        const details = document.createElement("div");
        details.className = "transaction-details";

        const title = document.createElement("h3");
        title.textContent = transaction.category;

        const date = document.createElement("p");
        date.textContent = new Date(transaction.date).toLocaleDateString(
            "ms-MY",
            {
                day: "numeric",
                month: "short",
                year: "numeric"
            }
        );

        if (transaction.notes) {
            date.textContent += " • " + transaction.notes;
        }

        const amount = document.createElement("p");

        amount.className = transaction.type === "income"
            ? "income-amount"
            : "expense-amount";

        amount.textContent =
            (transaction.type === "income" ? "+" : "-") +
            formatRM(transaction.amount);

        // Delete button
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteTransaction(transaction.id);
        });

        details.appendChild(title);
        details.appendChild(date);

        item.appendChild(details);
        item.appendChild(amount);
        item.appendChild(deleteButton);

        transactionList.appendChild(item);
    });
}


// 15. EXPENSE PIE CHART
// ========================================

function updateExpenseChart() {
    if (!expenseChart || typeof Chart === "undefined") return;

    const expenseCategories = {};

    financeData.transactions.forEach(transaction => {
        if (transaction.type === "expense") {
            expenseCategories[transaction.category] =
                (expenseCategories[transaction.category] || 0) +
                transaction.amount;
        }
    });

    const labels = Object.keys(expenseCategories);
    const values = Object.values(expenseCategories);

    if (expenseChartInstance) {
        expenseChartInstance.destroy();
    }

    const isLightMode = document.body.classList.contains("light-mode");

    expenseChartInstance = new Chart(expenseChart, {
        type: "pie",

        data: {
            labels,

            datasets: [{
                data: values,

                backgroundColor: [
                    "#F17FA8",
                    "#7789FF",
                    "#45C486",
                    "#F5C26B",
                    "#B58BFF",
                    "#54C6D8",
                    "#FF9671"
                ],

                borderWidth: 2,
                borderColor: isLightMode ? "#FFFFFF" : "#080F52"
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: true,

            plugins: {
                legend: {
                    position: "bottom",

                    labels: {
                        color: isLightMode ? "#202235" : "#FFFFFF",
                        padding: 15
                    }
                }
            }
        }
    });
}


// 16. INITIALIZE WEBSITE
// ========================================

updateCategories();
updateDashboard();
