const date = document.getElementById('date');
const description = document.getElementById('description');
const category = document.getElementById('category');
const amount = document.getElementById('amount');
const addBtn = document.getElementById('add');
const cancelBtn = document.getElementById('cancel');
const ul = document.querySelector('ul');
const menuIcon = document.querySelector('.menu-icon');
let menu = true
menuIcon.addEventListener('click',()=>{
    if(!menu){
     ul.style.visibility = "hidden"
     menu = true;
    }else{
     ul.style.visibility = "visible"
    menu=false; 

    }
  });


const transactionsBody = document.getElementById('transactionsBody');

// Default categories
const defaultCategories = ['Food', 'Travel', 'Utilities', 'Entertainment'];

// Load categories from localStorage
function loadCategories() {
    const savedCategories = JSON.parse(localStorage.getItem('categories')) || defaultCategories;
    populateCategoryDropdown(savedCategories);
}

// Populate category dropdown
function populateCategoryDropdown(categories) {
    category.innerHTML = '';
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        category.appendChild(option);
    });
}

let expenses = [];
let editingIndex = null; // Track which expense is being edited

window.addEventListener('DOMContentLoaded',()=>{
    // Load categories
    loadCategories();
    
    // Load expenses
    const saved = localStorage.getItem('expenses');
    if(saved){
        expenses = JSON.parse(saved);
        expenses.forEach((exp, index) => addExpensesToTabel(exp, index));
    }
    
    // Listen for custom event when categories are updated in settings
    window.addEventListener('categoriesUpdated', (e) => {
        if (e.detail) {
            populateCategoryDropdown(e.detail);
        } else {
            loadCategories();
        }
    });
    
    // Listen for storage changes (for cross-tab updates)
    window.addEventListener('storage', (e) => {
        if (e.key === 'categories') {
            loadCategories();
        } else if (e.key === 'currency') {
            // Reload table with new currency
            transactionsBody.innerHTML = '';
            expenses.forEach((exp, index) => addExpensesToTabel(exp, index));
        } else if (e.key === 'expenses') {
            // Reload expenses when changed in another tab
            const saved = localStorage.getItem('expenses');
            if(saved){
                expenses = JSON.parse(saved);
                transactionsBody.innerHTML = '';
                expenses.forEach((exp, index) => addExpensesToTabel(exp, index));
            }
        }
    });
    
    // Listen for currency update event
    window.addEventListener('currencyUpdated', () => {
        transactionsBody.innerHTML = '';
        expenses.forEach((exp, index) => addExpensesToTabel(exp, index));
    });
    
    // Listen for expense deleted event
    window.addEventListener('expenseDeleted', () => {
        // Reload expenses
        const saved = localStorage.getItem('expenses');
        if(saved){
            expenses = JSON.parse(saved);
            transactionsBody.innerHTML = '';
            expenses.forEach((exp, index) => addExpensesToTabel(exp, index));
        }
        // Reset form if editing
        if (editingIndex !== null) {
            resetForm();
        }
    });
    
    // Listen for expense updated event
    window.addEventListener('expenseUpdated', () => {
        // Reload expenses
        const saved = localStorage.getItem('expenses');
        if(saved){
            expenses = JSON.parse(saved);
            transactionsBody.innerHTML = '';
            expenses.forEach((exp, index) => addExpensesToTabel(exp, index));
        }
    });
    
    // Also check for categories when page gains focus (for same-tab updates)
    window.addEventListener('focus', () => {
        loadCategories();
    });
});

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
    date:expeDate,
    description: expeDescription,
    category:expeCategory,
    amount:parseFloat(expeAmount).toFixed(2)
  };

  if (editingIndex !== null) {
    // Update existing expense
    expenses[editingIndex] = expense;
    localStorage.setItem('expenses', JSON.stringify(expenses));
    
    // Reload the table
    transactionsBody.innerHTML = '';
    expenses.forEach((exp, idx) => addExpensesToTabel(exp, idx));
    
    // Reset form and editing state
    resetForm();
    
    // Dispatch event to update other pages
    window.dispatchEvent(new CustomEvent('expenseUpdated'));
    
    alert('Expense updated successfully!');
    
    // Check budget alerts after update
    checkBudgetAfterExpense(parseFloat(expeAmount));
  } else {
    // Add new expense
    expenses.push(expense);
    localStorage.setItem('expenses', JSON.stringify(expenses));

    // Add to table with the correct index
    const expenseIndex = expenses.length - 1;
    addExpensesToTabel(expense, expenseIndex);
    
    // Check budget alerts
    checkBudgetAfterExpense(parseFloat(expeAmount));
    
    // Reset form
    resetForm();
    
    // Dispatch event to update other pages
    window.dispatchEvent(new CustomEvent('expenseAdded'));
  }
});

