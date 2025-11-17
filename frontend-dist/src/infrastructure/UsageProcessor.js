import { DynamoDBUsageAggregator } from './DynamoDBUsageAggregator';
import { UsageEventSchema } from '../types';
export class UsageProcessor {
    constructor() {
        this.aggregator = new DynamoDBUsageAggregator();
    }
    async processMessage(message) {
        try {
            // Parse and validate the message
            const body = typeof message.Body === 'string' ? message.Body : JSON.stringify(message.Body);
            const eventData = JSON.parse(body);
            // Validate against our schema
            const event = UsageEventSchema.parse({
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
