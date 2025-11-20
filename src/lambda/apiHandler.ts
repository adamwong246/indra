import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DynamoDBUsageAggregator } from '../infrastructure/DynamoDBUsageAggregator';
import { BillingCalculator } from '../infrastructure/BillingCalculator';
import { CognitoAuthService } from '../infrastructure/CognitoAuthService';
import { LoginSchema, SignupSchema } from '../types/auth';
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';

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
    console.log(`🚀 API Handler invoked - Environment: ${process.env.STAGE || 'unknown'}`);
    console.log('📝 Request details:', JSON.stringify({
        method: event.httpMethod,
        path: event.resource,
        pathParameters: event.pathParameters,
        queryStringParameters: event.queryStringParameters,
        stage: process.env.STAGE,
        environment: process.env.NODE_ENV,
        functionName: process.env.AWS_LAMBDA_FUNCTION_NAME,
        region: process.env.AWS_REGION,
    }, null, 2));
    
    // Log environment variables (without sensitive values)
    console.log('🔧 Environment config:', {
        STAGE: process.env.STAGE,
        NODE_ENV: process.env.NODE_ENV,
        USAGE_TABLE_NAME: process.env.USAGE_TABLE_NAME ? 'SET' : 'NOT SET',
        COST_TABLE_NAME: process.env.COST_TABLE_NAME ? 'SET' : 'NOT SET',
        USER_POOL_ID: process.env.USER_POOL_ID ? 'SET' : 'NOT SET',
        USER_POOL_CLIENT_ID: process.env.USER_POOL_CLIENT_ID ? 'SET' : 'NOT SET',
    });
    
    // Handle OPTIONS request for CORS preflight
    if (event.httpMethod === 'OPTIONS') {
        return addCorsHeaders({
            statusCode: 200,
            body: '',
        });
    }
    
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
            
            // Get Cognito configuration from environment variables (when running in Lambda)
            // or use a default configuration for local development
            const userPoolId = process.env.USER_POOL_ID;
            const clientId = process.env.USER_POOL_CLIENT_ID;
            
            if (!userPoolId || !clientId) {
                console.error('Cognito configuration not found in environment variables');
                return addCorsHeaders({ 
                    statusCode: 500, 
                    body: JSON.stringify({ error: 'Server configuration error' }) 
                });
            }
            
            const authService = new CognitoAuthService({
                userPoolId,
                clientId,
                region: process.env.AWS_REGION || 'us-east-1'
            });
            console.log('CognitoAuthService created');
            
            const signupResponse = await authService.signup(signupRequest);
            console.log('Signup successful:', { userId: signupResponse.userId });

            return addCorsHeaders({
                statusCode: 201,
                body: JSON.stringify({
                    ...signupResponse,
                    message: 'Please check your email for confirmation code'
                }),
            });
        } catch (error) {
            console.error('Signup error:', error);
            if (error instanceof Error) {
                if (error.message.includes('Email already exists')) {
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

    // Handle POST /auth/resend-confirmation
    if (method === 'POST' && path === '/auth/resend-confirmation') {
        try {
            console.log('Processing resend confirmation request');
            
            if (!event.body) {
                return addCorsHeaders({ 
                    statusCode: 400, 
                    body: JSON.stringify({ error: 'Missing request body' }) 
                });
            }
            
            const body = JSON.parse(event.body);
            const { email } = body;
            
            if (!email) {
                return addCorsHeaders({ 
                    statusCode: 400, 
                    body: JSON.stringify({ error: 'Email is required' }) 
                });
            }
            
            const authService = new CognitoAuthService({
                userPoolId: process.env.USER_POOL_ID!,
                clientId: process.env.USER_POOL_CLIENT_ID!,
                region: process.env.AWS_REGION || 'us-east-1'
            });
            await authService.resendConfirmationCode(email);
            
            return addCorsHeaders({
                statusCode: 200,
                body: JSON.stringify({ message: 'Confirmation code sent successfully' }),
            });
        } catch (error) {
            console.error('Resend confirmation error:', error);
            return addCorsHeaders({ 
                statusCode: 400, 
                body: JSON.stringify({ error: error instanceof Error ? error.message : 'Failed to resend code' }) 
            });
        }
    }

    // Handle POST /auth/confirm
    if (method === 'POST' && path === '/auth/confirm') {
        try {
            console.log('Processing confirmation request');
            
            if (!event.body) {
                return addCorsHeaders({ 
                    statusCode: 400, 
                    body: JSON.stringify({ error: 'Missing request body' }) 
                });
            }
            
            const body = JSON.parse(event.body);
            const { email, confirmationCode } = body;
            
            if (!email || !confirmationCode) {
                return addCorsHeaders({ 
                    statusCode: 400, 
                    body: JSON.stringify({ error: 'Email and confirmation code are required' }) 
                });
            }
            
            const authService = new CognitoAuthService({
                userPoolId: process.env.USER_POOL_ID!,
                clientId: process.env.USER_POOL_CLIENT_ID!,
                region: process.env.AWS_REGION || 'us-east-1'
            });
            await authService.confirmSignup(email, confirmationCode);

            return addCorsHeaders({
                statusCode: 200,
                body: JSON.stringify({ 
                    message: 'Account confirmed successfully',
                    email: email,
                }),
            });
        } catch (error) {
            console.error('Confirmation error:', error);
            return addCorsHeaders({ 
                statusCode: 400, 
                body: JSON.stringify({ error: error instanceof Error ? error.message : 'Invalid confirmation code' }) 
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
            const authService = new CognitoAuthService({
                userPoolId: process.env.USER_POOL_ID!,
                clientId: process.env.USER_POOL_CLIENT_ID!,
                region: process.env.AWS_REGION || 'us-east-1'
            });
            const authResponse = await authService.login(loginRequest);
            
            return addCorsHeaders({
                statusCode: 200,
                body: JSON.stringify(authResponse),
            });
        } catch (error) {
            console.error('Login error:', error);
            let errorMessage = 'Invalid credentials';
            let statusCode = 401;
            
            if (error instanceof Error) {
                if (error.message.includes('Please confirm your email')) {
                    errorMessage = error.message;
                    statusCode = 403; // Forbidden - needs confirmation
                } else if (error.message.includes('Invalid email or password')) {
                    errorMessage = error.message;
                }
            }
            
            return addCorsHeaders({ 
                statusCode, 
                body: JSON.stringify({ error: errorMessage }) 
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
    // Handle GET /costs/{userId}
    else if (method === 'GET' && path === '/costs/{userId}') {
        const userId = event.pathParameters?.userId;
        
        if (!userId) {
            return addCorsHeaders({
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing userId' }),
            });
        }

        try {
            const userCosts = await usageAggregator.getUserCosts(userId);
            
            if (!userCosts) {
                return addCorsHeaders({
                    statusCode: 404,
                    body: JSON.stringify({ error: 'User costs not found' }),
                });
            }
            
            // Add 10% fee to AWS costs
            const totalWithFee = userCosts.totalCost * 1.1;
            const indraFee = userCosts.totalCost * 0.1;
            
            return addCorsHeaders({
                statusCode: 200,
                body: JSON.stringify({
                    ...userCosts,
                    totalWithFee,
                    indraFee,
                }),
            });
        } catch (error) {
            console.error('Error fetching costs:', error);
            return addCorsHeaders({
                statusCode: 500,
                body: JSON.stringify({ error: 'Internal server error' }),
            });
        }
    }
    // Handle POST /costs
    else if (method === 'POST' && path === '/costs') {
        try {
            if (!event.body) {
                return addCorsHeaders({
                    statusCode: 400,
                    body: JSON.stringify({ error: 'Missing request body' }),
                });
            }
            
            const costEvent = JSON.parse(event.body);
            // Validate the cost event structure
            if (!costEvent.userId || !costEvent.service || !costEvent.cost || !costEvent.currency) {
                return addCorsHeaders({
                    statusCode: 400,
                    body: JSON.stringify({ error: 'Invalid cost event data' }),
                });
            }
            
            await usageAggregator.updateCostAggregation({
                ...costEvent,
                timestamp: costEvent.timestamp || Date.now()
            });
            
            return addCorsHeaders({
                statusCode: 200,
                body: JSON.stringify({ message: 'Cost recorded successfully' }),
            });
        } catch (error) {
            console.error('Error recording cost:', error);
            return addCorsHeaders({
                statusCode: 500,
                body: JSON.stringify({ error: 'Failed to record cost' }),
            });
        }
    }
    // Handle POST /costs/process
    else if (method === 'POST' && path === '/costs/process') {
        try {
            // Verify authorization - only allow authenticated users
            const authHeader = event.headers?.Authorization || event.headers?.authorization;
            
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                return addCorsHeaders({
                    statusCode: 401,
                    body: JSON.stringify({ error: 'Authorization required' }),
                });
            }

            const token = authHeader.substring(7);
            const authService = new CognitoAuthService({
                userPoolId: process.env.USER_POOL_ID!,
                clientId: process.env.USER_POOL_CLIENT_ID!,
                region: process.env.AWS_REGION || 'us-east-1'
            });
            const userInfo = await authService.verifyToken(token);
            
            if (!userInfo) {
                return addCorsHeaders({
                    statusCode: 401,
                    body: JSON.stringify({ error: 'Invalid token' }),
                });
            }

            // Get the cost processor function name from environment
            const costProcessorFunctionName = process.env.COST_PROCESSOR_FUNCTION_NAME;
            if (!costProcessorFunctionName) {
                console.error('COST_PROCESSOR_FUNCTION_NAME environment variable not set');
                return addCorsHeaders({
                    statusCode: 500,
                    body: JSON.stringify({ error: 'Cost processor configuration error' }),
                });
            }

            // Trigger the cost processing Lambda directly
            const lambdaClient = new LambdaClient({});
            const invokeCommand = new InvokeCommand({
                FunctionName: costProcessorFunctionName,
                InvocationType: 'Event', // Async execution
            });

            await lambdaClient.send(invokeCommand);
            
            return addCorsHeaders({
                statusCode: 202,
                body: JSON.stringify({ 
                    message: 'Cost processing job triggered successfully',
                    jobId: `cost-process-${Date.now()}`,
                    triggeredBy: userInfo.userId
                }),
            });
        } catch (error) {
            console.error('Error triggering cost processing:', error);
            return addCorsHeaders({
                statusCode: 500,
                body: JSON.stringify({ error: 'Failed to trigger cost processing' }),
            });
        }
    }
    // Handle GET /health
    else if (method === 'GET' && path === '/health') {
        return addCorsHeaders({
            statusCode: 200,
            body: JSON.stringify({ 
                status: 'healthy',
                environment: process.env.STAGE || 'unknown',
                timestamp: new Date().toISOString()
            }),
        });
    }
    // Handle unknown routes
    else {
        return addCorsHeaders({
            statusCode: 404,
            body: JSON.stringify({ error: 'Not found' }),
        });
    }
};
