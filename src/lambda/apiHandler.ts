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

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    const method = event.httpMethod;
    const path = event.resource;
    
    // Handle POST /auth/signup
    if (method === 'POST' && path === '/auth/signup') {
        try {
            if (!event.body) {
                return { statusCode: 400, body: JSON.stringify({ error: 'Missing request body' }) };
            }
            
            const signupRequest = SignupSchema.parse(JSON.parse(event.body));
            const authService = new AuthService();
            const authResponse = await authService.signup(signupRequest);
            
            return {
                statusCode: 201,
                body: JSON.stringify(authResponse),
            };
        } catch (error) {
            if (error instanceof Error && error.message.includes('ConditionalCheckFailed')) {
                return { statusCode: 409, body: JSON.stringify({ error: 'Email already exists' }) };
            }
            return { statusCode: 400, body: JSON.stringify({ error: error instanceof Error ? error.message : 'Invalid request' }) };
        }
    }

    // Handle POST /auth/login
    if (method === 'POST' && path === '/auth/login') {
        try {
            if (!event.body) {
                return { statusCode: 400, body: JSON.stringify({ error: 'Missing request body' }) };
            }
            
            const loginRequest = LoginSchema.parse(JSON.parse(event.body));
            const authService = new AuthService();
            const authResponse = await authService.login(loginRequest);
            
            return {
                statusCode: 200,
                body: JSON.stringify(authResponse),
            };
        } catch (error) {
            return { statusCode: 401, body: JSON.stringify({ error: error instanceof Error ? error.message : 'Invalid credentials' }) };
        }
    }
    
    // Handle GET /usage/{userId}
    if (method === 'GET' && path === '/usage/{userId}') {
        const userId = event.pathParameters?.userId;
        
        if (!userId) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing userId' }),
            };
        }

        try {
            const userUsage = await usageAggregator.getUserUsage(userId);
            
            if (!userUsage) {
                return {
                    statusCode: 404,
                    body: JSON.stringify({ error: 'User usage not found' }),
                };
            }

            const billingInfo = billingCalculator.calculateCharges(userUsage);
            
            return {
                statusCode: 200,
                body: JSON.stringify({
                    userId,
                    usage: userUsage.usage,
                    billing: billingInfo,
                }),
            };
        } catch (error) {
            console.error('Error fetching usage:', error);
            return {
                statusCode: 500,
                body: JSON.stringify({ error: 'Internal server error' }),
            };
        }
    }
    // Handle POST /usage
    else if (method === 'POST' && path === '/usage') {
        try {
            if (!event.body) {
                return {
                    statusCode: 400,
                    body: JSON.stringify({ error: 'Missing request body' }),
                };
            }
            
            const usageEvent = JSON.parse(event.body);
            await usageCollector.recordUsage(usageEvent);
            
            return {
                statusCode: 200,
                body: JSON.stringify({ message: 'Usage recorded successfully' }),
            };
        } catch (error) {
            console.error('Error recording usage:', error);
            return {
                statusCode: 500,
                body: JSON.stringify({ error: 'Failed to record usage' }),
            };
        }
    }
    // Handle unknown routes
    else {
        return {
            statusCode: 404,
            body: JSON.stringify({ error: 'Not found' }),
        };
    }
};
