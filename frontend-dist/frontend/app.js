import { useState } from 'react';
import ReactDOM from 'react-dom/client';
const API_BASE_URL = process.env.API_BASE_URL || 'https://your-api-id.execute-api.region.amazonaws.com/prod';
const App = () => {
    const [userId, setUserId] = useState('');
    const [userUsage, setUserUsage] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const fetchUserUsage = async () => {
        if (!userId.trim()) {
            setError('Please enter a user ID');
            return;
        }
        setLoading(true);
        setError('');
        try {
            const response = await fetch(`${API_BASE_URL}/usage/${userId}`);
            if (!response.ok) {
                if (response.status === 404) {
                    throw new Error('User not found');
                }
                throw new Error('Failed to fetch user usage');
            }
            const data = await response.json();
            setUserUsage(data);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred');
            setUserUsage(null);
        }
        finally {
            setLoading(false);
        }
    };
    const recordUsageEvent = async (metric, amount) => {
        if (!userId.trim()) {
            setError('Please enter a user ID first');
            return;
        }
        try {
            const response = await fetch(`${API_BASE_URL}/usage`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId,
                    metric,
                    amount,
                    timestamp: Date.now(),
                }),
            });
            if (!response.ok) {
                throw new Error('Failed to record usage');
            }
            // Refresh the usage data
            await fetchUserUsage();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to record usage');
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
    return style = {};
    {
        padding: '20px', fontFamily;
        'Arial, sans-serif';
    }
};
 >
    Indra;
Social;
Network;
Dashboard < /h1>;
{ /* User ID Input */ }
style;
{
    {
        marginBottom: '20px';
    }
}
 >
    type;
"text";
placeholder = "Enter User ID";
value = { userId };
onChange = {}(e);
setUserId(e.target.value);
style = {};
{
    padding: '8px', marginRight;
    '10px', width;
    '200px';
}
/>
    < button;
onClick = { fetchUserUsage };
disabled = { loading };
style = {};
{
    padding: '8px 16px';
}
    >
        { loading, 'Loading...': 'Get Usage' }
    < /button>
    < /div>;
{ /* Error Display */ }
{
    error && style;
    {
        {
            color: 'red', marginBottom;
            '20px';
        }
    }
     >
        Error;
    {
        error;
    }
    /div>;
}
{ /* Usage Recording Buttons */ }
{
    userId && style;
    {
        {
            marginBottom: '20px';
        }
    }
     >
        Record;
    Usage;
    Events < /h3>
        < div;
    style = {};
    {
        display: 'flex', gap;
        '10px', flexWrap;
        'wrap';
    }
}
 >
    onClick;
{
    () => recordUsageEvent('posts', 1);
}
 > Add;
Post < /button>
    < button;
onClick = {}();
recordUsageEvent('storage', 1024 * 1024);
 > Add;
1;
MB;
Storage < /button>
    < button;
onClick = {}();
recordUsageEvent('apiCalls', 1);
 > Add;
API;
Call < /button>
    < button;
onClick = {}();
recordUsageEvent('messages', 1);
 > Add;
Message < /button>
    < /div>
    < /div>;
{ /* Usage Display */ }
{
    userUsage && Usage;
    for ({ userUsage, : .userId } < /h2>; /* Usage Metrics */ { /* Usage Metrics */}
        < div; style = {}) {
        marginBottom: '20px';
    }
}
 >
    Usage;
Metrics < /h3>
    < table;
border = { 1:  };
cellPadding = "8";
style = {};
{
    borderCollapse: 'collapse';
}
 >
    Metric < /th>
    < th > Count < /th>
    < /tr>
    < /thead>
    < tbody >
    Posts < /td>
    < td > { userUsage, : .usage.posts } < /td>
    < /tr>
    < tr >
    Storage < /td>
    < td > { formatBytes(userUsage) { }, : .usage.storage } < /td>
    < /tr>
    < tr >
    API;
Calls < /td>
    < td > { userUsage, : .usage.apiCalls } < /td>
    < /tr>
    < tr >
    Messages < /td>
    < td > { userUsage, : .usage.messages } < /td>
    < /tr>
    < /tbody>
    < /table>
    < /div>;
{ /* Billing Information */ }
Billing;
Information < /h3>
    < table;
border = { 1:  };
cellPadding = "8";
style = {};
{
    borderCollapse: 'collapse';
}
 >
    Base;
