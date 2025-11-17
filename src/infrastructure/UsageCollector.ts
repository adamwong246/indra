import { UsageEvent, UsageEventSchema } from '../types';
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';

// Abstract class for usage collection - can be implemented for different cloud providers
export abstract class UsageCollector {
    abstract recordUsage(event: UsageEvent): Promise<void>;
    
    // Validate the usage event
    protected validateEvent(event: UsageEvent): boolean {
        try {
            UsageEventSchema.parse(event);
            return true;
        } catch {
            return false;
        }
    }
}

// Example implementation for AWS SQS
export class SQSUsageCollector extends UsageCollector {
    private sqsClient: SQSClient;
    private queueUrl: string;

    constructor() {
        super();
        this.sqsClient = new SQSClient({});
        this.queueUrl = process.env.USAGE_QUEUE_URL!;
    }

    async recordUsage(event: UsageEvent): Promise<void> {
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
