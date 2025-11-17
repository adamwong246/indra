import { SQSEvent } from 'aws-lambda';
import { UsageProcessor } from '../infrastructure/UsageProcessor';

const usageProcessor = new UsageProcessor();

export const handler = async (event: SQSEvent): Promise<void> => {
    for (const record of event.Records) {
        try {
            await usageProcessor.processMessage(record);
        } catch (error) {
            console.error(`Failed to process record ${record.messageId}:`, error);
            // In production, we might want to send to a DLQ or retry
            throw error;
        }
    }
};
