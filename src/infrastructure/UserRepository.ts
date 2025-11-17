import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { User, SignupRequest } from '../types/auth';
import bcrypt from 'bcryptjs';

export class UserRepository {
    private docClient: DynamoDBDocumentClient;
    private tableName: string;

    constructor() {
        const client = new DynamoDBClient({});
        this.docClient = DynamoDBDocumentClient.from(client);
        this.tableName = process.env.USERS_TABLE_NAME!;
    }

    async createUser(signupRequest: SignupRequest): Promise<User> {
        const userId = `user_${Date.now()}`;
        const hashedPassword = await bcrypt.hash(signupRequest.password, 10);
        
        const user: User = {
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

    async getUserByEmail(email: string): Promise<(User & { passwordHash: string }) | null> {
        const result = await this.docClient.send(new QueryCommand({
            TableName: this.tableName,
            IndexName: 'EmailIndex',
            KeyConditionExpression: 'email = :email',
            ExpressionAttributeValues: {
                ':email': email,
            },
            Limit: 1,
        }));

        return result.Items?.[0] as (User & { passwordHash: string }) || null;
    }

    async getUserById(userId: string): Promise<User | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.tableName,
            Key: { userId },
        }));

        return result.Item as User || null;
    }
}
