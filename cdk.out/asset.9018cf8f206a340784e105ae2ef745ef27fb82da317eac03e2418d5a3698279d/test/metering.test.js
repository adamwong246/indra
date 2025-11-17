"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const UsageCollector_1 = require("../infrastructure/UsageCollector");
const UsageAggregator_1 = require("../infrastructure/UsageAggregator");
const DynamoDBUsageAggregator_1 = require("../infrastructure/DynamoDBUsageAggregator");
const BillingCalculator_1 = require("../infrastructure/BillingCalculator");
async function testMetering() {
    // For testing, we can use either implementation
    // In production, we'd use DynamoDBUsageAggregator
    const usageAggregator = process.env.NODE_ENV === 'test'
        ? new UsageAggregator_1.InMemoryUsageAggregator()
        : new DynamoDBUsageAggregator_1.DynamoDBUsageAggregator();
    const usageCollector = new UsageCollector_1.SQSUsageCollector();
    const billingCalculator = new BillingCalculator_1.BillingCalculator({
        posts: 0.01,
        storage: 0.000001,
        apiCalls: 0.001,
        messages: 0.005,
    });
    // Simulate usage events
    const events = [
        { userId: 'user1', metric: 'posts', amount: 5 },
        { userId: 'user1', metric: 'storage', amount: 1024 * 1024 }, // 1MB
        { userId: 'user1', metric: 'apiCalls', amount: 100 },
    ];
    // Record usage - in production, these would go through SQS
    for (const event of events) {
        await usageCollector.recordUsage(event);
        // In a real implementation, the UsageProcessor would handle this from SQS
        // For testing, we'll update directly
        await usageAggregator.updateUsage(event);
    }
    // Get aggregated usage and calculate billing
    const userUsage = await usageAggregator.getUserUsage('user1');
    if (userUsage) {
        const billingInfo = billingCalculator.calculateCharges(userUsage);
        console.log('Billing Info:', billingInfo);
    }
}
testMetering();
