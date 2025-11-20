let currentUser = null;
let users = JSON.parse(localStorage.getItem('cashflowx_users') || '{}');
let expenses = JSON.parse(localStorage.getItem('cashflowx_expenses') || '{}');
let generatedPIN = '';
let adjustType = 'add';
let deferredPrompt;
let soundEnabled = true;
let isDarkMode = false;
let fabMenuOpen = false;

// PWA Install Prompt
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    
    // Show install button after user logs in
    if (currentUser) {
        showInstallPrompt();
    }
});

function showInstallPrompt() {
    if (deferredPrompt && !localStorage.getItem('pwa_installed')) {
        setTimeout(() => {
            showInstallPopup();
        }, 2000);
    }
}

function showInstallPopup() {
    const installPopup = document.createElement('div');
    installPopup.className = 'popup';
    installPopup.innerHTML = `
        <div class="popup-content install-popup">
            <div class="install-icon">
                <i class="fas fa-mobile-alt"></i>
            </div>
            <h2>Install CashFlowX App</h2>
            <p>Get the full app experience with:</p>
            <div class="install-features">
                <div class="feature-item">
                    <i class="fas fa-check"></i>
                    <span>Offline Access</span>
                </div>
                <div class="feature-item">
                    <i class="fas fa-check"></i>
                    <span>Faster Loading</span>
                </div>
                <div class="feature-item">
                    <i class="fas fa-check"></i>
                    <span>Home Screen Icon</span>
                </div>
                <div class="feature-item">
                    <i class="fas fa-check"></i>
                    <span>Native App Feel</span>
                </div>
            </div>
            <div class="popup-buttons">
                <button class="btn-secondary" onclick="declineInstall(this)">
                    <i class="fas fa-times"></i> Not Now
                </button>
                <button class="btn-primary" onclick="installApp(this)">
                    <i class="fas fa-download"></i> Install App
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(installPopup);
}

function installApp(button) {
    if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then((choiceResult) => {
            if (choiceResult.outcome === 'accepted') {
                localStorage.setItem('pwa_installed', 'true');
                showToast('CashFlowX App installed successfully!', 'success');
            }
            deferredPrompt = null;
            button.closest('.popup').remove();
        });
    }
}

function declineInstall(button) {
    localStorage.setItem('pwa_install_declined', 'true');
    button.closest('.popup').remove();
}

// Register Service Worker for PWA with auto-update
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
                
                // Check for updates every 30 seconds
                setInterval(() => {
                    registration.update();
                }, 30000);
                
                // Listen for updates
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            showUpdateNotification();
                        }
                    });
                });
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}

// Show update notification
function showUpdateNotification() {
    const updatePopup = document.createElement('div');
    updatePopup.className = 'popup';
    updatePopup.innerHTML = `
        <div class="popup-content">
            <div class="success-icon">
                <i class="fas fa-sync-alt"></i>
            </div>
            <h2>Update Available!</h2>
            <p>A new version of CashFlowX is ready to install.</p>
            <div class="popup-buttons">
                <button class="btn-secondary" onclick="dismissUpdate(this)">
                    <i class="fas fa-times"></i> Later
                </button>
                <button class="btn-primary" onclick="updateApp(this)">
                    <i class="fas fa-download"></i> Update Now
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(updatePopup);
}

// Update app
function updateApp(button) {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistration().then(registration => {
            if (registration && registration.waiting) {
                registration.waiting.postMessage({ type: 'SKIP_WAITING' });
                window.location.reload();
            }
        });
    }
    button.closest('.popup').remove();
}

// Dismiss update
function dismissUpdate(button) {
    button.closest('.popup').remove();
}

// Check if first time user
function isFirstTimeUser() {
    return !localStorage.getItem('cashflowx_visited');
}

// Start app from intro
function startApp() {
    localStorage.setItem('cashflowx_visited', 'true');
    document.getElementById('intro-screen').classList.add('hidden');
    document.getElementById('loading-screen').classList.remove('hidden');
    
    setTimeout(() => {
        document.getElementById('loading-screen').classList.add('hidden');
        document.getElementById('auth-screen').classList.remove('hidden');
    }, 1500);
}

// Listen for service worker messages
navigator.serviceWorker.addEventListener('message', event => {
    if (event.data && event.data.type === 'UPDATE_AVAILABLE') {
        showUpdateNotification();
    }
});

