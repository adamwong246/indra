import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand, GetCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { UsageAggregator } from './UsageAggregator';
import { UserUsage, UsageEvent } from '../types';

export class DynamoDBUsageAggregator extends UsageAggregator {
    private docClient: DynamoDBDocumentClient;
    private tableName: string;

    constructor() {
        super();
        const client = new DynamoDBClient({});
        this.docClient = DynamoDBDocumentClient.from(client);
        this.tableName = process.env.USAGE_TABLE_NAME!;
    }

    async getUserUsage(userId: string): Promise<UserUsage | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.tableName,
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
            TableName: this.tableName,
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
            TableName: this.tableName,
            Key: { userId }
        }));
    }
}
