// Get DOM elements
const currencySelect = document.getElementById('currency');
const saveCurrencyBtn = document.getElementById('saveCurrency');
const currencyIcon = document.getElementById('currencyIcon');
const totalIncomeInput = document.getElementById('totalIncome');
const saveIncomeBtn = document.getElementById('saveIncome');
const monthlyBudgetInput = document.getElementById('monthlyBudget');
const budgetAlertCheckbox = document.getElementById('budgetAlert');
const saveBudgetBtn = document.getElementById('saveBudget');
const newCategoryInput = document.getElementById('newCategory');
const addCategoryBtn = document.getElementById('addCategory');
const categoriesList = document.getElementById('categoriesList');
const clearAllCategoriesBtn = document.getElementById('clearAllCategories');
const exportDataBtn = document.getElementById('exportData');
const exportCSVBtn = document.getElementById('exportCSV');
const importDataBtn = document.getElementById('importData');
const importFileInput = document.getElementById('importFile');
const clearAllDataBtn = document.getElementById('clearAllData');
const messageDiv = document.getElementById('message');

// Menu toggle
const ul = document.querySelector('ul');
const menuIcon = document.querySelector('.menu-icon');
let menuVisible = false;
if (menuIcon) {
    menuIcon.addEventListener('click', () => {
        ul.style.visibility = menuVisible ? "hidden" : "visible";
        menuVisible = !menuVisible;
    });
}

// Default categories
const defaultCategories = ['Food', 'Travel', 'Utilities', 'Entertainment'];

// Load settings on page load
window.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    loadCategories();
});

// Map currency symbols to Font Awesome icons
function getCurrencyIcon(currencySymbol) {
    const iconMap = {
        '$': 'fa-dollar-sign',
        '€': 'fa-euro-sign',
        '£': 'fa-sterling-sign',
        '₹': 'fa-rupee-sign',
        '¥': 'fa-yen-sign',
        '₽': 'fa-ruble-sign'
    };
    return iconMap[currencySymbol] || 'fa-dollar-sign';
}

// Update currency icon
function updateCurrencyIcon(currencySymbol) {
    if (currencyIcon) {
        const iconClass = getCurrencyIcon(currencySymbol);
        currencyIcon.className = `fa-solid ${iconClass}`;
    }
    // Also update income placeholder
    updateIncomePlaceholder(currencySymbol);
}

// Update income input placeholder with currency symbol
function updateIncomePlaceholder(currencySymbol) {
    if (totalIncomeInput) {
        totalIncomeInput.placeholder = `Enter monthly income (${currencySymbol})`;
    }
}

// Load saved settings
function loadSettings() {
    // Load currency
    const savedCurrency = localStorage.getItem('currency') || '$';
    currencySelect.value = savedCurrency;
    updateCurrencyIcon(savedCurrency);
    
    // Update income input placeholder with currency
    updateIncomePlaceholder(savedCurrency);

    // Load income
    const savedIncome = localStorage.getItem('totalIncome');
    if (savedIncome) {
        totalIncomeInput.value = savedIncome;
    }

    // Load budget
    const savedBudget = localStorage.getItem('monthlyBudget');
    if (savedBudget) {
        monthlyBudgetInput.value = savedBudget;
    }

    // Load budget alert
    const savedBudgetAlert = localStorage.getItem('budgetAlert');
    budgetAlertCheckbox.checked = savedBudgetAlert === 'true';
}

// Load categories
function loadCategories() {
    const savedCategories = JSON.parse(localStorage.getItem('categories')) || defaultCategories;
    displayCategories(savedCategories);
}

// Display categories
function displayCategories(categories) {
    categoriesList.innerHTML = '';
    categories.forEach(category => {
        const tag = document.createElement('div');
        tag.className = 'category-tag';
        tag.innerHTML = `
            <span>${category}</span>
            ${!defaultCategories.includes(category) ? 
                `<button class="remove-btn" data-category="${category}">×</button>` : 
                ''
            }
        `;
        categoriesList.appendChild(tag);
    });

    // Add event listeners to remove buttons
    document.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const category = e.target.getAttribute('data-category');
            removeCategory(category);
        });
    });
    
    // Show/hide clear all button based on custom categories
    updateClearAllButtonVisibility(categories);
}