// Reset form function
function resetForm() {
  date.value = "";
  description.value = "";
  category.value = "";
  amount.value = "";
  editingIndex = null;
  addBtn.textContent = "Add Expense";
  document.querySelector('.input-form h1').textContent = "Add Expenses";
  cancelBtn.style.display = "none";
}

// Cancel edit function
cancelBtn.addEventListener('click', () => {
  resetForm();
});

// Check budget after adding expense
function checkBudgetAfterExpense(amount) {
  const monthlyBudget = parseFloat(localStorage.getItem('monthlyBudget'));
  const budgetAlertEnabled = localStorage.getItem('budgetAlert') === 'true';
  
  if (budgetAlertEnabled && monthlyBudget > 0) {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    const expenseDate = new Date(date.value);
    
    // Only check if expense is in current month
    if (expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear) {
      const monthlyExpenses = expenses.filter(exp => {
        const expDate = new Date(exp.date);
        return expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear;
      });
      const monthlySpent = monthlyExpenses.reduce((sum, exp) => sum + (parseFloat(exp.amount) || 0), 0);
      const percentage = (monthlySpent / monthlyBudget) * 100;
      
      if (monthlySpent >= monthlyBudget) {
      alert(`⚠️ Budget Exceeded!\n\nYou've exceeded your monthly budget of ${formatCurrency(monthlyBudget)} by ${formatCurrency(monthlySpent - monthlyBudget)}.`);
    } else if (percentage >= 90) {
      alert(`⚠️ Budget Warning!\n\nYou've used ${percentage.toFixed(1)}% of your monthly budget. Only ${formatCurrency(monthlyBudget - monthlySpent)} remaining.`);
      }
    }
  }
  
  // Dispatch event to update budget on Home page if open
  window.dispatchEvent(new CustomEvent('expenseAdded'));
}

export function addExpensesToTabel(expense, index){
    const amountNum = parseFloat(expense.amount) || 0;
    const row = document.createElement('tr');
    row.setAttribute('data-expense-index', index);
    row.innerHTML = `
    <td>${expense.date}</td>
    <td>${expense.description}</td>
    <td>${expense.category}</td>
    <td class="negative">${formatCurrencyDisplay(amountNum, true)}</td>
    <td>
        <button class="edit-btn" data-index="${index}" title="Edit expense">
            <i class="fa-solid fa-pencil"></i>
        </button>
        <button class="delete-btn" data-index="${index}" title="Delete expense">
            <i class="fa-solid fa-trash"></i>
        </button>
    </td>
    `;
    
    transactionsBody.appendChild(row);
    
    // Add edit event listener
    const editBtn = row.querySelector('.edit-btn');
    if (editBtn) {
        editBtn.addEventListener('click', () => editExpense(index));
    }
    
    // Add delete event listener
    const deleteBtn = row.querySelector('.delete-btn');
    if (deleteBtn) {
        deleteBtn.addEventListener('click', () => deleteExpense(index));
    }
}

// Edit expense function
function editExpense(index) {
    const expense = expenses[index];
    
    // Populate form fields with expense data
    date.value = expense.date;
    description.value = expense.description;
    category.value = expense.category;
    amount.value = expense.amount;
    
    // Set editing state
    editingIndex = index;
    
    // Update button text and form title
    addBtn.textContent = "Update Expense";
    document.querySelector('.input-form h1').textContent = "Edit Expense";
    cancelBtn.style.display = "block";
    
    // Scroll to form
    document.querySelector('.input-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Delete expense function
function deleteExpense(index) {
    if (confirm('Are you sure you want to delete this expense?')) {
        // If deleting the expense being edited, reset the form
        if (editingIndex === index) {
            resetForm();
        }
        
        // Get the expense to delete
        const expenseToDelete = expenses[index];
        
        // Remove expense from array
        expenses.splice(index, 1);
        
        // Update localStorage
        localStorage.setItem('expenses', JSON.stringify(expenses));
        
        // Reload the table with updated indices
        transactionsBody.innerHTML = '';
        expenses.forEach((exp, idx) => addExpensesToTabel(exp, idx));
        
        // Dispatch event to update other pages (Home, Reports)
        window.dispatchEvent(new CustomEvent('expenseDeleted', { detail: expenseToDelete }));
        
        // Show success message
        alert('Expense deleted successfully!');
    }
}
 

