// ------------------- DOM Elements -------------------
const date = document.getElementById('date');
const description = document.getElementById('description');
const category = document.getElementById('category');
const amount = document.getElementById('amount');
const addBtn = document.getElementById('add');

const incomeEl = document.getElementById('income');
const totalExpenseEl = document.getElementById('total-expense');
const remainingBalanceEl = document.getElementById('reme-balance');
const transactionsBody = document.getElementById('transactionsBody');

const ul = document.querySelector('ul');
const menuIcon = document.querySelector('.menu-icon');

// ------------------- Menu Toggle -------------------
let menuVisible = false;
menuIcon.addEventListener('click', () => {
  ul.style.visibility = menuVisible ? "hidden" : "visible";
  menuVisible = !menuVisible;
});

// ------------------- Chart Setup -------------------
const ctx = document.getElementById('categoryChart').getContext('2d');
const defaultCategories = ['Food', 'Travel', 'Utilities', 'Entertainment'];

// Get categories from localStorage
function getCategories() {
  return JSON.parse(localStorage.getItem('categories')) || defaultCategories;
}

let categoryLabels = getCategories();

const chartData = {
  labels: categoryLabels,
  datasets: [{
    label: 'Expenses',
    data: new Array(categoryLabels.length).fill(0),
    backgroundColor: ['#4F46E5', '#22C55E', '#FACC15', '#EF4444', '#F97316', '#8B5CF6', '#EC4899', '#06B6D4'],
    borderWidth: 1
  }]
};

const categoryChart = new Chart(ctx, {
  type: 'doughnut',
  data: chartData,
  options: {
    responsive: true,
    plugins: {
      legend: { position: 'bottom' }
    }
  }
});

// Update chart when categories change
function updateChartCategories() {
  const newCategories = getCategories();
  if (JSON.stringify(newCategories) !== JSON.stringify(categoryLabels)) {
    categoryLabels = newCategories;
    chartData.labels = categoryLabels;
    chartData.datasets[0].data = new Array(categoryLabels.length).fill(0);
    categoryChart.update();
    updateChartData(); // Recalculate with new categories
  }
}

// ------------------- State -------------------
let expenses = [];
let totalIncome = parseFloat(localStorage.getItem('totalIncome')) || 0;

// Budget elements
const budgetTracker = document.getElementById('budgetTracker');
const budgetLimitEl = document.getElementById('budgetLimit');
const monthlySpentEl = document.getElementById('monthlySpent');
const budgetRemainingEl = document.getElementById('budgetRemaining');
const budgetProgressFill = document.getElementById('budgetProgressFill');
const budgetProgressText = document.getElementById('budgetProgressText');
const budgetAlert = document.getElementById('budgetAlert');
const budgetAlertText = document.getElementById('budgetAlertText');

// ------------------- Monthly Budget Reset -------------------
function checkAndResetMonthlyBudget() {
  const lastResetDate = localStorage.getItem('lastBudgetReset');
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  
  if (lastResetDate) {
    const lastReset = new Date(lastResetDate);
    const lastMonth = lastReset.getMonth();
    const lastYear = lastReset.getFullYear();
    
    // If month or year changed, reset monthly spending
    if (currentMonth !== lastMonth || currentYear !== lastYear) {
      localStorage.setItem('monthlySpending', '0');
      localStorage.setItem('lastBudgetReset', currentDate.toISOString());
    }
  } else {
    // First time - set the reset date
    localStorage.setItem('lastBudgetReset', currentDate.toISOString());
    localStorage.setItem('monthlySpending', '0');
  }
}

// Get current month's expenses
function getCurrentMonthExpenses() {
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  
  return expenses.filter(exp => {
    const expDate = new Date(exp.date);
    return expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear;
  });
}

// Calculate monthly spending
function calculateMonthlySpending() {
  const monthlyExpenses = getCurrentMonthExpenses();
  const monthlyTotal = monthlyExpenses.reduce((sum, exp) => sum + (parseFloat(exp.amount) || 0), 0);
  localStorage.setItem('monthlySpending', monthlyTotal.toString());
  return monthlyTotal;
}