// Update clear all button visibility
function updateClearAllButtonVisibility(categories) {
    const customCategories = categories.filter(cat => !defaultCategories.includes(cat));
    if (clearAllCategoriesBtn) {
        if (customCategories.length > 0) {
            clearAllCategoriesBtn.style.display = 'inline-flex';
        } else {
            clearAllCategoriesBtn.style.display = 'none';
        }
    }
}

// Save currency
saveCurrencyBtn.addEventListener('click', () => {
    const currency = currencySelect.value;
    localStorage.setItem('currency', currency);
    updateCurrencyIcon(currency);
    
    // Dispatch event to notify other pages to update currency
    window.dispatchEvent(new CustomEvent('currencyUpdated', { detail: currency }));
    
    showMessage('Currency saved successfully!', 'success');
});

// Update icon when currency selection changes
currencySelect.addEventListener('change', () => {
    const selectedCurrency = currencySelect.value;
    updateCurrencyIcon(selectedCurrency);
    updateIncomePlaceholder(selectedCurrency);
});

// Save income
saveIncomeBtn.addEventListener('click', () => {
    const income = parseFloat(totalIncomeInput.value);

    if (isNaN(income) || income < 0) {
        showMessage('Please enter a valid income amount!', 'error');
        return;
    }

    localStorage.setItem('totalIncome', income.toString());
    showMessage('Income saved successfully!', 'success');
    
    // Dispatch event to update dashboard and reports
    window.dispatchEvent(new CustomEvent('incomeUpdated'));
});

// Save budget
saveBudgetBtn.addEventListener('click', () => {
    const budget = parseFloat(monthlyBudgetInput.value);
    const alertEnabled = budgetAlertCheckbox.checked;

    if (isNaN(budget) || budget < 0) {
        showMessage('Please enter a valid budget amount!', 'error');
        return;
    }

    localStorage.setItem('monthlyBudget', budget.toString());
    localStorage.setItem('budgetAlert', alertEnabled.toString());
    showMessage('Budget settings saved successfully!', 'success');
});

// Add category
addCategoryBtn.addEventListener('click', () => {
    const categoryName = newCategoryInput.value.trim();
    
    if (!categoryName) {
        showMessage('Please enter a category name!', 'error');
        return;
    }

    const savedCategories = JSON.parse(localStorage.getItem('categories')) || defaultCategories;
    
    if (savedCategories.includes(categoryName)) {
        showMessage('Category already exists!', 'error');
        return;
    }

    savedCategories.push(categoryName);
    localStorage.setItem('categories', JSON.stringify(savedCategories));
    displayCategories(savedCategories);
    newCategoryInput.value = '';
    
    // Dispatch custom event to notify other pages
    window.dispatchEvent(new CustomEvent('categoriesUpdated', { detail: savedCategories }));
    
    showMessage('Category added successfully!', 'success');
    
    // Update button visibility
    updateClearAllButtonVisibility(savedCategories);
});

// Remove category
function removeCategory(category) {
    if (defaultCategories.includes(category)) {
        showMessage('Default categories cannot be removed!', 'error');
        return;
    }

    if (confirm(`Are you sure you want to remove "${category}" category?`)) {
        const savedCategories = JSON.parse(localStorage.getItem('categories')) || defaultCategories;
        const updatedCategories = savedCategories.filter(cat => cat !== category);
        localStorage.setItem('categories', JSON.stringify(updatedCategories));
        displayCategories(updatedCategories);
        
        // Dispatch custom event to notify other pages
        window.dispatchEvent(new CustomEvent('categoriesUpdated', { detail: updatedCategories }));
        
        showMessage('Category removed successfully!', 'success');
        
        // Update button visibility
        updateClearAllButtonVisibility(updatedCategories);
    }
}

