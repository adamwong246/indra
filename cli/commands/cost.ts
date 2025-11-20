import { Command } from 'commander';
import { config } from '../../config';
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { ConfigService } from '../indra-cli-config-service';

const lambdaClient = new LambdaClient({});

export function setupCostCommands(program: Command) {
  const costCommand = program.command('cost')
    .description('Cost processing operations');

  costCommand
    .command('process')
    .description('Trigger manual cost processing (direct Lambda invocation)')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      const { environment } = options;
      
      const configService = new ConfigService();
      const resourceNames = configService.getAwsResourceNames(environment, config);
      
      console.log(`🚀 Triggering cost processing:\n`);
      console.log(`  Environment: ${environment}`);
      console.log(`  Lambda Function: ${resourceNames.processCostsFunctionName}\n`);
      
      try {
        const command = new InvokeCommand({
          FunctionName: resourceNames.processCostsFunctionName,
          InvocationType: 'Event', // Async execution
        });
        
        await lambdaClient.send(command);
        console.log('✅ Cost processing triggered successfully!');
        console.log(`   Lambda function: ${resourceNames.processCostsFunctionName}`);
        console.log(`   Job ID: cost-process-${Date.now()}`);
      } catch (error) {
        console.error(`❌ Failed to trigger cost processing: ${error}`);
        process.exit(1);
      }
    });

  costCommand
    .command('info')
    .description('Show cost processing information')
    .action(() => {
      console.log('💰 Cost Processing Information:\n');
      console.log('The cost processing job:');
      console.log('  • Collects AWS costs using Cost Explorer API');
      console.log('  • Aggregates costs by user and service');
      console.log('  • Adds a 10% Indra fee to the total costs');
      console.log('  • Stores results in DynamoDB for billing');
      console.log('\n📅 Scheduled Execution:');
      console.log('  • Daily at 2:00 AM (automatically)');
      console.log('  • Can be triggered manually via this CLI');
      console.log('\n🔑 Authentication:');
      console.log('  • Requires a valid JWT token from login');
      console.log('  • Get token using: indra auth login');
      console.log('\n💡 Examples:');
      console.log('  Get token:');
      console.log('    indra auth login --email "user@example.com" --password "password" --environment test');
      console.log('  Trigger cost processing:');
      console.log('    indra cost process --token "your-jwt-token" --environment test');
    });
}