// Update budget display
function updateBudgetDisplay() {
  const monthlyBudget = parseFloat(localStorage.getItem('monthlyBudget'));
  const budgetAlertEnabled = localStorage.getItem('budgetAlert') === 'true';
  
  if (!monthlyBudget || monthlyBudget <= 0) {
    if (budgetTracker) {
      budgetTracker.style.display = 'none';
    }
    return;
  }
  
  // Show budget tracker
  if (budgetTracker) {
    budgetTracker.style.display = 'block';
  }
  
  // Calculate monthly spending
  const monthlySpent = calculateMonthlySpending();
  const remaining = monthlyBudget - monthlySpent;
  const percentage = (monthlySpent / monthlyBudget) * 100;
  
  // Update display
  if (budgetLimitEl) budgetLimitEl.textContent = formatCurrency(monthlyBudget);
  if (monthlySpentEl) monthlySpentEl.textContent = formatCurrency(monthlySpent);
  if (budgetRemainingEl) {
    budgetRemainingEl.textContent = formatCurrency(Math.max(0, remaining));
    budgetRemainingEl.style.color = remaining >= 0 ? '#22C55E' : '#EF4444';
  }
  
  // Update progress bar
  if (budgetProgressFill) {
    const progressPercent = Math.min(100, Math.max(0, percentage));
    budgetProgressFill.style.width = `${progressPercent}%`;
    
    // Change color based on percentage
    if (progressPercent >= 100) {
      budgetProgressFill.style.background = '#EF4444';
    } else if (progressPercent >= 80) {
      budgetProgressFill.style.background = 'linear-gradient(90deg, #FACC15 0%, #EF4444 100%)';
    } else if (progressPercent >= 50) {
      budgetProgressFill.style.background = 'linear-gradient(90deg, #22C55E 0%, #FACC15 100%)';
    } else {
      budgetProgressFill.style.background = '#22C55E';
    }
  }
  
  if (budgetProgressText) {
    budgetProgressText.textContent = `${percentage.toFixed(1)}%`;
  }
  
  // Show alerts if enabled
  if (budgetAlertEnabled && budgetAlert) {
    if (monthlySpent >= monthlyBudget) {
      // Budget exceeded
      budgetAlert.className = 'budget-alert danger';
      budgetAlertText.textContent = `Budget exceeded by ${formatCurrency(Math.abs(remaining))}!`;
      budgetAlert.style.display = 'flex';
    } else if (percentage >= 90) {
      // Near budget limit
      budgetAlert.className = 'budget-alert danger';
      budgetAlertText.textContent = `Warning: You've used ${percentage.toFixed(1)}% of your budget!`;
      budgetAlert.style.display = 'flex';
    } else if (percentage >= 75) {
      // Approaching budget
      budgetAlert.className = 'budget-alert warning';
      budgetAlertText.textContent = `You've used ${percentage.toFixed(1)}% of your budget.`;
      budgetAlert.style.display = 'flex';
    } else {
      budgetAlert.style.display = 'none';
    }
  } else if (budgetAlert) {
    budgetAlert.style.display = 'none';
  }
}

// ------------------- On Page Load -------------------
window.addEventListener('DOMContentLoaded', () => {
  // Check and reset monthly budget if needed
  checkAndResetMonthlyBudget();
  
  // Initialize chart with current categories
  updateChartCategories();
  
  const savedExpenses = localStorage.getItem('expenses');
  if (savedExpenses) {
    expenses = JSON.parse(savedExpenses).map(exp => ({
      ...exp,
      amount: parseFloat(exp.amount) || 0
    }));
    expenses.forEach(addExpenseToTable);
    updateBalances();
    updateChartData();
  }

  // Initialize income and balances
  incomeEl.textContent = formatCurrency(totalIncome);
  const storedRemaining = parseFloat(localStorage.getItem('remainingBalance'));
  const remaining = isNaN(storedRemaining) ? totalIncome : storedRemaining;
  remainingBalanceEl.textContent = formatCurrency(remaining);
  
  // Update budget display
  updateBudgetDisplay();
  
  // Listen for category updates
  window.addEventListener('categoriesUpdated', () => {
    updateChartCategories();
  });
  
  window.addEventListener('storage', (e) => {
    if (e.key === 'categories') {
      updateChartCategories();
    } else if (e.key === 'monthlyBudget' || e.key === 'budgetAlert') {
      updateBudgetDisplay();
    } else if (e.key === 'currency') {
      // Update all currency displays when currency changes
      updateBalances();
      updateBudgetDisplay();
      // Reload expense table with new currency
      transactionsBody.innerHTML = '';
      expenses.forEach(addExpenseToTable);
    } else if (e.key === 'expenses') {
      // Reload expenses and update budget when expenses change
      const savedExpenses = localStorage.getItem('expenses');
      if (savedExpenses) {
        expenses = JSON.parse(savedExpenses).map(exp => ({
          ...exp,
          amount: parseFloat(exp.amount) || 0
        }));
        updateBudgetDisplay();
      }
    }
  });
  
  // Listen for expense added event
  window.addEventListener('expenseAdded', () => {
    updateBudgetDisplay();
  });
  
  // Listen for expense deleted event
  window.addEventListener('expenseDeleted', () => {
    // Reload expenses and update displays
    const savedExpenses = localStorage.getItem('expenses');
    if (savedExpenses) {
      expenses = JSON.parse(savedExpenses).map(exp => ({
        ...exp,
        amount: parseFloat(exp.amount) || 0
      }));
      transactionsBody.innerHTML = '';
      expenses.forEach(addExpenseToTable);
      updateBalances();
      updateChartData();
      updateBudgetDisplay();
    }
  });
  
  // Listen for expense updated event
  window.addEventListener('expenseUpdated', () => {
    // Reload expenses and update displays
    const savedExpenses = localStorage.getItem('expenses');
    if (savedExpenses) {
      expenses = JSON.parse(savedExpenses).map(exp => ({
        ...exp,
        amount: parseFloat(exp.amount) || 0
      }));
      transactionsBody.innerHTML = '';
      expenses.forEach(addExpenseToTable);
      updateBalances();
      updateChartData();
      updateBudgetDisplay();
    }
  });
  
  // Listen for currency update event
  window.addEventListener('currencyUpdated', () => {
    updateBalances();
    updateBudgetDisplay();
    // Reload expense table with new currency
    transactionsBody.innerHTML = '';
    expenses.forEach(addExpenseToTable);
  });
  
  // Listen for income update event
  window.addEventListener('incomeUpdated', () => {
    totalIncome = parseFloat(localStorage.getItem('totalIncome')) || 0;
    updateBalances();
    updateBudgetDisplay();
  });
  
  // Listen for storage changes (for cross-tab updates)
  window.addEventListener('storage', (e) => {
    if (e.key === 'totalIncome') {
      totalIncome = parseFloat(localStorage.getItem('totalIncome')) || 0;
      updateBalances();
      updateBudgetDisplay();
    }
  });
});

