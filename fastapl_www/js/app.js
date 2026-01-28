/**
 * FastAPI Auth Tester - Frontend JavaScript
 */

// Configuration
let API_BASE = 'http://localhost:8000';

// Token storage
let accessToken = localStorage.getItem('accessToken') || null;
let refreshTokenValue = localStorage.getItem('refreshToken') || null;

// ============================================
// Initialization
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Load saved API URL
    const savedUrl = localStorage.getItem('apiUrl');
    if (savedUrl) {
        API_BASE = savedUrl;
        document.getElementById('apiUrl').value = savedUrl;
    }

    // Setup form handlers
    setupForms();

    // Check server status
    checkServerStatus();

    // Update UI if already logged in
    if (accessToken) {
        updateAuthUI(true);
        decodeAndDisplayToken(accessToken);
    }
});

function updateApiBase() {
    API_BASE = document.getElementById('apiUrl').value.replace(/\/$/, '');
    localStorage.setItem('apiUrl', API_BASE);
    checkServerStatus();
}

// ============================================
// API Helper Functions
// ============================================

async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    // Add auth header if we have a token
    if (accessToken && !options.noAuth) {
        headers['Authorization'] = `Bearer ${accessToken}`;
    }

    try {
        const response = await fetch(url, {
            ...options,
            headers
        });

        const data = await response.json();

        if (!response.ok) {
            throw { status: response.status, data };
        }

        return { success: true, data };
    } catch (error) {
        if (error.data) {
            return { success: false, error: error.data };
        }
        return { success: false, error: { detail: error.message || 'Network error' } };
    }
}

function showResponse(elementId, success, data) {
    const el = document.getElementById(elementId);
    el.className = `response-box show ${success ? 'success' : 'error'}`;
    el.textContent = JSON.stringify(data, null, 2);
}

// ============================================
// Authentication Functions
// ============================================

async function register(email, username, password) {
    const result = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, username, password }),
        noAuth: true
    });

    showResponse('registerResponse', result.success, result.data || result.error);
    return result;
}

async function login(email, password) {
    const result = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
        noAuth: true
    });

    if (result.success) {
        // Store tokens
        accessToken = result.data.access_token;
        refreshTokenValue = result.data.refresh_token;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshTokenValue);

        // Update UI
        updateAuthUI(true);
        decodeAndDisplayToken(accessToken);

        // Get user profile to show username
        await getProfile();
    }

    showResponse('loginResponse', result.success, result.data || result.error);
    return result;
}

async function refreshToken() {
    if (!refreshTokenValue) {
        showResponse('refreshResponse', false, { detail: 'No refresh token' });
        return;
    }

    const result = await apiRequest('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshTokenValue }),
        noAuth: true
    });

    if (result.success) {
        accessToken = result.data.access_token;
        refreshTokenValue = result.data.refresh_token;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshTokenValue);

        updateAuthUI(true);
        decodeAndDisplayToken(accessToken);
    }

    showResponse('refreshResponse', result.success, result.data || result.error);
    return result;
}

async function logout() {
    const result = await apiRequest('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshTokenValue })
    });

    clearTokens();
    showResponse('logoutResponse', result.success, result.data || result.error);
    return result;
}

async function logoutAll() {
    const result = await apiRequest('/auth/logout-all', {
        method: 'POST'
    });

    clearTokens();
    showResponse('logoutResponse', result.success, result.data || result.error);
    return result;
}

// ============================================
// User Functions
// ============================================

async function getProfile() {
    const result = await apiRequest('/users/me');

    if (result.success) {
        document.getElementById('currentUser').textContent = result.data.username;
    }

    showResponse('profileResponse', result.success, result.data || result.error);
    return result;
}

// ============================================
// UI Functions
// ============================================

function updateAuthUI(loggedIn) {
    const authStatus = document.getElementById('authStatus');
    const authStatusText = document.getElementById('authStatusText');
    const tokenDisplay = document.getElementById('tokenDisplay');
    const jwtSection = document.getElementById('jwtSection');

    if (loggedIn) {
        authStatus.classList.add('active');
        authStatusText.textContent = 'Logged in';
        tokenDisplay.style.display = 'block';
        jwtSection.style.display = 'block';

        document.getElementById('accessTokenDisplay').textContent = accessToken || '-';
        document.getElementById('refreshTokenDisplay').textContent = refreshTokenValue || '-';
    } else {
        authStatus.classList.remove('active');
        authStatusText.textContent = 'Not logged in';
        document.getElementById('currentUser').textContent = '-';
        tokenDisplay.style.display = 'none';
        jwtSection.style.display = 'none';
    }
}

function clearTokens() {
    accessToken = null;
    refreshTokenValue = null;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    updateAuthUI(false);
}

async function checkServerStatus() {
    const statusDot = document.getElementById('serverStatus');
    const statusText = document.getElementById('serverStatusText');

    try {
        const response = await fetch(`${API_BASE}/health`);
        if (response.ok) {
            statusDot.classList.add('active');
            statusText.textContent = 'Online';
        } else {
            throw new Error('Server error');
        }
    } catch {
        statusDot.classList.remove('active');
        statusText.textContent = 'Offline';
    }
}

// ============================================
// JWT Decoder
// ============================================

function decodeAndDisplayToken(token) {
    if (!token) return;

    try {
        const parts = token.split('.');
        if (parts.length !== 3) return;

        const header = JSON.parse(atob(parts[0]));
        const payload = JSON.parse(atob(parts[1]));

        // Display parts
        document.getElementById('jwtHeader').textContent = JSON.stringify(header, null, 2);
        document.getElementById('jwtPayload').textContent = JSON.stringify(payload, null, 2);
        document.getElementById('jwtSignature').textContent = parts[2].substring(0, 30) + '...';

        // Display decoded values
        document.getElementById('jwtType').textContent = payload.type || '-';
        document.getElementById('jwtSub').textContent = payload.sub || '-';

        if (payload.exp) {
            const expDate = new Date(payload.exp * 1000);
            document.getElementById('jwtExp').textContent = expDate.toLocaleString('th-TH');
        }
    } catch (e) {
        console.error('Error decoding token:', e);
    }
}

// ============================================
// Form Handlers
// ============================================

function setupForms() {
    // Register form
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('regEmail').value;
        const username = document.getElementById('regUsername').value;
        const password = document.getElementById('regPassword').value;
        await register(email, username, password);
    });

    // Login form
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        await login(email, password);
    });
}

// Check server status every 30 seconds
setInterval(checkServerStatus, 30000);