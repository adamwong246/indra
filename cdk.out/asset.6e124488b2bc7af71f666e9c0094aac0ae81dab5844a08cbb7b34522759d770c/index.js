"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const UsageCollector_1 = require("./infrastructure/UsageCollector");
// Example usage of the metering system
async function demonstrateUsage() {
    const usageCollector = new UsageCollector_1.SQSUsageCollector();
    // Example usage events
    const events = [
        { userId: 'user123', metric: 'posts', amount: 5 },
        { userId: 'user123', metric: 'storage', amount: 1024 * 1024 * 10 }, // 10MB
        { userId: 'user123', metric: 'apiCalls', amount: 150 },
        { userId: 'user456', metric: 'messages', amount: 20 },
    ];
    console.log('Recording usage events...');
    for (const event of events) {
        try {
            await usageCollector.recordUsage(event);
            console.log(`Recorded event for user ${event.userId}: ${event.metric} x ${event.amount}`);
        }
        catch (error) {
            console.error(`Failed to record event:`, error);
        }
    }
    console.log('All usage events recorded!');
}
// Only run if this file is executed directly
if (require.main === module) {
    demonstrateUsage().catch(console.error);
}
