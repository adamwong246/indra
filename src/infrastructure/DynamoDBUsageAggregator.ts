import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand, GetCommand, DeleteCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { UsageAggregator } from './UsageAggregator';
import { UserUsage, UsageEvent, AWSCostEvent, UserCostAggregation } from '../types';

export class DynamoDBUsageAggregator extends UsageAggregator {
    private docClient: DynamoDBDocumentClient;
    private usageTableName: string;
    private costTableName: string;

    constructor() {
        super();
        const client = new DynamoDBClient({});
        this.docClient = DynamoDBDocumentClient.from(client);
        this.usageTableName = process.env.USAGE_TABLE_NAME!;
        this.costTableName = process.env.COST_TABLE_NAME!;
        
        console.log(`DynamoDBUsageAggregator initialized - Environment: ${process.env.STAGE || 'unknown'}`);
        console.log(`Usage Table: ${this.usageTableName}`);
        console.log(`Cost Table: ${this.costTableName}`);
    }

    async getUserUsage(userId: string): Promise<UserUsage | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.usageTableName,
            Key: { userId }
        }));
        
        if (!result.Item) {
            return null;
        }
        
        return {
            userId: result.Item.userId,
            usage: result.Item.usage,
            lastUpdated: result.Item.lastUpdated
        } as UserUsage;
    }

    async updateUsage(event: UsageEvent): Promise<void> {
        // First, try to get existing usage to ensure the structure exists
        const existing = await this.getUserUsage(event.userId);
        const usage = existing?.usage || {
            posts: 0,
            storage: 0,
            apiCalls: 0,
            messages: 0,
        };
        
        // Update the specific metric
        usage[event.metric] += event.amount;
        
        await this.docClient.send(new UpdateCommand({
            TableName: this.usageTableName,
            Key: { userId: event.userId },
            UpdateExpression: 'SET #usage = :usage, lastUpdated = :lastUpdated',
            ExpressionAttributeNames: {
                '#usage': 'usage'
            },
            ExpressionAttributeValues: {
                ':usage': usage,
                ':lastUpdated': Date.now()
            }
        }));
    }

    async resetUsage(userId: string): Promise<void> {
        await this.docClient.send(new DeleteCommand({
            TableName: this.usageTableName,
            Key: { userId }
        }));
    }

    // Cost-related methods
    async updateCostAggregation(costEvent: AWSCostEvent): Promise<void> {
        const periodStart = this.getBillingPeriodStart(costEvent.timestamp);
        const periodEnd = this.getBillingPeriodEnd(costEvent.timestamp);
        
        // Try to get existing cost aggregation
        const existing = await this.getUserCosts(costEvent.userId, periodStart);
        
        const costByService = existing?.costByService || {};
        const currentServiceCost = costByService[costEvent.service] || 0;
        costByService[costEvent.service] = currentServiceCost + costEvent.cost;
        
        const totalCost = (existing?.totalCost || 0) + costEvent.cost;
        
        await this.docClient.send(new UpdateCommand({
            TableName: this.costTableName,
            Key: { 
                userId: costEvent.userId,
                periodStart 
            },
            UpdateExpression: 'SET totalCost = :totalCost, costByService = :costByService, periodEnd = :periodEnd, currency = :currency',
            ExpressionAttributeValues: {
                ':totalCost': totalCost,
                ':costByService': costByService,
                ':periodEnd': periodEnd,
                ':currency': costEvent.currency
            }
        }));
    }

    async getUserCosts(userId: string, periodStart?: number): Promise<UserCostAggregation | null> {
        const targetPeriodStart = periodStart || this.getCurrentBillingPeriodStart();
        
        const result = await this.docClient.send(new GetCommand({
            TableName: this.costTableName,
            Key: { 
                userId,
                periodStart: targetPeriodStart
            }
        }));
        
        return result.Item as UserCostAggregation || null;
    }

    private getBillingPeriodStart(timestamp: number): number {
        // Return start of current billing period (e.g., 1st of month)
        const date = new Date(timestamp);
        return new Date(date.getFullYear(), date.getMonth(), 1).getTime();
    }

    private getBillingPeriodEnd(timestamp: number): number {
        const date = new Date(timestamp);
        return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999).getTime();
    }

    private getCurrentBillingPeriodStart(): number {
        return this.getBillingPeriodStart(Date.now());
    }
}