// Check for existing session on page load
window.addEventListener('load', function() {
    if (isFirstTimeUser()) {
        // Show intro for first time users
        return;
    } else {
        // Skip intro for returning users
        document.getElementById('intro-screen').classList.add('hidden');
        showLoadingScreen('Checking session...');
        
        setTimeout(() => {
            const savedSession = localStorage.getItem('cashflowx_session');
            
            if (savedSession) {
                try {
                    const sessionData = JSON.parse(savedSession);
                    if (users[sessionData.pin]) {
                        currentUser = users[sessionData.pin];
                        hideLoadingScreen();
                        showDashboard();
                        return;
                    }
                } catch (e) {
                    localStorage.removeItem('cashflowx_session');
                }
            }
            
            // Show login screen if no valid session
            hideLoadingScreen();
            document.getElementById('auth-screen').classList.remove('hidden');
        }, 1000);
    }
});

function showLoadingScreen(message = 'Loading...') {
    const loadingScreen = document.getElementById('loading-screen');
    const loadingText = document.getElementById('loading-text');
    
    if (loadingText) {
        loadingText.textContent = message;
    }
    
    loadingScreen.style.display = 'flex';
    loadingScreen.classList.remove('hidden');
}

function hideLoadingScreen() {
    const loadingScreen = document.getElementById('loading-screen');
    loadingScreen.style.display = 'none';
    loadingScreen.classList.add('hidden');
}

function generatePIN() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

function showLogin() {
    document.querySelector('.tab.active').classList.remove('active');
    document.querySelectorAll('.tab')[0].classList.add('active');
    document.getElementById('login-form').classList.remove('hidden');
    document.getElementById('register-form').classList.add('hidden');
}

function showRegister() {
    document.querySelector('.tab.active').classList.remove('active');
    document.querySelectorAll('.tab')[1].classList.add('active');
    document.getElementById('register-form').classList.remove('hidden');
    document.getElementById('login-form').classList.add('hidden');
}

function register() {
    const name = document.getElementById('register-name').value.trim();
    if (!name) {
        showToast('Please enter your name', 'error');
        return;
    }
    
    const pin = generatePIN();
    generatedPIN = pin;
    const userId = Date.now().toString();
    
    users[pin] = {
        id: userId,
        name: name,
        balance: 0,
        isFirstTime: true
    };
    
    expenses[userId] = [];
    
    localStorage.setItem('cashflowx_users', JSON.stringify(users));
    localStorage.setItem('cashflowx_expenses', JSON.stringify(expenses));
    
    document.getElementById('generated-pin').textContent = pin;
    document.getElementById('pin-popup').classList.remove('hidden');
}

function copyPIN() {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(generatedPIN).then(() => {
            showToast('PIN copied!', 'success');
        }).catch(() => {
            fallbackCopyPIN();
        });
    } else {
        fallbackCopyPIN();
    }
}

function fallbackCopyPIN() {
    const textArea = document.createElement('textarea');
    textArea.value = generatedPIN;
    document.body.appendChild(textArea);
    textArea.select();
    try {
        document.execCommand('copy');
        showToast('PIN copied!', 'success');
    } catch (err) {
        showToast('Copy failed', 'error');
    }
    document.body.removeChild(textArea);
}

function closePinPopup() {
    document.getElementById('pin-popup').classList.add('hidden');
    showLogin();
    document.getElementById('register-name').value = '';
}

function login() {
    const pin = document.getElementById('login-pin').value.trim();
    if (!pin) {
        showToast('Please enter PIN', 'error');
        return;
    }
    if (!users[pin]) {
        showToast('Invalid PIN', 'error');
        return;
    }
    
    // Show loading animation with text
    showLoadingScreen('Logging in...');
    document.getElementById('auth-screen').classList.add('hidden');
    
    setTimeout(() => {
        currentUser = users[pin];
        
        // Save session
        localStorage.setItem('cashflowx_session', JSON.stringify({pin: pin}));
        
        hideLoadingScreen();
        
        if (currentUser.isFirstTime) {
            document.getElementById('balance-popup').classList.remove('hidden');
        } else {
            showDashboard();
        }
    }, 1500);
}

