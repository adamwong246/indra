import { Command } from 'commander';
import { config } from '../../config';
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { UsageService, UserUsage, UserCosts } from '../indra-cli-usage-service';
import { ConfigService } from '../indra-cli-config-service';

const sqsClient = new SQSClient({});
const dynamoClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

export function setupUsageCommands(program: Command) {
  const usageCommand = program.command('usage')
    .description('Usage recording and querying operations');

  usageCommand
    .command('record')
    .description('Record usage for a user (direct to SQS)')
    .requiredOption('--userId <userId>', 'User ID')
    .requiredOption('--metric <metric>', 'Usage metric (posts|storage|apiCalls|messages)')
    .requiredOption('--amount <amount>', 'Amount of usage')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { userId: string; metric: string; amount: string; environment: string }) => {
      const { userId, metric, amount, environment } = options;
      
      const usageService = new UsageService();
      const configService = new ConfigService();
      
      try {
        const usageEvent = usageService.createUsageEvent(userId, metric, amount);
        const resourceNames = configService.getAwsResourceNames(environment, config);
        
        console.log(`📊 Recording usage for user ${userId}:\n`);
        console.log(`  Metric: ${metric}`);
        console.log(`  Amount: ${amount}`);
        console.log(`  Environment: ${environment}`);
        console.log(`  SQS Queue URL: ${resourceNames.usageQueueUrl}\n`);
        
        const command = new SendMessageCommand({
          QueueUrl: resourceNames.usageQueueUrl,
          MessageBody: JSON.stringify(usageEvent),
        });
        
        await sqsClient.send(command);
        console.log('✅ Usage recorded successfully!');
        console.log(`   Sent to SQS: ${resourceNames.usageQueueUrl.split('/').pop()}`);
      } catch (error) {
        console.error(`❌ Failed to record usage: ${error}`);
        process.exit(1);
      }
    });

  usageCommand
    .command('get')
    .description('Get user usage and billing information (direct from DynamoDB)')
    .requiredOption('--userId <userId>', 'User ID')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { userId: string; environment: string }) => {
      const { userId, environment } = options;
      
      const configService = new ConfigService();
      const resourceNames = configService.getAwsResourceNames(environment, config);
      
      console.log(`📊 Getting usage and billing for user ${userId}:\n`);
      console.log(`  Environment: ${environment}`);
      console.log(`  Usage Table: ${resourceNames.usageTableName}`);
      console.log(`  Cost Table: ${resourceNames.costTableName}\n`);
      
      try {
        // Get usage data
        const usageCommand = new GetCommand({
          TableName: resourceNames.usageTableName,
          Key: { userId }
        });
        
        const usageResult = await dynamoClient.send(usageCommand);
        
        const usageService = new UsageService();
        
        if (usageResult.Item) {
          const usageData = usageResult.Item as UserUsage;
          const usageLines = usageService.formatUsageData(usageData);
          usageLines.forEach(line => console.log(line));
        } else {
          console.log('❌ No usage data found for this user');
        }
        
        console.log('\n');
        
        // Get cost data
        const costCommand = new QueryCommand({
          TableName: resourceNames.costTableName,
          KeyConditionExpression: 'userId = :userId',
          ExpressionAttributeValues: {
            ':userId': userId
          },
          ScanIndexForward: false, // Get most recent first
          Limit: 1
        });
        
        const costResult = await dynamoClient.send(costCommand);
        
        if (costResult.Items && costResult.Items.length > 0) {
          const costData = costResult.Items[0] as UserCosts;
          const indraFeePercentage = configService.getIndraFeePercentage(config);
          const costLines = usageService.formatCostData(costData, indraFeePercentage);
          costLines.forEach(line => console.log(line));
        } else {
          console.log('❌ No cost data found for this user');
        }
        
      } catch (error) {
        console.error(`❌ Failed to fetch usage data: ${error}`);
        process.exit(1);
      }
    });

  usageCommand
    .command('metrics')
    .description('List available usage metrics')
    .action(() => {
      console.log('📊 Available Usage Metrics:\n');
      console.log('  posts     - Number of posts created');
      console.log('  storage   - Storage used in bytes');
      console.log('  apiCalls  - Number of API calls made');
      console.log('  messages  - Number of messages sent');
    });

  usageCommand
    .command('examples')
    .description('Show usage recording examples')
    .action(() => {
      const usageService = new UsageService();
      const examples = usageService.getUsageExamples();
      examples.forEach(line => console.log(line));
    });
}
