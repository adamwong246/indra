import { useState, useEffect } from 'react';
import { frontendConfig } from '../config';

export const useApi = () => {
    const [apiUrl, setApiUrl] = useState(() => {
        const host = window.location.hostname;
        if (host.includes('cloudfront.net')) {
            return frontendConfig.environments.test.apiUrl;
        }
        return frontendConfig.environments.test.apiUrl;
    });
    const [testingConnection, setTestingConnection] = useState(false);

    useEffect(() => {
        const storedApiUrl = localStorage.getItem('indra-api-url');
        if (storedApiUrl) setApiUrl(storedApiUrl);
    }, []);

    const testApiConnection = async () => {
        if (!apiUrl) {
            throw new Error('Please enter an API URL first');
        }
        
        setTestingConnection(true);
        try {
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
            
            console.log('API test response status:', response.status);
            
            if (response.status === 200) {
                return '✅ API is reachable! CORS is configured correctly.';
            } else {
                return `⚠️ API responded with status: ${response.status}. The API might be reachable but CORS configuration may be incorrect.`;
            }
        } catch (error) {
            console.error('API test error:', error);
            throw new Error('❌ API is not reachable. Please check the URL and deployment status.');
        } finally {
            setTestingConnection(false);
        }
    };

    const saveApiUrl = (url: string) => {
        setApiUrl(url);
        localStorage.setItem('indra-api-url', url);
    };

    return {
        apiUrl,
        setApiUrl: saveApiUrl,
        testingConnection,
        testApiConnection
    };
};
