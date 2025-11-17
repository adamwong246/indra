import React, { useState, useEffect } from 'react';

interface AuthState {
    isAuthenticated: boolean;
    user: { userId: string; email: string; name: string } | null;
    token: string | null;
}

interface UsageEvent {
  userId: string;
  metric: 'posts' | 'storage' | 'apiCalls' | 'messages';
  amount: number;
}

interface UserUsage {
  userId: string;
  usage: {
    posts: number;
    storage: number;
    apiCalls: number;
    messages: number;
  };
  billing: {
    baseCharges: number;
    totalCharges: number;
    periodStart: number;
    periodEnd: number;
  };
}

const App: React.FC = () => {
    const [auth, setAuth] = useState<AuthState>({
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
    const [usageEvent, setUsageEvent] = useState<UsageEvent>({
        userId: '',
        metric: 'posts',
        amount: 0
    });
    const [userId, setUserId] = useState('');
    const [userUsage, setUserUsage] = useState<UserUsage | null>(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        // Check for stored auth on mount
        const storedAuth = localStorage.getItem('indra-auth');
        const storedApiUrl = localStorage.getItem('indra-api-url');
        
        if (storedApiUrl) setApiUrl(storedApiUrl);
        if (storedAuth) {
            const authData = JSON.parse(storedAuth);
            setAuth(authData);
        }
    }, []);

    const handleAuth = async (e: React.FormEvent) => {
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
            } else {
                setMessage(`Error: ${data.error || 'Authentication failed'}`);
            }
        } catch (error) {
            setMessage('Network error: Unable to connect to the server');
        } finally {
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
            } else {
                const error = await response.json();
                setMessage(`Error: ${error.error}`);
            }
        } catch (error) {
            setMessage('Failed to record usage');
        } finally {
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
            } else {
                const error = await response.json();
                setMessage(`Error: ${error.error}`);
                setUserUsage(null);
            }
        } catch (error) {
            setMessage('Failed to fetch usage data');
            setUserUsage(null);
        } finally {
            setLoading(false);
        }
    };

    const formatBytes = (bytes: number): string => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const formatCurrency = (amount: number): string => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
        }).format(amount);
    };

    if (!auth.isAuthenticated) {
        return (
            <div className="auth-container">
                <div className="auth-card">
                    <div className="auth-header">
                        <h1>Indra Social Network</h1>
                        <p>Connect and share with your network</p>
                    </div>

                    <div className="form-group">
                        <label>API Gateway URL:</label>
                        <input 
                            type="text" 
                            value={apiUrl} 
                            onChange={(e) => setApiUrl(e.target.value)}
                            placeholder="https://{api-id}.execute-api.{region}.amazonaws.com/prod"
                            className="api-url-input"
                        />
                    </div>

                    <div className="auth-tabs">
                        <button 
                            className={`tab ${showLogin ? 'active' : ''}`}
                            onClick={() => setShowLogin(true)}
                        >
                            Login
                        </button>
                        <button 
                            className={`tab ${!showLogin ? 'active' : ''}`}
                            onClick={() => setShowLogin(false)}
                        >
                            Sign Up
                        </button>
                    </div>

                    <form onSubmit={handleAuth} className="auth-form">
                        {!showLogin && (
                            <div className="form-group">
                                <label>Full Name</label>
                                <input 
                                    type="text" 
                                    value={formData.name}
                                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                                    placeholder="Enter your full name"
                                    required
                                />
                            </div>
                        )}
                        
                        <div className="form-group">
                            <label>Email Address</label>
                            <input 
                                type="email" 
                                value={formData.email}
                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                                placeholder="Enter your email"
                                required
                            />
                        </div>
                        
                        <div className="form-group">
                            <label>Password</label>
                            <input 
                                type="password" 
                                value={formData.password}
                                onChange={(e) => setFormData({...formData, password: e.target.value})}
                                placeholder="Enter your password"
                                required
                                minLength={6}
                            />
                            <small className="password-hint">
                                Password must be at least 6 characters long
                            </small>
                        </div>

                        <button 
                            type="submit" 
                            disabled={loading}
                            className="auth-submit-btn"
                        >
                            {loading ? (
                                <span className="loading">
                                    <span className="spinner"></span>
                                    {showLogin ? 'Signing in...' : 'Creating account...'}
                                </span>
                            ) : (
                                showLogin ? 'Sign In' : 'Create Account'
                            )}
                        </button>
                    </form>

                    <div className="auth-footer">
                        <p>
                            {showLogin ? "Don't have an account?" : "Already have an account?"}
                            <button 
                                type="button" 
                                onClick={() => {
                                    setShowLogin(!showLogin);
                                    setMessage('');
                                }}
                                className="auth-switch-btn"
                            >
                                {showLogin ? 'Sign Up' : 'Sign In'}
                            </button>
                        </p>
                    </div>

                    {message && (
                        <div className={`auth-message ${message.includes('Error') ? 'error' : 'success'}`}>
                            {message}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // Authenticated user dashboard
    return (
        <div className="container">
            <div className="header">
                <h1>Indra Social Network Dashboard</h1>
                <div className="user-info">
                    Welcome, {auth.user?.name} ({auth.user?.email})
                    <button onClick={logout} className="logout-button">Logout</button>
                </div>
            </div>

            <div className="form-group">
                <label>API Gateway URL:</label>
                <input 
                    type="text" 
                    value={apiUrl} 
                    onChange={(e) => setApiUrl(e.target.value)}
                    placeholder="https://{api-id}.execute-api.{region}.amazonaws.com/prod"
                />
            </div>

            {/* Usage Recording Section */}
            <div className="usage-section">
                <h2>Record Usage</h2>
                <div className="form-group">
                    <label>User ID:</label>
                    <input 
                        type="text" 
                        value={usageEvent.userId} 
                        onChange={(e) => setUsageEvent({...usageEvent, userId: e.target.value})}
                        placeholder="Enter user ID"
                    />
                </div>
                <div className="form-group">
                    <label>Metric:</label>
                    <select 
                        value={usageEvent.metric} 
                        onChange={(e) => setUsageEvent({...usageEvent, metric: e.target.value as any})}
                    >
                        <option value="posts">Posts</option>
                        <option value="storage">Storage (bytes)</option>
                        <option value="apiCalls">API Calls</option>
                        <option value="messages">Messages</option>
                    </select>
                </div>
                <div className="form-group">
                    <label>Amount:</label>
                    <input 
                        type="number" 
                        value={usageEvent.amount} 
                        onChange={(e) => setUsageEvent({...usageEvent, amount: Number(e.target.value)})}
                        placeholder="Enter amount"
                    />
                </div>
                <button onClick={recordUsage} disabled={loading}>
                    {loading ? 'Recording...' : 'Record Usage'}
                </button>
            </div>

            {/* Usage Display Section */}
            <div className="usage-section">
                <h2>Get User Usage & Billing</h2>
                <div className="form-group">
                    <label>User ID:</label>
                    <input 
                        type="text" 
                        value={userId} 
                        onChange={(e) => setUserId(e.target.value)}
                        placeholder="Enter user ID to query"
                    />
                </div>
                <button onClick={getUserUsage} disabled={loading}>
                    {loading ? 'Loading...' : 'Get Usage'}
                </button>
                
                {userUsage && (
                    <div className="billing-section">
                        <h3>Usage for {userUsage.userId}</h3>
                        <div className="usage-metrics">
                            <div className="metric">
                                <strong>Posts:</strong> {userUsage.usage.posts}
                            </div>
                            <div className="metric">
                                <strong>Storage:</strong> {formatBytes(userUsage.usage.storage)}
                            </div>
                            <div className="metric">
                                <strong>API Calls:</strong> {userUsage.usage.apiCalls}
                            </div>
                            <div className="metric">
                                <strong>Messages:</strong> {userUsage.usage.messages}
                            </div>
                        </div>
                        <h4>Billing Information</h4>
                        <div className="billing-metrics">
                            <div className="metric">
                                <strong>Base Charges:</strong> {formatCurrency(userUsage.billing.baseCharges)}
                            </div>
                            <div className="metric total">
                                <strong>Total Charges (with 10% fee):</strong> {formatCurrency(userUsage.billing.totalCharges)}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {message && (
                <div className={message.includes('Error') ? 'error' : 'success'}>
                    {message}
                </div>
            )}
        </div>
    );
};

export default App;