// Clear all custom categories
clearAllCategoriesBtn.addEventListener('click', () => {
    const savedCategories = JSON.parse(localStorage.getItem('categories')) || defaultCategories;
    const customCategories = savedCategories.filter(cat => !defaultCategories.includes(cat));
    
    if (customCategories.length === 0) {
        showMessage('No custom categories to clear!', 'error');
        return;
    }
    
    if (confirm(`Are you sure you want to remove all ${customCategories.length} custom categor${customCategories.length === 1 ? 'y' : 'ies'}? This will keep only the default categories (Food, Travel, Utilities, Entertainment).`)) {
        // Keep only default categories
        localStorage.setItem('categories', JSON.stringify(defaultCategories));
        displayCategories(defaultCategories);
        
        // Dispatch custom event to notify other pages
        window.dispatchEvent(new CustomEvent('categoriesUpdated', { detail: defaultCategories }));
        
        showMessage(`All custom categories cleared! ${customCategories.length} categor${customCategories.length === 1 ? 'y' : 'ies'} removed.`, 'success');
        
        // Update button visibility (will hide since no custom categories remain)
        updateClearAllButtonVisibility(defaultCategories);
    }
});

// Export data as JSON
exportDataBtn.addEventListener('click', () => {
    const expenses = JSON.parse(localStorage.getItem('expenses')) || [];
    const totalIncome = localStorage.getItem('totalIncome') || '0';
    const remainingBalance = localStorage.getItem('remainingBalance') || '0';
    const monthlyBudget = localStorage.getItem('monthlyBudget') || '';
    const currency = localStorage.getItem('currency') || '$';
    const categories = JSON.parse(localStorage.getItem('categories')) || defaultCategories;

    const data = {
        expenses,
        totalIncome,
        remainingBalance,
        monthlyBudget,
        currency,
        categories,
        exportDate: new Date().toISOString()
    };

    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `expense-tracker-export-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showMessage('Data exported successfully!', 'success');
});

// Export data as CSV
exportCSVBtn.addEventListener('click', () => {
    const expenses = JSON.parse(localStorage.getItem('expenses')) || [];
    
    if (expenses.length === 0) {
        showMessage('No expenses to export!', 'error');
        return;
    }

    // CSV header
    let csv = 'Date,Description,Category,Amount\n';
    
    // CSV rows
    expenses.forEach(exp => {
        csv += `${exp.date},${exp.description},${exp.category},${exp.amount}\n`;
    });

    const dataBlob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `expense-tracker-export-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showMessage('Data exported to CSV successfully!', 'success');
});

// Import data
importDataBtn.addEventListener('click', () => {
    importFileInput.click();
});

importFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const data = JSON.parse(event.target.result);
            
            if (confirm('This will replace all your current data. Are you sure?')) {
                if (data.expenses) localStorage.setItem('expenses', JSON.stringify(data.expenses));
                if (data.totalIncome) localStorage.setItem('totalIncome', data.totalIncome);
                if (data.remainingBalance) localStorage.setItem('remainingBalance', data.remainingBalance);
                if (data.monthlyBudget) localStorage.setItem('monthlyBudget', data.monthlyBudget);
                if (data.currency) localStorage.setItem('currency', data.currency);
                if (data.categories) localStorage.setItem('categories', JSON.stringify(data.categories));

                loadSettings();
                loadCategories();
                showMessage('Data imported successfully!', 'success');
            }
        } catch (error) {
            showMessage('Error importing data. Please check the file format!', 'error');
        }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset file input
});

// Clear all data
clearAllDataBtn.addEventListener('click', () => {
    if (confirm('Are you absolutely sure? This will delete ALL your expenses, income, and settings. This action cannot be undone!')) {
        if (confirm('Last chance! Click OK to permanently delete all data.')) {
            localStorage.clear();
            showMessage('All data has been cleared!', 'success');
            setTimeout(() => {
                window.location.href = 'Home.html';
            }, 2000);
        }
    }
});

// Show message
function showMessage(text, type) {
    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
    
    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 3000);
}

// Allow Enter key to add category
newCategoryInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addCategoryBtn.click();
    }
});
