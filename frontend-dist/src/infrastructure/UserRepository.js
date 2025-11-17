import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import * as bcrypt from 'bcryptjs';
export class UserRepository {
    constructor() {
        const client = new DynamoDBClient({});
        this.docClient = DynamoDBDocumentClient.from(client);
        this.tableName = process.env.USERS_TABLE_NAME;
    }
    async createUser(signupRequest) {
        const userId = `user_${Date.now()}`;
        const hashedPassword = await bcrypt.hash(signupRequest.password, 10);
        const user = {
            userId,
            email: signupRequest.email,
            name: signupRequest.name,
            createdAt: Date.now(),
        };
        await this.docClient.send(new PutCommand({
            TableName: this.tableName,
            Item: {
                ...user,
                passwordHash: hashedPassword,
                email: signupRequest.email, // For querying by email
            },
            ConditionExpression: 'attribute_not_exists(email)',
        }));
        return user;
    }
    async getUserByEmail(email) {
        const result = await this.docClient.send(new QueryCommand({
            TableName: this.tableName,
            IndexName: 'EmailIndex',
            KeyConditionExpression: 'email = :email',
            ExpressionAttributeValues: {
                ':email': email,
            },
            Limit: 1,
        }));
        return result.Items?.[0] || null;
    }
    async getUserById(userId) {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.tableName,
            Key: { userId },
        }));
        return result.Item || null;
    }
}
