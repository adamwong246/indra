import { UsageEventSchema } from '../types';
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';
// Abstract class for usage collection - can be implemented for different cloud providers
export class UsageCollector {
    // Validate the usage event
    validateEvent(event) {
        try {
            UsageEventSchema.parse(event);
            return true;
        }
        catch {
            return false;
        }
    }
}
// Example implementation for AWS SQS
export class SQSUsageCollector extends UsageCollector {
    constructor() {
        super();
        this.sqsClient = new SQSClient({});
        this.queueUrl = process.env.USAGE_QUEUE_URL;
    }
    async recordUsage(event) {
        if (!this.validateEvent(event)) {
            throw new Error('Invalid usage event');
        }
        const message = {
            ...event,
            timestamp: event.timestamp || Date.now()
        };
        await this.sqsClient.send(new SendMessageCommand({
            QueueUrl: this.queueUrl,
            MessageBody: JSON.stringify(message)
        }));
    }
}
