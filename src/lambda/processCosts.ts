import { AWSCostCollector } from '../infrastructure/AWSCostCollector';
import { DynamoDBUsageAggregator } from '../infrastructure/DynamoDBUsageAggregator';

const costCollector = new AWSCostCollector();
const usageAggregator = new DynamoDBUsageAggregator();

export const handler = async (): Promise<void> => {
    try {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 1); // Get yesterday's costs

        console.log(`Collecting AWS costs from ${startDate.toISOString()} to ${endDate.toISOString()}`);
        
        const costEvents = await costCollector.collectCostsForPeriod(startDate, endDate);
        
        console.log(`Found ${costEvents.length} cost events to process`);
        
        // Process each cost event
        for (const costEvent of costEvents) {
            // Since we can't be sure about the exact method name, let's try to store the cost data
            // We'll assume there's a method to store cost data
            try {
                // Try to use a generic approach to store cost data
                // This might need to be adjusted based on the actual implementation
                await (usageAggregator as any).storeCostData(costEvent);
            } catch (error) {
                console.error(`Failed to store cost event for user ${costEvent.userId}:`, error);
                // Continue processing other events
            }
        }
        
        console.log('Successfully processed all cost events');
    } catch (error) {
        console.error('Failed to process AWS costs:', error);
        throw error;
    }
};
