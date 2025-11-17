"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InMemoryUsageAggregator = exports.UsageAggregator = void 0;
// Abstract class for aggregating usage - can use DynamoDB, Redis, etc.
class UsageAggregator {
}
exports.UsageAggregator = UsageAggregator;
// Example implementation using a simple in-memory store (replace with DynamoDB for production)
class InMemoryUsageAggregator extends UsageAggregator {
    constructor() {
        super(...arguments);
        this.userUsage = new Map();
    }
    async getUserUsage(userId) {
        return this.userUsage.get(userId) || null;
    }
    async updateUsage(event) {
        const existing = await this.getUserUsage(event.userId);
        const usage = existing?.usage || {
            posts: 0,
            storage: 0,
            apiCalls: 0,
            messages: 0,
        };
        usage[event.metric] += event.amount;
        this.userUsage.set(event.userId, {
            userId: event.userId,
            usage,
            lastUpdated: Date.now(),
        });
    }
    async resetUsage(userId) {
        this.userUsage.delete(userId);
    }
}
exports.InMemoryUsageAggregator = InMemoryUsageAggregator;