function setInitialBalance() {
    const balance = parseFloat(document.getElementById('initial-balance').value);
    if (isNaN(balance) || balance < 0) {
        showToast('Enter valid amount', 'error');
        return;
    }
    
    currentUser.balance = balance;
    currentUser.isFirstTime = false;
    
    Object.keys(users).forEach(pin => {
        if (users[pin].id === currentUser.id) {
            users[pin] = currentUser;
        }
    });
    localStorage.setItem('cashflowx_users', JSON.stringify(users));
    
    document.getElementById('balance-popup').classList.add('hidden');
    showDashboard();
    showToast('Welcome to CashFlowX!', 'success');
}

function showDashboard() {
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('dashboard-screen').classList.remove('hidden');
    document.getElementById('navbar').classList.remove('hidden');
    document.getElementById('nav-user-name').textContent = currentUser.name;
    updateNavigation('dashboard');
    updateDashboard();
    hideExpenses();
    
    // Show install prompt if available
    if (!localStorage.getItem('pwa_installed') && !localStorage.getItem('pwa_install_declined')) {
        showInstallPrompt();
    }
}

function updateNavigation(active) {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    if (active === 'dashboard') {
        document.querySelectorAll('.nav-item')[0].classList.add('active');
    } else if (active === 'add') {
        document.querySelectorAll('.nav-item')[1].classList.add('active');
    } else if (active === 'history') {
        document.querySelectorAll('.nav-item')[2].classList.add('active');
    }
}

function updateDashboard() {
    const userExpenses = expenses[currentUser.id] || [];
    const totalExpenses = userExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthExpenses = userExpenses.filter(exp => {
        const expDate = new Date(exp.date);
        return expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear;
    }).reduce((sum, exp) => sum + exp.amount, 0);
    
    // Update current date
    const now = new Date();
    const dateOptions = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    const currentDateElement = document.getElementById('current-date');
    if (currentDateElement) {
        currentDateElement.textContent = now.toLocaleDateString('en-US', dateOptions);
    }
    
    // Update dashboard values
    document.getElementById('current-balance').textContent = `Rs ${currentUser.balance.toFixed(2)}`;
    document.getElementById('total-expenses').textContent = `Rs ${totalExpenses.toFixed(2)}`;
    document.getElementById('month-expenses').textContent = `Rs ${monthExpenses.toFixed(2)}`;
    
    // Update transaction count
    const totalTransactionsElement = document.getElementById('total-transactions');
    if (totalTransactionsElement) {
        totalTransactionsElement.textContent = userExpenses.length;
    }
}

function showAddExpense() {
    updateNavigation('add');
    document.getElementById('expense-form').classList.remove('hidden');
}

function addExpense() {
    const desc = document.getElementById('expense-desc').value.trim();
    const category = document.getElementById('expense-category').value;
    const amount = parseFloat(document.getElementById('expense-amount').value);
    
    if (!desc) {
        showToast('Enter description', 'error');
        return;
    }
    if (!category) {
        showToast('Select category', 'error');
        return;
    }
    if (!amount || amount <= 0) {
        showToast('Enter valid amount', 'error');
        return;
    }
    if (amount > currentUser.balance) {
        showToast('Insufficient balance!', 'error');
        return;
    }
    
    const expense = {
        id: Date.now(),
        description: desc,
        category: category,
        amount: amount,
        date: new Date().toISOString()
    };
    
    expenses[currentUser.id].push(expense);
    currentUser.balance -= amount;
    
    Object.keys(users).forEach(pin => {
        if (users[pin].id === currentUser.id) {
            users[pin].balance = currentUser.balance;
        }
    });
    
    localStorage.setItem('cashflowx_users', JSON.stringify(users));
    localStorage.setItem('cashflowx_expenses', JSON.stringify(expenses));
    
    updateDashboard();
    closePopup();
    showToast('Expense added!', 'success');
    
    document.getElementById('expense-desc').value = '';
    document.getElementById('expense-category').value = '';
    document.getElementById('expense-amount').value = '';
}

