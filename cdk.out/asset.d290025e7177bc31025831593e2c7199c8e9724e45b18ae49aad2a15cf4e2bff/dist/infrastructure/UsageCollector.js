"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SQSUsageCollector = exports.UsageCollector = void 0;
const types_1 = require("../types");
const client_sqs_1 = require("@aws-sdk/client-sqs");
// Abstract class for usage collection - can be implemented for different cloud providers
class UsageCollector {
    // Validate the usage event
    validateEvent(event) {
        try {
            types_1.UsageEventSchema.parse(event);
            return true;
        }
        catch {
            return false;
        }
    }
}
exports.UsageCollector = UsageCollector;
// Example implementation for AWS SQS
class SQSUsageCollector extends UsageCollector {
    constructor() {
        super();
        this.sqsClient = new client_sqs_1.SQSClient({});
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
        await this.sqsClient.send(new client_sqs_1.SendMessageCommand({
            QueueUrl: this.queueUrl,
            MessageBody: JSON.stringify(message)
        }));
    }
}
exports.SQSUsageCollector = SQSUsageCollector;
