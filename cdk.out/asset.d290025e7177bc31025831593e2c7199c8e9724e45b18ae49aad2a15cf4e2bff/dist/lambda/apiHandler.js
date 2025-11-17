"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const DynamoDBUsageAggregator_1 = require("../infrastructure/DynamoDBUsageAggregator");
const BillingCalculator_1 = require("../infrastructure/BillingCalculator");
const usageAggregator = new DynamoDBUsageAggregator_1.DynamoDBUsageAggregator();
const billingCalculator = new BillingCalculator_1.BillingCalculator({
    posts: 0.01,
    storage: 0.000001,
    apiCalls: 0.001,
    messages: 0.005,
});
const UsageCollector_1 = require("../infrastructure/UsageCollector");
const usageCollector = new UsageCollector_1.SQSUsageCollector();
const handler = async (event) => {
    const method = event.httpMethod;
    const path = event.resource;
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
        }
        catch (error) {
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
        }
        catch (error) {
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
exports.handler = handler;