function showExpenses() {
    updateNavigation('history');
    const userExpenses = expenses[currentUser.id] || [];
    const expenseItems = document.getElementById('expense-items');
    
    if (userExpenses.length === 0) {
        expenseItems.innerHTML = '<div style="text-align: center; padding: 30px; color: #6b7280;"><i class="fas fa-receipt" style="font-size: 32px; margin-bottom: 10px;"></i><br>No expenses yet<br><small>Start adding expenses to track your spending</small></div>';
    } else {
        const sortedExpenses = userExpenses.sort((a, b) => new Date(b.date) - new Date(a.date));
        expenseItems.innerHTML = sortedExpenses.map(exp => {
            const date = new Date(exp.date);
            const formattedDate = date.toLocaleDateString('en-IN');
            const categoryEmoji = getCategoryEmoji(exp.category);
            
            return `<div class="expense-item">
                <div class="expense-info">
                    <strong>${categoryEmoji} ${exp.description}</strong><br>
                    <small>${exp.category} • ${formattedDate}</small>
                </div>
                <div class="expense-amount">-Rs ${exp.amount.toFixed(2)}</div>
                <button class="delete-expense-btn" onclick="deleteExpense(${exp.id})" title="Delete expense">
                    <i class="fas fa-trash"></i>
                </button>
            </div>`;
        }).join('');
    }
    
    document.getElementById('expense-list').classList.remove('hidden');
}

function getCategoryEmoji(category) {
    const emojis = {
        'Food': '🍕',
        'Transport': '🚗',
        'Shopping': '🛍️',
        'Bills': '💡',
        'Entertainment': '🎬',
        'Healthcare': '🏥',
        'Other': '📦'
    };
    return emojis[category] || '📦';
}

function hideExpenses() {
    document.getElementById('expense-list').classList.add('hidden');
}

function closePopup() {
    document.getElementById('expense-form').classList.add('hidden');
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    
    toastMessage.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.remove('hidden');
    
    playSound(type);
    
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 2500);
}

function logout() {
    // Show loading animation with text
    showLoadingScreen('Logging out...');
    document.getElementById('dashboard-screen').classList.add('hidden');
    document.getElementById('navbar').classList.add('hidden');
    
    setTimeout(() => {
        currentUser = null;
        localStorage.removeItem('cashflowx_session');
        document.getElementById('auth-screen').classList.remove('hidden');
        document.getElementById('login-pin').value = '';
        document.getElementById('expense-list').classList.add('hidden');
        closePopup();
        hideLoadingScreen();
        showToast('Logged out successfully', 'success');
    }, 1200);
}

// PDF Export Functionality
function generatePDF() {
    updateNavigation('pdf');
    document.getElementById('pdf-popup').classList.remove('hidden');
}