// ------------------- Click Income to Set Monthly Income -------------------
incomeEl.addEventListener('click', () => {
  const currency = getCurrency();
  const newIncomeStr = prompt(`Enter your monthly income (${currency}):`, totalIncome || 0);
  if (newIncomeStr !== null) {
    const newIncome = parseFloat(newIncomeStr);
    if (!isNaN(newIncome) && newIncome >= 0) {
      totalIncome = newIncome;
      localStorage.setItem('totalIncome', totalIncome.toFixed(2));
      updateBalances();
    } else {
      alert("Please enter a valid number for income.");
    }
  }
});

// ------------------- Add Expense Button Logic -------------------
addBtn.addEventListener('click', () => {
  const expeDate = date.value.trim();
  const expeDescription = description.value.trim();
  const expeCategory = category.value.trim();
  const expeAmount = amount.value.trim();

  if (!expeDate || !expeDescription || !expeCategory || !expeAmount) {
    alert("Please fill in all fields.");
    return;
  }

  const expense = {
    date: expeDate,
    description: expeDescription,
    category: expeCategory,
    amount: parseFloat(expeAmount)
  };

  expenses.push(expense);
  localStorage.setItem('expenses', JSON.stringify(expenses));

  addExpenseToTable(expense);
  updateBalances();
  updateChartData();
  updateBudgetDisplay(); // Update budget after adding expense

  // Check budget alerts
  const monthlyBudget = parseFloat(localStorage.getItem('monthlyBudget'));
  const budgetAlertEnabled = localStorage.getItem('budgetAlert') === 'true';
  
  if (budgetAlertEnabled && monthlyBudget > 0) {
    const monthlySpent = calculateMonthlySpending();
    const percentage = (monthlySpent / monthlyBudget) * 100;
    
    if (monthlySpent >= monthlyBudget) {
      alert(`⚠️ Budget Exceeded!\n\nYou've exceeded your monthly budget of ${formatCurrency(monthlyBudget)} by ${formatCurrency(monthlySpent - monthlyBudget)}.`);
    } else if (percentage >= 90) {
      alert(`⚠️ Budget Warning!\n\nYou've used ${percentage.toFixed(1)}% of your monthly budget. Only ${formatCurrency(monthlyBudget - monthlySpent)} remaining.`);
    }
  }

  // Clear form
  date.value = "";
  description.value = "";
  category.value = "";
  amount.value = "";
});

// ------------------- Add Expense Row -------------------
function addExpenseToTable(expense) {
  const amountNum = parseFloat(expense.amount) || 0;
  const row = document.createElement('tr');
  row.innerHTML = `
    <td>${expense.date}</td>
    <td>${expense.description}</td>
    <td>${expense.category}</td>
    <td class="negative">${formatCurrencyDisplay(amountNum, true)}</td>
  `;
  transactionsBody.appendChild(row);
}

// ------------------- Balance Calculation -------------------
function updateBalances() {
  const totalExpense = expenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
  const remaining = totalIncome - totalExpense;

  incomeEl.textContent = formatCurrency(totalIncome);
  totalExpenseEl.textContent = formatCurrency(totalExpense);
  remainingBalanceEl.textContent = formatCurrency(remaining);

  localStorage.setItem('remainingBalance', remaining.toFixed(2));
  
  // Also update budget display when balances change
  updateBudgetDisplay();
}

// ------------------- Chart Update -------------------
function updateChartData() {
  const categorySums = {};
  
  // Initialize all categories to 0
  categoryLabels.forEach(cat => {
    categorySums[cat] = 0;
  });

  expenses.forEach(exp => {
    const amountNum = parseFloat(exp.amount) || 0;
    if (categorySums.hasOwnProperty(exp.category)) {
      categorySums[exp.category] += amountNum;
    } else {
      // Handle categories that might not be in the list
      if (!categorySums[exp.category]) {
        categorySums[exp.category] = 0;
      }
      categorySums[exp.category] += amountNum;
    }
  });

  chartData.datasets[0].data = categoryLabels.map(cat => categorySums[cat] || 0);
  categoryChart.update();
}
