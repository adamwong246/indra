"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsageProcessor = void 0;
const DynamoDBUsageAggregator_1 = require("./DynamoDBUsageAggregator");
const types_1 = require("../types");
class UsageProcessor {
    constructor() {
        this.aggregator = new DynamoDBUsageAggregator_1.DynamoDBUsageAggregator();
    }
    async processMessage(message) {
        try {
            // Parse and validate the message
            const body = typeof message.Body === 'string' ? message.Body : JSON.stringify(message.Body);
            const eventData = JSON.parse(body);
            // Validate against our schema
            const event = types_1.UsageEventSchema.parse({
                ...eventData,
                timestamp: eventData.timestamp || Date.now()
            });
            await this.aggregator.updateUsage(event);
        }
        catch (error) {
            console.error('Failed to process usage message:', error);
            throw error;
        }
    }
}
exports.UsageProcessor = UsageProcessor;