function downloadPDF() {
    showToast('Generating PDF...', 'success');
    
    setTimeout(() => {
        const pdfContent = createPDFContent();
        const blob = new Blob([pdfContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `CashFlowX_Report_${currentUser.name}_${new Date().toLocaleDateString().replace(/\//g, '-')}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        showToast('PDF Report Downloaded!', 'success');
        closePDFPopup();
    }, 1500);
}

function createPDFContent() {
    const userExpenses = expenses[currentUser.id] || [];
    const totalExpenses = userExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const currentDate = new Date().toLocaleDateString();
    const statementPeriod = getStatementPeriod();
    
    let runningBalance = currentUser.balance + totalExpenses;
    
    let html = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>CashFlowX Statement</title>
        <style>
            @page { size: A4; margin: 20mm; }
            @media print { body { margin: 0; } }
            body { 
                font-family: Arial, sans-serif; 
                margin: 0 auto; 
                padding: 20px;
                color: #2c3e50; 
                line-height: 1.5;
                font-size: 11px;
                width: 210mm;
                min-height: 297mm;
                box-sizing: border-box;
                background: white;
                display: block;
            }
            .pdf-container {
                max-width: 170mm;
                margin: 0 auto;
                background: white;
                padding: 0;
            }
            .header { 
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                padding: 25px;
                border-radius: 12px;
                margin-bottom: 25px;
                text-align: center;
            }
            .logo { font-size: 28px; font-weight: bold; margin-bottom: 8px; }
            .tagline { font-size: 14px; opacity: 0.9; }
            .info-section {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 30px;
                margin-bottom: 25px;
                background: #f8f9fa;
                padding: 20px;
                border-radius: 8px;
            }
            .info-box h3 {
                color: #4f46e5;
                margin-bottom: 12px;
                font-size: 14px;
                border-bottom: 2px solid #4f46e5;
                padding-bottom: 5px;
            }
            .info-item {
                display: flex;
                justify-content: space-between;
                margin: 8px 0;
                padding: 4px 0;
            }
            .label { font-weight: 600; color: #555; }
            .value { color: #2c3e50; }
            .summary-cards {
                display: grid;
                grid-template-columns: repeat(4, 1fr);
                gap: 15px;
                margin: 25px 0;
            }
            .summary-card {
                background: white;
                padding: 20px;
                border-radius: 10px;
                text-align: center;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                border-left: 4px solid #4f46e5;
            }
            .card-title { font-size: 11px; color: #666; margin-bottom: 8px; text-transform: uppercase; }
            .card-value { font-size: 18px; font-weight: bold; color: #2c3e50; }
            .transactions {
                background: white;
                border-radius: 10px;
                overflow: hidden;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            .table-header {
                background: #4f46e5;
                color: white;
                padding: 15px;
                font-weight: 600;
                text-align: center;
            }
            .transactions-table {
                width: 100%;
                border-collapse: collapse;
            }
            .transactions-table th {
                background: #f8f9fa;
                padding: 12px 8px;
                text-align: left;
                font-weight: 600;
                color: #555;
                border-bottom: 2px solid #e9ecef;
                font-size: 11px;
            }
            .transactions-table td {
                padding: 10px 8px;
                border-bottom: 1px solid #f1f3f4;
                font-size: 11px;
            }
            .transactions-table tr:hover {
                background: #f8f9fa;
            }
            .debit { color: #e74c3c; font-weight: 600; }
            .credit { color: #27ae60; font-weight: 600; }
            .balance-col { text-align: right; font-weight: 600; }
            .footer {
                margin-top: 30px;
                padding: 20px;
                background: #f8f9fa;
                border-radius: 8px;
                text-align: center;
                font-size: 10px;
                color: #666;
            }
            .footer-brand { font-weight: bold; color: #4f46e5; margin-bottom: 8px; }
        </style>
    </head>
    <body>
        <div class="pdf-container">
        <div class="header">
            <div class="logo">💰 CashFlowX</div>
            <div class="tagline">Personal Finance Statement</div>
        </div>
        
        <div class="info-section">
            <div class="info-box">
                <h3>Account Information</h3>
                <div class="info-item">
                    <span class="label">Account Holder:</span>
                    <span class="value">${currentUser.name}</span>
                </div>
                <div class="info-item">
                    <span class="label">Account ID:</span>
                    <span class="value">CFX-${currentUser.id.slice(-6)}</span>
                </div>
                <div class="info-item">
                    <span class="label">Account Type:</span>
                    <span class="value">Personal</span>
                </div>
            </div>
            <div class="info-box">
                <h3>Statement Details</h3>
                <div class="info-item">
                    <span class="label">Generated:</span>
                    <span class="value">${currentDate}</span>
                </div>
                <div class="info-item">
                    <span class="label">Period:</span>
                    <span class="value">${statementPeriod}</span>
                </div>
                <div class="info-item">
                    <span class="label">Currency:</span>
                    <span class="value">PKR</span>
                </div>
            </div>
        </div>
        
        <div class="summary-cards">
            <div class="summary-card">
                <div class="card-title">Opening Balance</div>
                <div class="card-value">Rs ${runningBalance.toFixed(2)}</div>
            </div>
            <div class="summary-card">
                <div class="card-title">Total Expenses</div>
                <div class="card-value debit">Rs ${totalExpenses.toFixed(2)}</div>
            </div>
            <div class="summary-card">
                <div class="card-title">Transactions</div>
                <div class="card-value">${userExpenses.length}</div>
            </div>
            <div class="summary-card">
                <div class="card-title">Current Balance</div>
                <div class="card-value">Rs ${currentUser.balance.toFixed(2)}</div>
            </div>
        </div>
        
        <div class="transactions">
            <div class="table-header">Transaction History</div>
            <table class="transactions-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Description</th>
                        <th>Category</th>
                        <th>Debit</th>
                        <th>Credit</th>
                        <th>Balance</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>${new Date().toLocaleDateString()}</td>
                        <td>Opening Balance</td>
                        <td>Initial</td>
                        <td>-</td>
                        <td class="credit">Rs ${runningBalance.toFixed(2)}</td>
                        <td class="balance-col">Rs ${runningBalance.toFixed(2)}</td>
                    </tr>
    `;
    
    userExpenses.forEach(expense => {
        runningBalance -= expense.amount;
        const date = new Date(expense.date).toLocaleDateString();
        
        html += `
                    <tr>
                        <td>${date}</td>
                        <td>${expense.description}</td>
                        <td>${getCategoryEmoji(expense.category)} ${expense.category}</td>
                        <td class="debit">Rs ${expense.amount.toFixed(2)}</td>
                        <td>-</td>
                        <td class="balance-col">Rs ${runningBalance.toFixed(2)}</td>
                    </tr>
        `;
    });
    
    html += `
                </tbody>
            </table>
        </div>
        
        <div class="footer">
            <div class="footer-brand">CashFlowX - Smart Expense Management</div>
            <div>Generated on ${currentDate} • ${userExpenses.length} transactions • Total: Rs ${totalExpenses.toFixed(2)}</div>
            <div>This is an automatically generated statement from your CashFlowX account.</div>
        </div>
        </div>
    </body>
    </html>
    `;
    
    return html;
}

function getStatementPeriod() {
    const userExpenses = expenses[currentUser.id] || [];
    if (userExpenses.length === 0) {
        return 'No transactions';
    }
    
    const dates = userExpenses.map(exp => new Date(exp.date));
    const earliest = new Date(Math.min(...dates));
    const latest = new Date(Math.max(...dates));
    
    return `${earliest.toLocaleDateString()} to ${latest.toLocaleDateString()}`;
}

function getCategoryBreakdown() {
    const userExpenses = expenses[currentUser.id] || [];
    const categoryData = {};
    
    userExpenses.forEach(expense => {
        if (!categoryData[expense.category]) {
            categoryData[expense.category] = 0;
        }
        categoryData[expense.category] += expense.amount;
    });
    
    return categoryData;
}

function closePDFPopup() {
    document.getElementById('pdf-popup').classList.add('hidden');
    updateNavigation('dashboard');
}

// Balance Adjustment Functions
function showBalanceAdjust(type) {
    adjustType = type;
    const title = document.getElementById('balance-adjust-title');
    const confirmBtn = document.getElementById('adjust-confirm-btn');
    
    if (type === 'add') {
        title.innerHTML = '<i class="fas fa-plus"></i> Add Money';
        confirmBtn.innerHTML = '<i class="fas fa-check"></i> Add Money';
        confirmBtn.className = 'btn-primary';
    } else {
        title.innerHTML = '<i class="fas fa-minus"></i> Remove Money';
        confirmBtn.innerHTML = '<i class="fas fa-check"></i> Remove Money';
        confirmBtn.className = 'btn-danger';
    }
    
    document.getElementById('adjust-amount').value = '';
    document.getElementById('adjust-reason').value = '';
    document.getElementById('balance-popup-adjust').classList.remove('hidden');
}

function confirmBalanceAdjust() {
    const amount = parseFloat(document.getElementById('adjust-amount').value);
    const reason = document.getElementById('adjust-reason').value.trim() || 'Manual adjustment';
    
    if (!amount || amount <= 0) {
        showToast('Enter valid amount', 'error');
        return;
    }
    
    if (adjustType === 'remove' && amount > currentUser.balance) {
        showToast('Cannot remove more than current balance!', 'error');
        return;
    }
    
    if (adjustType === 'add') {
        currentUser.balance += amount;
        showToast(`Rs ${amount.toFixed(2)} added to balance!`, 'success');
    } else {
        currentUser.balance -= amount;
        showToast(`Rs ${amount.toFixed(2)} removed from balance!`, 'success');
    }
    
    // Update user balance
    Object.keys(users).forEach(pin => {
        if (users[pin].id === currentUser.id) {
            users[pin].balance = currentUser.balance;
        }
    });
    
    localStorage.setItem('cashflowx_users', JSON.stringify(users));
    updateDashboard();
    closeBalanceAdjust();
}

function closeBalanceAdjust() {
    document.getElementById('balance-popup-adjust').classList.add('hidden');
}

function deleteExpense(expenseId) {
    if (confirm('Are you sure you want to delete this expense? This will add the amount back to your balance.')) {
        const userExpenses = expenses[currentUser.id] || [];
        const expenseIndex = userExpenses.findIndex(exp => exp.id === expenseId);
        
        if (expenseIndex !== -1) {
            const deletedExpense = userExpenses[expenseIndex];
            
            // Remove expense from array
            expenses[currentUser.id].splice(expenseIndex, 1);
            
            // Add amount back to balance
            currentUser.balance += deletedExpense.amount;
            
            // Update user balance
            Object.keys(users).forEach(pin => {
                if (users[pin].id === currentUser.id) {
                    users[pin].balance = currentUser.balance;
                }
            });
            
            // Save to localStorage
            localStorage.setItem('cashflowx_users', JSON.stringify(users));
            localStorage.setItem('cashflowx_expenses', JSON.stringify(expenses));
            
            // Update UI
            updateDashboard();
            showExpenses(); // Refresh expense list
            showToast(`Expense deleted! Rs ${deletedExpense.amount.toFixed(2)} added back to balance.`, 'success');
            playSound('delete');
        }
    }
}

// New Features Functions
function toggleDarkMode() {
    isDarkMode = !isDarkMode;
    document.body.classList.toggle('dark-mode', isDarkMode);
    const themeIcon = document.getElementById('theme-icon');
    themeIcon.className = isDarkMode ? 'fas fa-sun' : 'fas fa-moon';
    localStorage.setItem('darkMode', isDarkMode);
    playSound('click');
}

function toggleSound() {
    soundEnabled = !soundEnabled;
    const soundIcon = document.getElementById('sound-icon');
    soundIcon.className = soundEnabled ? 'fas fa-volume-up' : 'fas fa-volume-mute';
    localStorage.setItem('soundEnabled', soundEnabled);
    if (soundEnabled) playSound('click');
}

function playSound(type) {
    if (!soundEnabled) return;
    
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    const frequencies = {
        click: 800,
        success: 1000,
        error: 400,
        delete: 600
    };
    
    oscillator.frequency.setValueAtTime(frequencies[type] || 800, audioContext.currentTime);
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
}

function createConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    const confettiPieces = [];
    const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dda0dd'];
    
    for (let i = 0; i < 50; i++) {
        confettiPieces.push({
            x: Math.random() * canvas.width,
            y: -10,
            vx: (Math.random() - 0.5) * 4,
            vy: Math.random() * 3 + 2,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: Math.random() * 8 + 4
        });
    }
    
    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        confettiPieces.forEach((piece, index) => {
            piece.x += piece.vx;
            piece.y += piece.vy;
            
            ctx.fillStyle = piece.color;
            ctx.fillRect(piece.x, piece.y, piece.size, piece.size);
            
            if (piece.y > canvas.height) {
                confettiPieces.splice(index, 1);
            }
        });
        
        if (confettiPieces.length > 0) {
            requestAnimationFrame(animate);
        }
    }
    
    animate();
}

function celebrateBalance() {
    const balanceCard = document.querySelector('.balance-card');
    balanceCard.classList.add('celebrating');
    createConfetti();
    playSound('success');
    
    setTimeout(() => {
        balanceCard.classList.remove('celebrating');
    }, 600);
}

function quickExpense(category, amount) {
    if (amount > currentUser.balance) {
        showToast('Insufficient balance!', 'error');
        playSound('error');
        return;
    }
    
    const expense = {
        id: Date.now(),
        description: `Quick ${category}`,
        category: category,
        amount: amount,
        date: new Date().toISOString()
    };
    
    expenses[currentUser.id].push(expense);
    currentUser.balance -= amount;
    
    Object.keys(users).forEach(pin => {
        if (users[pin].id === currentUser.id) {
            users[pin].balance = currentUser.balance;
        }
    });
    
    localStorage.setItem('cashflowx_users', JSON.stringify(users));
    localStorage.setItem('cashflowx_expenses', JSON.stringify(expenses));
    
    updateDashboard();
    showToast(`${category} expense added: Rs ${amount}`, 'success');
    playSound('success');
}

function toggleFabMenu() {
    fabMenuOpen = !fabMenuOpen;
    const fabMenu = document.getElementById('fab-menu');
    const fabIcon = document.getElementById('fab-icon');
    
    fabMenu.classList.toggle('hidden', !fabMenuOpen);
    fabIcon.style.transform = fabMenuOpen ? 'rotate(45deg)' : 'rotate(0deg)';
    playSound('click');
}

// Load saved preferences
window.addEventListener('load', function() {
    const savedDarkMode = localStorage.getItem('darkMode') === 'true';
    const savedSoundEnabled = localStorage.getItem('soundEnabled') !== 'false';
    
    if (savedDarkMode) {
        isDarkMode = true;
        document.body.classList.add('dark-mode');
        const themeIcon = document.getElementById('theme-icon');
        if (themeIcon) themeIcon.className = 'fas fa-sun';
    }
    
    soundEnabled = savedSoundEnabled;
    const soundIcon = document.getElementById('sound-icon');
    if (soundIcon) {
        soundIcon.className = soundEnabled ? 'fas fa-volume-up' : 'fas fa-volume-mute';
    }
});