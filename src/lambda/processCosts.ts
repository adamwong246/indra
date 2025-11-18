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
        
        for (const costEvent of costEvents) {
            await usageAggregator.updateCostAggregation(costEvent);
        }
        
        console.log('Successfully processed all cost events');
    } catch (error) {
        console.error('Failed to process AWS costs:', error);
        throw error;
    }
};
