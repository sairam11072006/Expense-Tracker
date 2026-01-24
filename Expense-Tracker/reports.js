// Get DOM elements
const startDateInput = document.getElementById('startDate');
const endDateInput = document.getElementById('endDate');
const applyFilterBtn = document.getElementById('applyFilter');
const resetFilterBtn = document.getElementById('resetFilter');
const reportsContent = document.getElementById('reportsContent');
const noDataMessage = document.getElementById('noDataMessage');

// Stats elements
const totalExpensesEl = document.getElementById('totalExpenses');
const totalIncomeEl = document.getElementById('totalIncome');
const remainingBalanceEl = document.getElementById('remainingBalance');
const transactionCountEl = document.getElementById('transactionCount');
const reportsTableBody = document.getElementById('reportsTableBody');

// Menu toggle
const ul = document.querySelector('ul');
const menuIcon = document.querySelector('.menu-icon');
let menuVisible = false;
menuIcon.addEventListener('click', () => {
    ul.style.visibility = menuVisible ? "hidden" : "visible";
    menuVisible = !menuVisible;
});

// Initialize date filters to current month
const today = new Date();
const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);

startDateInput.value = firstDayOfMonth.toISOString().split('T')[0];
endDateInput.value = lastDayOfMonth.toISOString().split('T')[0];

// Chart instances
let categoryChart = null;
let monthlyChart = null;

// Default categories
const defaultCategories = ['Food', 'Travel', 'Utilities', 'Entertainment'];

// Load and display reports
function loadReports() {
    const expenses = JSON.parse(localStorage.getItem('expenses')) || [];
    const totalIncome = parseFloat(localStorage.getItem('totalIncome')) || 0;
    
    // Get filter dates
    const startDateStr = startDateInput.value;
    const endDateStr = endDateInput.value;
    
    // Validate date range
    if (startDateStr && endDateStr) {
        const startDate = new Date(startDateStr);
        const endDate = new Date(endDateStr);
        
        if (startDate > endDate) {
            alert('Start date must be before or equal to end date!');
            return;
        }
    }
    
    // Filter expenses by date range
    let filteredExpenses = expenses;
    if (startDateStr || endDateStr) {
        filteredExpenses = expenses.filter(exp => {
            const expDate = new Date(exp.date);
            expDate.setHours(0, 0, 0, 0); // Reset time to start of day
            
            if (startDateStr) {
                const startDate = new Date(startDateStr);
                startDate.setHours(0, 0, 0, 0);
                if (expDate < startDate) return false;
            }
            
            if (endDateStr) {
                const endDate = new Date(endDateStr);
                endDate.setHours(23, 59, 59, 999); // Set to end of day
                if (expDate > endDate) return false;
            }
            
            return true;
        });
    }
    
    // Check if there's data
    if (filteredExpenses.length === 0) {
        reportsContent.style.display = 'none';
        noDataMessage.style.display = 'block';
        return;
    }
    
    reportsContent.style.display = 'block';
    noDataMessage.style.display = 'none';
    
    // Calculate statistics
    const totalExpenses = filteredExpenses.reduce((sum, exp) => {
        return sum + (parseFloat(exp.amount) || 0);
    }, 0);
    
    const remaining = totalIncome - totalExpenses;
    
    // Update stats
    totalExpensesEl.textContent = formatCurrency(totalExpenses);
    totalIncomeEl.textContent = formatCurrency(totalIncome);
    remainingBalanceEl.textContent = formatCurrency(remaining);
    transactionCountEl.textContent = filteredExpenses.length;
    
    // Update remaining balance color
    if (remaining >= 0) {
        remainingBalanceEl.className = 'value positive';
    } else {
        remainingBalanceEl.className = 'value negative';
    }
    
    // Update category chart
    updateCategoryChart(filteredExpenses);
    
    // Update monthly chart
    updateMonthlyChart(filteredExpenses);
    
    // Update expenses table
    updateExpensesTable(filteredExpenses);
}

