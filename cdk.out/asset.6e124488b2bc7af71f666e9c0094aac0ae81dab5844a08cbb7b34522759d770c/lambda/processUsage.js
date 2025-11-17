"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const UsageProcessor_1 = require("../infrastructure/UsageProcessor");
const usageProcessor = new UsageProcessor_1.UsageProcessor();
const handler = async (event) => {
    for (const record of event.Records) {
        try {
            await usageProcessor.processMessage(record);
        }
        catch (error) {
            console.error(`Failed to process record ${record.messageId}:`, error);
            // In production, we might want to send to a DLQ or retry
            throw error;
        }
    }
};
exports.handler = handler;
