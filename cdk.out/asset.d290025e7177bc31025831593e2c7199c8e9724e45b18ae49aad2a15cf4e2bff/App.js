import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
const App = () => {
    const [auth, setAuth] = useState({
        isAuthenticated: false,
        user: null,
        token: null,
    });
    const [showLogin, setShowLogin] = useState(true);
    const [apiUrl, setApiUrl] = useState('');
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        name: '',
    });
    const [usageEvent, setUsageEvent] = useState({
        userId: '',
        metric: 'posts',
        amount: 0
    });
    const [userId, setUserId] = useState('');
    const [userUsage, setUserUsage] = useState(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    useEffect(() => {
        // Check for stored auth on mount
        const storedAuth = localStorage.getItem('indra-auth');
        const storedApiUrl = localStorage.getItem('indra-api-url');
        if (storedApiUrl)
            setApiUrl(storedApiUrl);
        if (storedAuth) {
            const authData = JSON.parse(storedAuth);
            setAuth(authData);
        }
    }, []);
    const handleAuth = async (e) => {
        e.preventDefault();
        // Basic validation
        if (!apiUrl) {
            setMessage('Please enter your API URL');
            return;
        }
        if (!formData.email || !formData.password) {
            setMessage('Please fill in all required fields');
            return;
        }
        if (!showLogin && !formData.name) {
            setMessage('Please enter your name');
            return;
        }
        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            setMessage('Please enter a valid email address');
            return;
        }
        // Password validation
        if (formData.password.length < 6) {
            setMessage('Password must be at least 6 characters long');
            return;
        }
        setLoading(true);
        setMessage('');
        try {
            const endpoint = showLogin ? 'login' : 'signup';
            const response = await fetch(`${apiUrl}/auth/${endpoint}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });
            const data = await response.json();
            if (response.ok) {
                const newAuth = {
                    isAuthenticated: true,
                    user: {
                        userId: data.userId,
                        email: data.email,
                        name: data.name,
                    },
                    token: data.token,
                };
                setAuth(newAuth);
                localStorage.setItem('indra-auth', JSON.stringify(newAuth));
                localStorage.setItem('indra-api-url', apiUrl);
                setMessage(showLogin ? 'Login successful!' : 'Account created successfully!');
                // Clear form data
                setFormData({ email: '', password: '', name: '' });
            }
            else {
                setMessage(`Error: ${data.error || 'Authentication failed'}`);
            }
        }
        catch (error) {
            setMessage('Network error: Unable to connect to the server');
        }
        finally {
            setLoading(false);
        }
    };
    const logout = () => {
        setAuth({ isAuthenticated: false, user: null, token: null });
        localStorage.removeItem('indra-auth');
        setMessage('Logged out successfully');
    };
    const recordUsage = async () => {
        if (!apiUrl) {
            setMessage('Please enter your API URL');
            return;
        }
        setLoading(true);
        setMessage('');
        try {
            const response = await fetch(`${apiUrl}/usage`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(usageEvent),
            });
            if (response.ok) {
                setMessage('Usage recorded successfully!');
                setUsageEvent({ userId: '', metric: 'posts', amount: 0 });
            }
            else {
                const error = await response.json();
                setMessage(`Error: ${error.error}`);
            }
        }
        catch (error) {
            setMessage('Failed to record usage');
        }
        finally {
            setLoading(false);
        }
    };
    const getUserUsage = async () => {
        if (!apiUrl || !userId) {
            setMessage('Please enter both API URL and User ID');
            return;
        }
        setLoading(true);
        setMessage('');
        try {
            const response = await fetch(`${apiUrl}/usage/${userId}`);
            if (response.ok) {
                const data = await response.json();
                setUserUsage(data);
                setMessage('Usage data loaded successfully!');
            }
            else {
                const error = await response.json();
                setMessage(`Error: ${error.error}`);
                setUserUsage(null);
            }
        }
        catch (error) {
            setMessage('Failed to fetch usage data');
            setUserUsage(null);
        }
        finally {
            setLoading(false);
        }
    };
    const formatBytes = (bytes) => {
        if (bytes === 0)
            return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
        }).format(amount);
    };
    if (!auth.isAuthenticated) {
        return (_jsx("div", { className: "auth-container", children: _jsxs("div", { className: "auth-card", children: [_jsxs("div", { className: "auth-header", children: [_jsx("h1", { children: "Indra Social Network" }), _jsx("p", { children: "Connect and share with your network" })] }), _jsxs("div", { className: "form-group", children: [_jsx("label", { children: "API Gateway URL:" }), _jsx("input", { type: "text", value: apiUrl, onChange: (e) => setApiUrl(e.target.value), placeholder: "https://{api-id}.execute-api.{region}.amazonaws.com/prod", className: "api-url-input" })] }), _jsxs("div", { className: "auth-tabs", children: [_jsx("button", { className: `tab ${showLogin ? 'active' : ''}`, onClick: () => setShowLogin(true), children: "Login" }), _jsx("button", { className: `tab ${!showLogin ? 'active' : ''}`, onClick: () => setShowLogin(false), children: "Sign Up" })] }), _jsxs("form", { onSubmit: handleAuth, className: "auth-form", children: [!showLogin && (_jsxs("div", { className: "form-group", children: [_jsx("label", { children: "Full Name" }), _jsx("input", { type: "text", value: formData.name, onChange: (e) => setFormData({ ...formData, name: e.target.value }), placeholder: "Enter your full name", required: true })] })), _jsxs("div", { className: "form-group", children: [_jsx("label", { children: "Email Address" }), _jsx("input", { type: "email", value: formData.email, onChange: (e) => setFormData({ ...formData, email: e.target.value }), placeholder: "Enter your email", required: true })] }), _jsxs("div", { className: "form-group", children: [_jsx("label", { children: "Password" }), _jsx("input", { type: "password", value: formData.password, onChange: (e) => setFormData({ ...formData, password: e.target.value }), placeholder: "Enter your password", required: true, minLength: 6 }), _jsx("small", { className: "password-hint", children: "Password must be at least 6 characters long" })] }), _jsx("button", { type: "submit", disabled: loading, className: "auth-submit-btn", children: loading ? (_jsxs("span", { className: "loading", children: [_jsx("span", { className: "spinner" }), showLogin ? 'Signing in...' : 'Creating account...'] })) : (showLogin ? 'Sign In' : 'Create Account') })] }), _jsx("div", { className: "auth-footer", children: _jsxs("p", { children: [showLogin ? "Don't have an account?" : "Already have an account?", _jsx("button", { type: "button", onClick: () => {
                                        setShowLogin(!showLogin);
                                        setMessage('');
                                    }, className: "auth-switch-btn", children: showLogin ? 'Sign Up' : 'Sign In' })] }) }), message && (_jsx("div", { className: `auth-message ${message.includes('Error') ? 'error' : 'success'}`, children: message }))] }) }));
    }
    // Authenticated user dashboard
    return (_jsxs("div", { className: "container", children: [_jsxs("div", { className: "header", children: [_jsx("h1", { children: "Indra Social Network Dashboard" }), _jsxs("div", { className: "user-info", children: ["Welcome, ", auth.user?.name, " (", auth.user?.email, ")", _jsx("button", { onClick: logout, className: "logout-button", children: "Logout" })] })] }), _jsxs("div", { className: "form-group", children: [_jsx("label", { children: "API Gateway URL:" }), _jsx("input", { type: "text", value: apiUrl, onChange: (e) => setApiUrl(e.target.value), placeholder: "https://{api-id}.execute-api.{region}.amazonaws.com/prod" })] }), _jsxs("div", { className: "usage-section", children: [_jsx("h2", { children: "Record Usage" }), _jsxs("div", { className: "form-group", children: [_jsx("label", { children: "User ID:" }), _jsx("input", { type: "text", value: usageEvent.userId, onChange: (e) => setUsageEvent({ ...usageEvent, userId: e.target.value }), placeholder: "Enter user ID" })] }), _jsxs("div", { className: "form-group", children: [_jsx("label", { children: "Metric:" }), _jsxs("select", { value: usageEvent.metric, onChange: (e) => setUsageEvent({ ...usageEvent, metric: e.target.value }), children: [_jsx("option", { value: "posts", children: "Posts" }), _jsx("option", { value: "storage", children: "Storage (bytes)" }), _jsx("option", { value: "apiCalls", children: "API Calls" }), _jsx("option", { value: "messages", children: "Messages" })] })] }), _jsxs("div", { className: "form-group", children: [_jsx("label", { children: "Amount:" }), _jsx("input", { type: "number", value: usageEvent.amount, onChange: (e) => setUsageEvent({ ...usageEvent, amount: Number(e.target.value) }), placeholder: "Enter amount" })] }), _jsx("button", { onClick: recordUsage, disabled: loading, children: loading ? 'Recording...' : 'Record Usage' })] }), _jsxs("div", { className: "usage-section", children: [_jsx("h2", { children: "Get User Usage & Billing" }), _jsxs("div", { className: "form-group", children: [_jsx("label", { children: "User ID:" }), _jsx("input", { type: "text", value: userId, onChange: (e) => setUserId(e.target.value), placeholder: "Enter user ID to query" })] }), _jsx("button", { onClick: getUserUsage, disabled: loading, children: loading ? 'Loading...' : 'Get Usage' }), userUsage && (_jsxs("div", { className: "billing-section", children: [_jsxs("h3", { children: ["Usage for ", userUsage.userId] }), _jsxs("div", { className: "usage-metrics", children: [_jsxs("div", { className: "metric", children: [_jsx("strong", { children: "Posts:" }), " ", userUsage.usage.posts] }), _jsxs("div", { className: "metric", children: [_jsx("strong", { children: "Storage:" }), " ", formatBytes(userUsage.usage.storage)] }), _jsxs("div", { className: "metric", children: [_jsx("strong", { children: "API Calls:" }), " ", userUsage.usage.apiCalls] }), _jsxs("div", { className: "metric", children: [_jsx("strong", { children: "Messages:" }), " ", userUsage.usage.messages] })] }), _jsx("h4", { children: "Billing Information" }), _jsxs("div", { className: "billing-metrics", children: [_jsxs("div", { className: "metric", children: [_jsx("strong", { children: "Base Charges:" }), " ", formatCurrency(userUsage.billing.baseCharges)] }), _jsxs("div", { className: "metric total", children: [_jsx("strong", { children: "Total Charges (with 10% fee):" }), " ", formatCurrency(userUsage.billing.totalCharges)] })] })] }))] }), message && (_jsx("div", { className: message.includes('Error') ? 'error' : 'success', children: message }))] }));
};
export default App;