// Update category chart
function updateCategoryChart(expenses) {
    const defaultCategories = ['Food', 'Travel', 'Utilities', 'Entertainment'];
    const categories = JSON.parse(localStorage.getItem('categories')) || defaultCategories;
    const categorySums = {};
    
    // Initialize all categories to 0
    categories.forEach(cat => {
        categorySums[cat] = 0;
    });
    
    expenses.forEach(exp => {
        const amount = parseFloat(exp.amount) || 0;
        if (categorySums.hasOwnProperty(exp.category)) {
            categorySums[exp.category] += amount;
        } else {
            // Handle categories that might not be in the list
            if (!categorySums[exp.category]) {
                categorySums[exp.category] = 0;
            }
            categorySums[exp.category] += amount;
        }
    });
    
    const ctx = document.getElementById('categoryChart').getContext('2d');
    
    if (categoryChart) {
        categoryChart.destroy();
    }
    
    // Color palette for categories (supports up to 8 categories)
    const colors = ['#4F46E5', '#22C55E', '#FACC15', '#EF4444', '#F97316', '#8B5CF6', '#EC4899', '#06B6D4'];
    
    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(categorySums),
            datasets: [{
                label: 'Expenses by Category',
                data: Object.values(categorySums),
                backgroundColor: Object.keys(categorySums).map((_, i) => colors[i % colors.length]),
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

// Update monthly chart
function updateMonthlyChart(expenses) {
    // Group expenses by month
    const monthlyData = {};
    
    expenses.forEach(exp => {
        const date = new Date(exp.date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const monthLabel = date.toLocaleString('default', { month: 'short', year: 'numeric' });
        
        if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = { label: monthLabel, total: 0 };
        }
        monthlyData[monthKey].total += parseFloat(exp.amount) || 0;
    });
    
    // Sort by month
    const sortedMonths = Object.keys(monthlyData).sort();
    const labels = sortedMonths.map(key => monthlyData[key].label);
    const data = sortedMonths.map(key => monthlyData[key].total);
    
    const ctx = document.getElementById('monthlyChart').getContext('2d');
    
    if (monthlyChart) {
        monthlyChart.destroy();
    }
    
    monthlyChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Monthly Expenses',
                data: data,
                backgroundColor: 'rgba(88, 88, 230, 0.8)',
                borderColor: 'rgba(88, 88, 230, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return formatCurrency(value);
                        }
                    }
                }
            }
        }
    });
}

// Update expenses table
function updateExpensesTable(expenses) {
    reportsTableBody.innerHTML = '';
    
    // Sort by date (newest first)
    const sortedExpenses = [...expenses].sort((a, b) => {
        return new Date(b.date) - new Date(a.date);
    });
    
    sortedExpenses.forEach(exp => {
        const row = document.createElement('tr');
        const amount = parseFloat(exp.amount) || 0;
        row.innerHTML = `
            <td>${exp.date}</td>
            <td>${exp.description}</td>
            <td>${exp.category}</td>
            <td class="negative">${formatCurrencyDisplay(amount, true)}</td>
        `;
        reportsTableBody.appendChild(row);
    });
}

// Apply filter functionality
function applyFilter() {
    // Validate inputs
    const startDateStr = startDateInput.value;
    const endDateStr = endDateInput.value;
    
    if (startDateStr && endDateStr) {
        const startDate = new Date(startDateStr);
        const endDate = new Date(endDateStr);
        
        if (startDate > endDate) {
            alert('Start date must be before or equal to end date!');
            return;
        }
    }
    
    // Load reports with applied filter
    loadReports();
}

// Reset filter functionality
function resetFilter() {
    // Clear date filters to show all expenses
    startDateInput.value = '';
    endDateInput.value = '';
    
    // Reload reports with all expenses
    loadReports();
}

// Event listeners
applyFilterBtn.addEventListener('click', applyFilter);
resetFilterBtn.addEventListener('click', resetFilter);

// Allow Enter key to apply filter
startDateInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        applyFilter();
    }
});

endDateInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        applyFilter();
    }
});

// Load reports on page load
window.addEventListener('DOMContentLoaded', loadReports);

// Listen for category updates
window.addEventListener('categoriesUpdated', () => {
    loadReports();
});

window.addEventListener('storage', (e) => {
    if (e.key === 'categories') {
        loadReports();
    } else if (e.key === 'currency') {
        loadReports();
    }
});

// Listen for currency update event
window.addEventListener('currencyUpdated', () => {
    loadReports();
});

// Listen for expense deleted event
window.addEventListener('expenseDeleted', () => {
    loadReports();
});

// Listen for expense updated event
window.addEventListener('expenseUpdated', () => {
    loadReports();
});

// Listen for income update event
window.addEventListener('incomeUpdated', () => {
    loadReports();
});

window.addEventListener('storage', (e) => {
    if (e.key === 'totalIncome') {
        loadReports();
    }
});
