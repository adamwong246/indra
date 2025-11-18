import { CostExplorerClient, GetCostAndUsageCommand } from '@aws-sdk/client-cost-explorer';
import { AWSCostEvent } from '../types';

export class AWSCostCollector {
    private costExplorer: CostExplorerClient;

    constructor() {
        this.costExplorer = new CostExplorerClient({});
    }

    async collectCostsForPeriod(startDate: Date, endDate: Date): Promise<AWSCostEvent[]> {
        const command = new GetCostAndUsageCommand({
            TimePeriod: {
                Start: startDate.toISOString().split('T')[0],
                End: endDate.toISOString().split('T')[0]
            },
            Granularity: 'DAILY',
            Metrics: ['UnblendedCost'],
            GroupBy: [
                {
                    Type: 'TAG',
                    Key: 'userId'
                },
                {
                    Type: 'DIMENSION',
                    Key: 'SERVICE'
                }
            ]
        });

        try {
            const response = await this.costExplorer.send(command);
            const costEvents: AWSCostEvent[] = [];

            response.ResultsByTime?.forEach(timePeriod => {
                timePeriod.Groups?.forEach(group => {
                    const userIdTag = group.Keys?.[0];
                    const service = group.Keys?.[1];
                    const cost = parseFloat(group.Metrics?.UnblendedCost.Amount || '0');

                    // Extract userId from tag format "userId$value"
                    let userId: string | undefined;
                    if (userIdTag) {
                        const parts = userIdTag.split('$');
                        if (parts.length > 1) {
                            userId = parts[1];
                        }
                    }

                    if (userId && service && cost > 0) {
                        costEvents.push({
                            userId,
                            service,
                            cost,
                            currency: group.Metrics?.UnblendedCost.Unit || 'USD',
                            timestamp: new Date(timePeriod.TimePeriod?.Start || Date.now()).getTime()
                        });
                    }
                });
            });

            return costEvents;
        } catch (error) {
            console.error('Error collecting AWS costs:', error);
            throw error;
        }
    }
}
