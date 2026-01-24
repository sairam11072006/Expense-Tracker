// Authentication utility functions

// Check if user is logged in
function isLoggedIn() {
    return localStorage.getItem('isLoggedIn') === 'true';
}

// Get current user email
function getCurrentUser() {
    return localStorage.getItem('currentUser');
}

// Update navigation UI based on login status
function updateNavigationUI() {
    const authLink = document.getElementById('authLink');
    const loginText = document.getElementById('login');
    
    if (isLoggedIn()) {
        // User is logged in - show logout
        if (authLink) {
            authLink.href = '#';
            authLink.onclick = handleLogout;
        }
        if (loginText) {
            loginText.textContent = 'Logout';
        }
    } else {
        // User is not logged in - show login
        if (authLink) {
            authLink.href = 'login.html';
            authLink.onclick = null;
        }
        if (loginText) {
            loginText.textContent = 'Log In';
        }
    }
}

// Handle logout
function handleLogout(e) {
    if (e) {
        e.preventDefault();
    }
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('currentUser');
        window.location.href = 'login.html';
    }
    return false;
}

// Check authentication on page load
function checkAuth() {
    // Only check auth on protected pages (not login/signup pages)
    const currentPage = window.location.pathname.split('/').pop();
    const publicPages = ['login.html', 'signup.html'];
    
    if (!publicPages.includes(currentPage)) {
        if (!isLoggedIn()) {
            // Redirect to login if not authenticated
            window.location.href = 'login.html';
            return false;
        }
    }
    
    // Update UI
    updateNavigationUI();
    return true;
}

// Initialize auth check when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkAuth);
} else {
    checkAuth();
}
