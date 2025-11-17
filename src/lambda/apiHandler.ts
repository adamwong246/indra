import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DynamoDBUsageAggregator } from '../infrastructure/DynamoDBUsageAggregator';
import { BillingCalculator } from '../infrastructure/BillingCalculator';
import { AuthService } from '../infrastructure/AuthService';
import { LoginSchema, SignupSchema } from '../types/auth';

const usageAggregator = new DynamoDBUsageAggregator();
const billingCalculator = new BillingCalculator({
    posts: 0.01,
    storage: 0.000001,
    apiCalls: 0.001,
    messages: 0.005,
});

import { SQSUsageCollector } from '../infrastructure/UsageCollector';

const usageCollector = new SQSUsageCollector();

// Add CORS headers helper function
const addCorsHeaders = (response: APIGatewayProxyResult): APIGatewayProxyResult => {
    return {
        ...response,
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            'Access-Control-Allow-Credentials': 'true',
            ...response.headers,
        },
    };
};

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    // Handle OPTIONS request for CORS preflight
    if (event.httpMethod === 'OPTIONS') {
        return addCorsHeaders({
            statusCode: 200,
            body: '',
        });
    }
    
    console.log('API Handler invoked:', {
        method: event.httpMethod,
        path: event.resource,
        pathParameters: event.pathParameters,
        queryStringParameters: event.queryStringParameters,
    });
    
    const method = event.httpMethod;
    const path = event.resource;
    
    // Handle POST /auth/signup
    if (method === 'POST' && path === '/auth/signup') {
        try {
            console.log('Processing signup request');
            
            if (!event.body) {
                console.log('Missing request body');
                return addCorsHeaders({ 
                    statusCode: 400, 
                    body: JSON.stringify({ error: 'Missing request body' }) 
                });
            }
            
            console.log('Request body:', event.body);
            const body = JSON.parse(event.body);
            console.log('Parsed body:', body);
            
            const signupRequest = SignupSchema.parse(body);
            console.log('Validated signup request:', signupRequest);
            
            const authService = new AuthService(process.env.JWT_SECRET, process.env.PASSWORD_SALT);
            console.log('AuthService created');
            
            const authResponse = await authService.signup(signupRequest);
            console.log('Signup successful:', { userId: authResponse.userId });
            
            return addCorsHeaders({
                statusCode: 201,
                body: JSON.stringify(authResponse),
            });
        } catch (error) {
            console.error('Signup error:', error);
            if (error instanceof Error) {
                if (error.message.includes('ConditionalCheckFailed')) {
                    return addCorsHeaders({ 
                        statusCode: 409, 
                        body: JSON.stringify({ error: 'Email already exists' }) 
                    });
                }
                if (error.name === 'ZodError') {
                    return addCorsHeaders({ 
                        statusCode: 400, 
                        body: JSON.stringify({ error: 'Invalid input data', details: error.message }) 
                    });
                }
            }
            return addCorsHeaders({ 
                statusCode: 400, 
                body: JSON.stringify({ error: error instanceof Error ? error.message : 'Invalid request' }) 
            });
        }
    }

    // Handle POST /auth/login
    if (method === 'POST' && path === '/auth/login') {
        try {
            console.log('Processing login request');
            
            if (!event.body) {
                return addCorsHeaders({ 
                    statusCode: 400, 
                    body: JSON.stringify({ error: 'Missing request body' }) 
                });
            }
            
            const body = JSON.parse(event.body);
            console.log('Parsed login body:', body);
            
            const loginRequest = LoginSchema.parse(body);
            const authService = new AuthService(process.env.JWT_SECRET, process.env.PASSWORD_SALT);
            const authResponse = await authService.login(loginRequest);
            
            return addCorsHeaders({
                statusCode: 200,
                body: JSON.stringify(authResponse),
            });
        } catch (error) {
            console.error('Login error:', error);
            return addCorsHeaders({ 
                statusCode: 401, 
                body: JSON.stringify({ error: error instanceof Error ? error.message : 'Invalid credentials' }) 
            });
        }
    }
    
    // Handle GET /usage/{userId}
    if (method === 'GET' && path === '/usage/{userId}') {
        const userId = event.pathParameters?.userId;
        
        if (!userId) {
            return addCorsHeaders({
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing userId' }),
            });
        }

        try {
            const userUsage = await usageAggregator.getUserUsage(userId);
            
            if (!userUsage) {
                return addCorsHeaders({
                    statusCode: 404,
                    body: JSON.stringify({ error: 'User usage not found' }),
                });
            }

            const billingInfo = billingCalculator.calculateCharges(userUsage);
            
            return addCorsHeaders({
                statusCode: 200,
                body: JSON.stringify({
                    userId,
                    usage: userUsage.usage,
                    billing: billingInfo,
                }),
            });
        } catch (error) {
            console.error('Error fetching usage:', error);
            return addCorsHeaders({
                statusCode: 500,
                body: JSON.stringify({ error: 'Internal server error' }),
            });
        }
    }
    // Handle POST /usage
    else if (method === 'POST' && path === '/usage') {
        try {
            if (!event.body) {
                return addCorsHeaders({
                    statusCode: 400,
                    body: JSON.stringify({ error: 'Missing request body' }),
                });
            }
            
            const usageEvent = JSON.parse(event.body);
            await usageCollector.recordUsage(usageEvent);
            
            return addCorsHeaders({
                statusCode: 200,
                body: JSON.stringify({ message: 'Usage recorded successfully' }),
            });
        } catch (error) {
            console.error('Error recording usage:', error);
            return addCorsHeaders({
                statusCode: 500,
                body: JSON.stringify({ error: 'Failed to record usage' }),
            });
        }
    }
    // Handle unknown routes
    else {
        return addCorsHeaders({
            statusCode: 404,
            body: JSON.stringify({ error: 'Not found' }),
        });
    }
};
