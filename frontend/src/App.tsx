import React, { useState, useEffect } from 'react';

interface AuthState {
    isAuthenticated: boolean;
    user: { userId: string; email: string; name: string } | null;
    token: string | null;
    refreshToken?: string; // Add for Cognito
    idToken?: string; // Add for Cognito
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
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [pendingEmail, setPendingEmail] = useState('');
    const [confirmationCode, setConfirmationCode] = useState('');
    const [apiUrl, setApiUrl] = useState('');
    const [testingConnection, setTestingConnection] = useState(false);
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
    const [userCosts, setUserCosts] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [triggerLoading, setTriggerLoading] = useState(false);
    const [triggerMessage, setTriggerMessage] = useState('');

    // Add function to test API connection
    const testApiConnection = async () => {
        if (!apiUrl) {
            setMessage('Please enter an API URL first');
            return;
        }
        
        setTestingConnection(true);
        setMessage('');
        
        try {
            // Test with OPTIONS request which doesn't require authentication
            const testUrl = `${apiUrl.replace(/\/$/, '')}/auth/login`;
            console.log('Testing API connection to:', testUrl);
            
            const response = await fetch(testUrl, {
                method: 'OPTIONS',
                headers: { 
                    'Content-Type': 'application/json',
                    'Access-Control-Request-Method': 'POST',
                    'Access-Control-Request-Headers': 'Content-Type'
                },
            });
            
            // OPTIONS request should return 200 if CORS is configured
            if (response.status === 200) {
                setMessage('✅ API is reachable! CORS is configured correctly.');
            } else {
                setMessage(`⚠️ API responded with status: ${response.status}. The API might be reachable but CORS configuration may be incorrect.`);
            }
        } catch (error) {
            console.error('API connection test failed:', error);
            setMessage('❌ API is not reachable. Please check:\n1. The API Gateway URL is correct\n2. The stack is deployed\n3. Your internet connection\n\nTo fix this:\n1. Run: npm run deploy:test (or deploy:prod)\n2. Copy the new API URL from deployment output\n3. Update this field');
        } finally {
            setTestingConnection(false);
        }
    };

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
            const url = `${apiUrl.replace(/\/$/, '')}/auth/${endpoint}`;
            const response = await fetch(url, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                const data = await response.json();
                
                if (showLogin) {
                    // Login flow
                    const newAuth = {
                        isAuthenticated: true,
                        user: {
                            userId: data.userId,
                            email: data.email,
                            name: data.name,
                        },
                        token: data.token,
                        refreshToken: data.refreshToken,
                        idToken: data.idToken,
                    };
                
                    setAuth(newAuth);
                    localStorage.setItem('indra-auth', JSON.stringify(newAuth));
                    localStorage.setItem('indra-api-url', apiUrl);
                    setMessage('Login successful!');
                
                    // Clear form data
                    setFormData({ email: '', password: '', name: '' });
                } else {
                    // Signup flow - check if confirmation is needed
                    if (data.needsConfirmation) {
                        setPendingEmail(formData.email);
                        setShowConfirmation(true);
                        setMessage(data.message || 'Please check your email for the confirmation code');
                        // Clear password but keep email
                        setFormData({ ...formData, password: '' });
                    } else {
                        // If no confirmation needed (shouldn't happen with current setup)
                        setMessage('Account created successfully! Please sign in.');
                        setShowLogin(true);
                        setFormData({ email: '', password: '', name: '' });
                    }
                }
            } else {
                const data = await response.json();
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
            const url = `${apiUrl.replace(/\/$/, '')}/usage`;
            const response = await fetch(url, {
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
            const [usageResponse, costsResponse] = await Promise.all([
                fetch(`${apiUrl.replace(/\/$/, '')}/usage/${userId}`),
                fetch(`${apiUrl.replace(/\/$/, '')}/costs/${userId}`)
            ]);
            
            if (usageResponse.ok) {
                const data = await usageResponse.json();
                setUserUsage(data);
                setMessage('Usage data loaded successfully!');
            } else {
                const error = await usageResponse.json();
                setMessage(`Error: ${error.error}`);
                setUserUsage(null);
            }

            if (costsResponse.ok) {
                const costsData = await costsResponse.json();
                setUserCosts(costsData);
            } else {
                setUserCosts(null);
            }
        } catch (error) {
            setMessage('Failed to fetch usage data');
            setUserUsage(null);
            setUserCosts(null);
        } finally {
            setLoading(false);
        }
    };

    const triggerCostProcessing = async () => {
        if (!apiUrl || !auth.token) {
            setTriggerMessage('Please ensure you are logged in and API URL is set');
            return;
        }
        
        setTriggerLoading(true);
        setTriggerMessage('');
        
        try {
            const url = `${apiUrl.replace(/\/$/, '')}/costs/process`;
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${auth.token}`,
                },
            });
            
            const data = await response.json();
            
            if (response.ok) {
                setTriggerMessage(`✅ ${data.message} (Job ID: ${data.jobId})`);
            } else {
                setTriggerMessage(`❌ Error: ${data.error}`);
            }
        } catch (error) {
            setTriggerMessage('❌ Failed to trigger cost processing - check API URL');
        } finally {
            setTriggerLoading(false);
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

    // Confirmation form
    if (showConfirmation) {
        const handleConfirmation = async (e: React.FormEvent) => {
            e.preventDefault();
            if (!confirmationCode) {
                setMessage('Please enter the confirmation code');
                return;
            }

            setLoading(true);
            setMessage('');

            try {
                const url = `${apiUrl.replace(/\/$/, '')}/auth/confirm`;
                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        email: pendingEmail,
                        confirmationCode: confirmationCode
                    }),
                });

                const data = await response.json();

                if (response.ok) {
                    setMessage('Account confirmed successfully! You can now sign in.');
                    setShowConfirmation(false);
                    setShowLogin(true);
                    setConfirmationCode('');
                    setPendingEmail('');
                    // Pre-fill the email in login form
                    setFormData({ email: pendingEmail, password: '', name: '' });
                } else {
                    setMessage(`Error: ${data.error || 'Confirmation failed'}`);
                }
            } catch (error) {
                setMessage('Network error: Unable to confirm account');
            } finally {
                setLoading(false);
            }
        };

        const resendConfirmationCode = async () => {
            setLoading(true);
            setMessage('');

            try {
                const url = `${apiUrl.replace(/\/$/, '')}/auth/resend-confirmation`;
                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        email: pendingEmail
                    }),
                });

                const data = await response.json();

                if (response.ok) {
                    setMessage('Confirmation code sent successfully! Check your email.');
                } else {
                    setMessage(`Error: ${data.error || 'Failed to resend code'}`);
                }
            } catch (error) {
                setMessage('Network error: Unable to resend confirmation code');
            } finally {
                setLoading(false);
            }
        };

        return (
            <div className="auth-container">
                <div className="auth-card">
                    <div className="auth-header">
                        <h1>Confirm Your Account</h1>
                        <p>Enter the confirmation code sent to your email</p>
                    </div>

                    <form onSubmit={handleConfirmation} className="auth-form">
                        <div className="form-group">
                            <label>Email</label>
                            <input 
                                type="email" 
                                value={pendingEmail}
                                disabled
                                className="api-url-input"
                            />
                        </div>
                        
                        <div className="form-group">
                            <label>Confirmation Code</label>
                            <input 
                                type="text" 
                                value={confirmationCode}
                                onChange={(e) => setConfirmationCode(e.target.value)}
                                placeholder="Enter 6-digit code"
                                required
                                maxLength={6}
                            />
                            <button 
                                type="button" 
                                onClick={resendConfirmationCode}
                                disabled={loading}
                                className="auth-switch-btn"
                                style={{ fontSize: '12px', marginTop: '8px' }}
                            >
                                Resend Code
                            </button>
                        </div>

                        <button 
                            type="submit" 
                            disabled={loading}
                            className="auth-submit-btn"
                        >
                            {loading ? (
                                <span className="loading">
                                    <span className="spinner"></span>
                                    Confirming...
                                </span>
                            ) : (
                                'Confirm Account'
                            )}
                        </button>
                    </form>

                    <div className="auth-footer">
                        <button 
                            type="button" 
                            onClick={() => {
                                setShowConfirmation(false);
                                setShowLogin(true);
                                setConfirmationCode('');
                                setPendingEmail('');
                                setMessage('');
                            }}
                            className="auth-switch-btn"
                        >
                            Back to Sign In
                        </button>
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
                        <small className="api-url-hint">
                            Make sure to include /prod at the end of the URL
                        </small>
                        <button 
                            type="button" 
                            onClick={testApiConnection}
                            disabled={testingConnection || !apiUrl}
                            className="test-api-btn"
                            style={{ 
                                marginTop: '8px', 
                                fontSize: '12px', 
                                padding: '4px 8px',
                                backgroundColor: '#28a745',
                                width: '100%'
                            }}
                        >
                            {testingConnection ? 'Testing...' : 'Test API Connection'}
                        </button>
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

    // Confirmation form
    if (showConfirmation) {
        const handleConfirmation = async (e: React.FormEvent) => {
            e.preventDefault();
            if (!confirmationCode) {
                setMessage('Please enter the confirmation code');
                return;
            }

            setLoading(true);
            setMessage('');

            try {
                const url = `${apiUrl.replace(/\/$/, '')}/auth/confirm`;
                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        email: pendingEmail,
                        confirmationCode: confirmationCode
                    }),
                });

                const data = await response.json();

                if (response.ok) {
                    setMessage('Account confirmed successfully! You can now sign in.');
                    setShowConfirmation(false);
                    setShowLogin(true);
                    setConfirmationCode('');
                    setPendingEmail('');
                    // Pre-fill the email in login form
                    setFormData({ email: pendingEmail, password: '', name: '' });
                } else {
                    setMessage(`Error: ${data.error || 'Confirmation failed'}`);
                }
            } catch (error) {
                setMessage('Network error: Unable to confirm account');
            } finally {
                setLoading(false);
            }
        };

        return (
            <div className="auth-container">
                <div className="auth-card">
                    <div className="auth-header">
                        <h1>Confirm Your Account</h1>
                        <p>Enter the confirmation code sent to your email</p>
                    </div>

                    <form onSubmit={handleConfirmation} className="auth-form">
                        <div className="form-group">
                            <label>Email</label>
                            <input 
                                type="email" 
                                value={pendingEmail}
                                disabled
                                className="api-url-input"
                            />
                        </div>
                        
                        <div className="form-group">
                            <label>Confirmation Code</label>
                            <input 
                                type="text" 
                                value={confirmationCode}
                                onChange={(e) => setConfirmationCode(e.target.value)}
                                placeholder="Enter 6-digit code"
                                required
                                maxLength={6}
                            />
                        </div>

                        <button 
                            type="submit" 
                            disabled={loading}
                            className="auth-submit-btn"
                        >
                            {loading ? (
                                <span className="loading">
                                    <span className="spinner"></span>
                                    Confirming...
                                </span>
                            ) : (
                                'Confirm Account'
                            )}
                        </button>
                    </form>

                    <div className="auth-footer">
                        <button 
                            type="button" 
                            onClick={() => {
                                setShowConfirmation(false);
                                setShowLogin(true);
                                setConfirmationCode('');
                                setPendingEmail('');
                                setMessage('');
                            }}
                            className="auth-switch-btn"
                        >
                            Back to Sign In
                        </button>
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
                <button 
                    type="button" 
                    onClick={testApiConnection}
                    disabled={testingConnection || !apiUrl}
                    className="test-api-btn"
                    style={{ 
                        marginTop: '8px', 
                        fontSize: '12px', 
                        padding: '4px 8px',
                        backgroundColor: '#28a745',
                        width: '100%'
                    }}
                >
                    {testingConnection ? 'Testing...' : 'Test API Connection'}
                </button>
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
                
                {userCosts && (
                    <div className="billing-section">
                        <h3>AWS Costs for {userCosts.userId}</h3>
                        <div className="billing-metrics">
                            <div className="metric">
                                <strong>Total AWS Costs:</strong> {formatCurrency(userCosts.totalCost)}
                            </div>
                            <div className="metric">
                                <strong>Indra Fee (10%):</strong> {formatCurrency(userCosts.indraFee)}
                            </div>
                            <div className="metric total">
                                <strong>Total with Fee:</strong> {formatCurrency(userCosts.totalWithFee)}
                            </div>
                        </div>
                        {userCosts.costByService && Object.keys(userCosts.costByService).length > 0 && (
                            <>
                                <h4>Costs by Service</h4>
                                <div className="usage-metrics">
                                    {Object.entries(userCosts.costByService).map(([service, cost]) => (
                                        <div key={service} className="metric">
                                            <strong>{service}:</strong> {formatCurrency(cost as number)}
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>

            {/* Manual Cost Processing Section */}
            <div className="usage-section">
                <h2>Manual Cost Processing</h2>
                <p>Trigger the AWS cost collection job manually. This normally runs daily at 2 AM.</p>
                <div className="form-group">
                    <button 
                        onClick={triggerCostProcessing} 
                        disabled={triggerLoading || !auth.token}
                        className="trigger-button"
                    >
                        {triggerLoading ? '🔄 Triggering...' : '🚀 Trigger Cost Processing'}
                    </button>
                </div>
                {triggerMessage && (
                    <div className={triggerMessage.includes('✅') ? 'success' : 'error'}>
                        {triggerMessage}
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