Charges < /td>
    < td > { formatCurrency(userUsage) { }, : .billing.baseCharges } < /td>
    < /tr>
    < tr >
    Total;
Charges(including, 10 % fee) < /td>
    < td;
style = {};
{
    fontWeight: 'bold';
}
 >
    { formatCurrency(userUsage) { }, : .billing.totalCharges }
    < /td>
    < /tr>
    < tr >
    Billing;
Period < (/td>);
{
    new Date(userUsage.billing.periodStart).toLocaleDateString();
}
-{ ' ':  };
{
    new Date(userUsage.billing.periodEnd).toLocaleDateString();
}
/td>
    < /tr>
    < /tbody>
    < /table>
    < /div>
    < /div>;
/div>;
;
;
// Render the app
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(/>);
class MeteringDashboard {
    constructor() {
        this.apiUrl = '';
        // Try to load saved API URL from localStorage
        const savedUrl = localStorage.getItem('indra-api-url');
        if (savedUrl) {
            this.apiUrl = savedUrl;
            document.getElementById('apiUrl').value = savedUrl;
        }
    }
    updateApiUrl() {
        const urlInput = document.getElementById('apiUrl');
        this.apiUrl = urlInput.value.trim();
        localStorage.setItem('indra-api-url', this.apiUrl);
    }
    async recordUsage() {
        this.updateApiUrl();
        const userId = document.getElementById('userId').value;
        const metric = document.getElementById('metric').value;
        const amount = parseInt(document.getElementById('amount').value);
        if (!this.apiUrl || !userId || !metric || !amount) {
            this.showResult('Please fill all fields', 'error');
            return;
        }
        try {
            const response = await fetch(`${this.apiUrl}/usage`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId,
                    metric,
                    amount
                })
            });
            if (response.ok) {
                this.showResult('Usage recorded successfully!', 'success');
                // Clear form
                document.getElementById('amount').value = '';
            }
            else {
                const error = await response.json();
                this.showResult(`Error: ${error.error}`, 'error');
            }
        }
        catch (error) {
            this.showResult(`Network error: ${error}`, 'error');
        }
    }
    async getUsage() {
        this.updateApiUrl();
        const userId = document.getElementById('userId').value;
        if (!this.apiUrl || !userId) {
            this.showResult('Please enter API URL and User ID', 'error');
            return;
        }
        try {
            const response = await fetch(`${this.apiUrl}/usage/${userId}`);
            if (response.ok) {
                const data = await response.json();
                this.displayUsage(data);
                this.showResult('Usage data loaded successfully!', 'success');
            }
            else if (response.status === 404) {
                this.showResult('No usage data found for this user', 'error');
                this.clearUsageDisplay();
            }
            else {
                const error = await response.json();
                this.showResult(`Error: ${error.error}`, 'error');
            }
        }
        catch (error) {
            this.showResult(`Network error: ${error}`, 'error');
        }
    }
    displayUsage(data) {
        const display = document.getElementById('usageDisplay');
        const { usage, billing } = data;
        display.innerHTML = `
            <h3>Usage for ${data.userId}</h3>
            <div class="metric">
                <strong>Posts:</strong> ${usage.posts} ($${(usage.posts * 0.01).toFixed(4)})
            </div>
            <div class="metric">
                <strong>Storage:</strong> ${this.formatBytes(usage.storage)} ($${(usage.storage * 0.000001).toFixed(4)})
            </div>
            <div class="metric">
                <strong>API Calls:</strong> ${usage.apiCalls} ($${(usage.apiCalls * 0.001).toFixed(4)})
            </div>
            <div class="metric">
                <strong>Messages:</strong> ${usage.messages} ($${(usage.messages * 0.005).toFixed(4)})
            </div>
            <div class="metric" style="background: #e9ecef; font-weight: bold;">
                <strong>Base Charges:</strong> $${billing.baseCharges.toFixed(4)}
            </div>
            <div class="metric" style="background: #d4edda; font-weight: bold;">
                <strong>Total Charges (incl. 10% fee):</strong> $${billing.totalCharges.toFixed(4)}
            </div>
        `;
    }
    clearUsageDisplay() {
        document.getElementById('usageDisplay').innerHTML = '';
    }
    formatBytes(bytes) {
        if (bytes === 0)
            return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    showResult(message, type) {
        const resultDiv = document.getElementById('result');
        resultDiv.className = `result ${type}`;
        resultDiv.textContent = message;
        // Auto-hide success messages after 5 seconds
        if (type === 'success') {
            setTimeout(() => {
                resultDiv.textContent = '';
                resultDiv.className = 'result';
            }, 5000);
        }
    }
}
// Initialize dashboard
const dashboard = new MeteringDashboard();
// Global functions for HTML buttons
function recordUsage() {
    dashboard.recordUsage();
}
function getUsage() {
    dashboard.getUsage();
}
class MeteringDashboard {
    constructor() {
        this.apiUrl = '';
        // Try to load saved API URL from localStorage
        const savedUrl = localStorage.getItem('indra-api-url');
        if (savedUrl) {
            this.apiUrl = savedUrl;
            document.getElementById('apiUrl').value = savedUrl;
        }
    }
    updateApiUrl() {
        const urlInput = document.getElementById('apiUrl');
        this.apiUrl = urlInput.value.trim();
        localStorage.setItem('indra-api-url', this.apiUrl);
    }
    async recordUsage() {
        this.updateApiUrl();
        const userId = document.getElementById('userId').value;
        const metric = document.getElementById('metric').value;
        const amount = parseInt(document.getElementById('amount').value);
        if (!this.apiUrl || !userId || !metric || !amount) {
            this.showResult('Please fill all fields', 'error');
            return;
        }
        try {
            const response = await fetch(`${this.apiUrl}/usage`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId,
                    metric,
                    amount
                })
            });
            if (response.ok) {
                this.showResult('Usage recorded successfully!', 'success');
                // Clear form
                document.getElementById('amount').value = '';
            }
            else {
                const error = await response.json();
                this.showResult(`Error: ${error.error}`, 'error');
            }
        }
        catch (error) {
            this.showResult(`Network error: ${error}`, 'error');
        }
    }
    async getUsage() {
        this.updateApiUrl();
        const userId = document.getElementById('userId').value;
        if (!this.apiUrl || !userId) {
            this.showResult('Please enter API URL and User ID', 'error');
            return;
        }
        try {
            const response = await fetch(`${this.apiUrl}/usage/${userId}`);
            if (response.ok) {
                const data = await response.json();
                this.displayUsage(data);
                this.showResult('Usage data loaded successfully!', 'success');
            }
            else if (response.status === 404) {
                this.showResult('No usage data found for this user', 'error');
                this.clearUsageDisplay();
            }
            else {
                const error = await response.json();
                this.showResult(`Error: ${error.error}`, 'error');
            }
        }
        catch (error) {
            this.showResult(`Network error: ${error}`, 'error');
        }
    }
    displayUsage(data) {
        const display = document.getElementById('usageDisplay');
        const { usage, billing } = data;
        display.innerHTML = `
            <h3>Usage for ${data.userId}</h3>
            <div class="metric">
                <strong>Posts:</strong> ${usage.posts} ($${(usage.posts * 0.01).toFixed(4)})
            </div>
            <div class="metric">
                <strong>Storage:</strong> ${this.formatBytes(usage.storage)} ($${(usage.storage * 0.000001).toFixed(4)})
            </div>
            <div class="metric">
                <strong>API Calls:</strong> ${usage.apiCalls} ($${(usage.apiCalls * 0.001).toFixed(4)})
            </div>
            <div class="metric">
                <strong>Messages:</strong> ${usage.messages} ($${(usage.messages * 0.005).toFixed(4)})
            </div>
            <div class="metric" style="background: #e9ecef; font-weight: bold;">
                <strong>Base Charges:</strong> $${billing.baseCharges.toFixed(4)}
            </div>
            <div class="metric" style="background: #d4edda; font-weight: bold;">
                <strong>Total Charges (incl. 10% fee):</strong> $${billing.totalCharges.toFixed(4)}
            </div>
        `;
    }
    clearUsageDisplay() {
        document.getElementById('usageDisplay').innerHTML = '';
    }
    formatBytes(bytes) {
        if (bytes === 0)
            return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    showResult(message, type) {
        const resultDiv = document.getElementById('result');
        resultDiv.className = `result ${type}`;
        resultDiv.textContent = message;
        // Auto-hide success messages after 5 seconds
        if (type === 'success') {
            setTimeout(() => {
                resultDiv.textContent = '';
                resultDiv.className = 'result';
            }, 5000);
        }
    }
}
// Initialize dashboard
const dashboard = new MeteringDashboard();
// Global functions for HTML buttons
function recordUsage() {
    dashboard.recordUsage();
}
function getUsage() {
    dashboard.getUsage();
}
