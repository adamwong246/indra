#!/usr/bin/env node
import { Command } from 'commander';
import { config } from './config';
import { deleteUserByEmail } from './scripts/delete-test-user';
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { CognitoAuthService } from './src/infrastructure/CognitoAuthService';
import { UsageService, UserUsage, UserCosts } from './indra-cli-usage-service';
import { AuthService } from './indra-cli-auth-service';
import { ConfigService } from './indra-cli-config-service';
import { sql } from 'kysely';

// Initialize AWS clients
const sqsClient = new SQSClient({});
const dynamoClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const lambdaClient = new LambdaClient({});

const program = new Command();

program
  .name('indra')
  .description('Indra Project CLI - Developer tools for the Indra social network')
  .version('1.0.0');

// Environment commands
program
  .command('env:info')
  .description('Show current environment configuration')
  .action(async () => {
    console.log('🔧 Indra Environment Information\n');
    console.log('Available Environments:');
    Object.entries(config.environments).forEach(([env, envConfig]) => {
      console.log(`\n${env.toUpperCase()}:`);
      console.log(`  API URL: ${envConfig.apiUrl || 'Not configured'}`);
      console.log(`  Frontend URL: ${envConfig.frontendUrl || 'Not configured'}`);
      console.log(`  User Pool ID: ${envConfig.userPoolId || 'Not configured'}`);
      console.log(`  User Pool Client ID: ${envConfig.userPoolClientId || 'Not configured'}`);
    });
  });

// User management commands
const userCommand = program.command('user')
  .description('User management operations');

userCommand
  .command('delete <email>')
  .description('Delete a test user by email')
  .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
  .action(async (email: string, options: { environment: string }) => {
    console.log(`🧹 Deleting user: ${email} from ${options.environment} environment\n`);
    try {
      await deleteUserByEmail(email);
      console.log(`✅ Successfully deleted user ${email}`);
    } catch (error) {
      console.error(`❌ Failed to delete user: ${error}`);
      process.exit(1);
    }
  });

// Deployment commands
const deployCommand = program.command('deploy')
  .description('Deployment operations');

deployCommand
  .command('test')
  .description('Deploy to test environment')
  .action(() => {
    console.log('🚀 Deploying to test environment...\n');
    // This would run the actual deployment command
    console.log('Run: npm run deploy:test');
  });

deployCommand
  .command('prod')
  .description('Deploy to production environment')
  .action(() => {
    console.log('🚀 Deploying to production environment...\n');
    console.log('Run: npm run deploy:prod');
  });

// AWS commands
const awsCommand = program.command('aws')
  .description('AWS operations');

awsCommand
  .command('login')
  .description('Setup AWS SSO login')
  .action(() => {
    console.log('🔐 Setting up AWS SSO login...\n');
    console.log('Run: npm run aws:sso:setup');
    console.log('Then: aws configure sso --profile indra-dev');
  });

awsCommand
  .command('console')
  .description('Open AWS console for current environment')
  .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
  .action((options: { environment: string }) => {
    const env = options.environment;
    console.log(`🌐 Opening AWS console for ${env} environment...\n`);
    console.log(`Run: AWS_PROFILE=indra-${env} aws console`);
  });

// Logs commands
const logsCommand = program.command('logs')
  .description('View application logs');

logsCommand
  .command('api')
  .description('View API logs')
  .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
  .action((options: { environment: string }) => {
    const env = options.environment;
    console.log(`📋 API logs for ${env} environment:\n`);
    console.log(`Run: npm run logs:api:${env}`);
  });

logsCommand
  .command('lambda <function>')
  .description('View Lambda function logs')
  .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
  .action((functionName: string, options: { environment: string }) => {
    const env = options.environment;
    console.log(`📋 ${functionName} logs for ${env} environment:\n`);
    console.log(`Run: aws logs tail /aws/lambda/${functionName}-${env} --follow`);
  });

// Test commands
program
  .command('test')
  .description('Run tests')
  .action(() => {
    console.log('🧪 Running tests...\n');
    console.log('Run: npm test');
  });

// Build commands
program
  .command('build')
  .description('Build the project')
  .option('--frontend', 'Build frontend only')
  .option('--lambda', 'Build Lambda functions only')
  .action((options: { frontend?: boolean; lambda?: boolean }) => {
    if (options.frontend) {
      console.log('🏗️ Building frontend...\n');
      console.log('Run: npm run build:frontend');
    } else if (options.lambda) {
      console.log('🏗️ Building Lambda functions...\n');
      console.log('Run: npm run build:lambda');
    } else {
      console.log('🏗️ Building entire project...\n');
      console.log('Run: npm run build');
    }
  });

// Usage recording commands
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

// Add a command to get user usage and billing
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

// Add a new command to list available metrics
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

// Add a command to show usage examples
usageCommand
  .command('examples')
  .description('Show usage recording examples')
  .action(() => {
    const usageService = new UsageService();
    const examples = usageService.getUsageExamples();
    examples.forEach(line => console.log(line));
  });

// Authentication commands for developer CLI
const authCommand = program.command('auth')
  .description('Authentication operations');

authCommand
  .command('create-test-user')
  .description('Create a test user with auto-confirmation (test environment only)')
  .action(async () => {
    const environment = 'test';
    
    const authService = new AuthService();
    const testUser = authService.generateTestUser(config);
    
    console.log(`👤 Creating test user:\n`);
    console.log(`  Email: ${testUser.email}`);
    console.log(`  Password: ${testUser.password}`);
    console.log(`  Name: ${testUser.name}`);
    console.log(`  Environment: ${environment}\n`);
    
    try {
      const configService = new ConfigService();
      const apiUrl = configService.getApiUrl(environment, config);
      
      // Step 1: Sign up the user
      const signupResponse = await fetch(`${apiUrl}auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: testUser.email,
          password: testUser.password,
          name: testUser.name,
        }),
      });
      
      if (!signupResponse.ok) {
        const errorData = await signupResponse.json();
        throw new Error(`Signup failed: ${errorData.error || signupResponse.statusText}`);
      }
      
      const signupData = await signupResponse.json();
      console.log('✅ User signed up successfully');
      console.log(`   User ID: ${signupData.userId}`);
      
      // Step 2: Auto-confirm the user using admin permissions
      console.log('⏳ Auto-confirming user...');
      
      try {
        const cognitoConfig = configService.getCognitoConfig(environment, config);
        
        const cognitoAuthService = new CognitoAuthService({
          userPoolId: cognitoConfig.userPoolId,
          clientId: cognitoConfig.clientId,
          region: 'us-east-1'
        });
        await cognitoAuthService.adminConfirmSignUp(testUser.email);
        console.log('✅ User auto-confirmed successfully!');
      } catch (error) {
        console.error('❌ Failed to auto-confirm user:', error);
        console.log('⚠️  User may need manual confirmation via email');
        console.log('   In test environment, emails are redirected to the developer');
        console.log('   Check the developer email for confirmation code');
        console.log('   To confirm manually, use:');
        console.log(`   indra auth confirm --email "${testUser.email}" --code "CONFIRMATION_CODE"`);
      }
      
      console.log('\n📋 User Details:');
      console.log(`   Email: ${testUser.email}`);
      console.log(`   Password: ${testUser.password}`);
      console.log(`   Name: ${testUser.name}`);
      console.log(`   User ID: ${signupData.userId}`);
      
    } catch (error) {
      console.error(`❌ Failed to create test user: ${error}`);
      process.exit(1);
    }
  });

authCommand
  .command('confirm')
  .description('Confirm a user account with confirmation code (test environment only)')
  .requiredOption('--email <email>', 'User email')
  .requiredOption('--code <code>', 'Confirmation code')
  .action(async (options: { email: string; code: string }) => {
    const { email, code } = options;
    const environment = 'test';
    
    console.log(`🔐 Confirming user account:\n`);
    console.log(`  Email: ${email}`);
    console.log(`  Environment: ${environment}\n`);
    
    try {
      const apiUrl = config.environments[environment as keyof typeof config.environments]?.apiUrl;
      if (!apiUrl) {
        throw new Error(`API URL not configured for environment: ${environment}`);
      }
      
      const confirmResponse = await fetch(`${apiUrl}auth/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          confirmationCode: code,
        }),
      });
      
      if (!confirmResponse.ok) {
        const errorData = await confirmResponse.json();
        throw new Error(`Confirmation failed: ${errorData.error || confirmResponse.statusText}`);
      }
      
      const confirmData = await confirmResponse.json();
      console.log('✅ User confirmed successfully!');
      console.log(`   Email: ${confirmData.email}`);
      console.log(`   Message: ${confirmData.message}`);
      
    } catch (error) {
      console.error(`❌ Failed to confirm user: ${error}`);
      process.exit(1);
    }
  });

authCommand
  .command('login')
  .description('Login and get authentication token')
  .requiredOption('--email <email>', 'User email')
  .requiredOption('--password <password>', 'User password')
  .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
  .action(async (options: { email: string; password: string; environment: string }) => {
    const { email, password, environment } = options;
    
    console.log(`🔐 Logging in user:\n`);
    console.log(`  Email: ${email}`);
    console.log(`  Environment: ${environment}\n`);
    
    try {
      const apiUrl = config.environments[environment as keyof typeof config.environments]?.apiUrl;
      if (!apiUrl) {
        throw new Error(`API URL not configured for environment: ${environment}`);
      }
      
      const loginResponse = await fetch(`${apiUrl}auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });
      
      if (!loginResponse.ok) {
        const errorData = await loginResponse.json();
        throw new Error(`Login failed: ${errorData.error || loginResponse.statusText}`);
      }
      
      const loginData = await loginResponse.json();
      console.log('✅ Login successful!');
      console.log(`\n🔑 Authentication Token:`);
      console.log(`   ${loginData.token}`);
      console.log(`\n📋 User Info:`);
      console.log(`   User ID: ${loginData.userId}`);
      console.log(`   Email: ${loginData.email}`);
      console.log(`   Name: ${loginData.name}`);
      
      if (loginData.refreshToken) {
        console.log(`   Refresh Token: ${loginData.refreshToken}`);
      }
      
    } catch (error) {
      console.error(`❌ Failed to login: ${error}`);
      process.exit(1);
    }
  });

// Add a command to list test users
authCommand
  .command('list-test-users')
  .description('List recently created test users (test environment only)')
  .action(async () => {
    const environment = 'test';
    
    console.log(`📋 Recently created test users (${environment}):\n`);
    
    const authService = new AuthService();
    const examples = authService.getTestUserExamples(config);
    examples.forEach(line => console.log(line));
  });

// Email commands
const emailCommand = program.command('email')
  .description('Email configuration operations');

emailCommand
  .command('check-verification')
  .description('Check SES email verification status')
  .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
  .action(async (options: { environment: string }) => {
    console.log(`🔍 Checking SES verification status for ${options.environment} environment...\n`);
    
    try {
      const { SESClient, GetIdentityVerificationAttributesCommand } = require('@aws-sdk/client-ses');
      const sesClient = new SESClient({});
      
      const developerEmail = 'adamwong246@gmail.com'; // Should match what's in the stack
      const command = new GetIdentityVerificationAttributesCommand({
        Identities: [developerEmail]
      });
      
      const response = await sesClient.send(command);
      const verificationAttributes = response.VerificationAttributes[developerEmail];
      
      if (verificationAttributes) {
        console.log(`📧 Email: ${developerEmail}`);
        console.log(`📊 Verification Status: ${verificationAttributes.VerificationStatus}`);
        
        if (verificationAttributes.VerificationStatus === 'Success') {
          console.log('✅ Email is verified and ready to receive emails');
        } else if (verificationAttributes.VerificationStatus === 'Pending') {
          console.log('⏳ Verification pending - check your email for verification link');
        } else {
          console.log('❌ Verification failed - check AWS Console for details');
        }
      } else {
        console.log('❌ Email identity not found in SES');
        console.log('💡 Deploy the test environment first: npm run deploy:test');
      }
    } catch (error) {
      console.error(`❌ Failed to check verification status: ${error}`);
    }
  });

// Cost processing commands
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

// Database migration commands
const dbCommand = program.command('db')
  .description('Database operations');

// Add a command to check RDS status
dbCommand
  .command('status')
  .description('Check RDS database status and connectivity')
  .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
  .action(async (options: { environment: string }) => {
    console.log(`🔍 Checking RDS database status for ${options.environment} environment...\n`);
    
    try {
      const { RDSClient, DescribeDBInstancesCommand } = await import('@aws-sdk/client-rds');
      const rdsClient = new RDSClient({});
      
      const dbIdentifier = `indrastack${options.environment === 'test' ? 'test' : 'prod'}-databaseb269d8bb-qbf1oxdzz3af`;
      
      const command = new DescribeDBInstancesCommand({
        DBInstanceIdentifier: dbIdentifier
      });
      
      const response = await rdsClient.send(command);
      const dbInstance = response.DBInstances?.[0];
      
      if (dbInstance) {
        console.log('📊 Database Instance Information:');
        console.log(`   Identifier: ${dbInstance.DBInstanceIdentifier}`);
        console.log(`   Status: ${dbInstance.DBInstanceStatus}`);
        console.log(`   Engine: ${dbInstance.Engine} ${dbInstance.EngineVersion}`);
        console.log(`   Endpoint: ${dbInstance.Endpoint?.Address}:${dbInstance.Endpoint?.Port}`);
        console.log(`   Publicly Accessible: ${dbInstance.PubliclyAccessible}`);
        if (!dbInstance.PubliclyAccessible) {
          console.log('   ⚠️  Database is not publicly accessible - connections will fail');
          console.log('   💡 Run: npm run deploy:test to make it publicly accessible');
        }
        console.log(`   VPC Security Groups: ${dbInstance.VpcSecurityGroups?.length || 0}`);
        
        // Check security groups
        if (dbInstance.VpcSecurityGroups) {
          console.log('\n🔒 Security Groups:');
          const { EC2Client, DescribeSecurityGroupsCommand } = await import('@aws-sdk/client-ec2');
          const ec2Client = new EC2Client({});
          
          for (const sg of dbInstance.VpcSecurityGroups) {
            const sgCommand = new DescribeSecurityGroupsCommand({
              GroupIds: [sg.VpcSecurityGroupId!]
            });
            
            try {
              const sgResponse = await ec2Client.send(sgCommand);
              const securityGroup = sgResponse.SecurityGroups?.[0];
              
              if (securityGroup) {
                console.log(`   ${securityGroup.GroupId} (${securityGroup.GroupName}):`);
                securityGroup.IpPermissions?.forEach(perm => {
                  if (perm.FromPort === 5432 || perm.ToPort === 5432) {
                    perm.IpRanges?.forEach(range => {
                      console.log(`     - ${range.CidrIp} (Port ${perm.FromPort}-${perm.ToPort})`);
                    });
                  }
                });
              }
            } catch (error) {
              console.log(`   ${sg.VpcSecurityGroupId}: Unable to describe security group`);
            }
          }
        }
        
        // Test connectivity
        console.log('\n🔗 Testing Connectivity:');
        console.log('   Run this command to test direct connection:');
        console.log(`   export PGPASSWORD="YOUR_PASSWORD" && psql -h ${dbInstance.Endpoint?.Address} -p ${dbInstance.Endpoint?.Port} -U indra_admin -d indra_${options.environment}`);
        
      } else {
        console.log('❌ Database instance not found');
      }
    } catch (error) {
      console.error(`❌ Failed to check database status: ${error}`);
    }
  });

// Helper function to setup database environment
function setupDatabaseEnvironment(environment: string) {
  // Don't set DATABASE_SECRET_ARN with placeholders - let the migration script find it
  process.env.DATABASE_NAME = `indra_${environment === 'test' ? 'test' : 'prod'}`;
  console.log(`📊 Database: ${process.env.DATABASE_NAME}`);
  
  // Set AWS region to ensure we're looking in the right place
  process.env.AWS_REGION = 'us-east-1';
  process.env.AWS_DEFAULT_REGION = 'us-east-1';
}

// Add a command to list database secrets
dbCommand
  .command('secrets')
  .description('List available database secrets')
  .action(async () => {
    console.log('🔍 Searching for database secrets...\n');
    
    try {
      const { SecretsManager } = await import('@aws-sdk/client-secrets-manager');
      const secretsManager = new SecretsManager({});
      
      const listResponse = await secretsManager.listSecrets({});
      const secrets = listResponse.SecretList || [];
      
      console.log(`📋 Found ${secrets.length} secrets:\n`);
      
      secrets.forEach(secret => {
        const name = secret.Name || 'Unknown';
        const arn = secret.ARN || 'Unknown';
        const created = secret.CreatedDate?.toISOString() || 'Unknown';
        
        console.log(`🔑 ${name}`);
        console.log(`   ARN: ${arn}`);
        console.log(`   Created: ${created}`);
        
        // Check if it's a database secret
        if (name.includes('indra') && (name.includes('postgres') || name.includes('database') || name.includes('db'))) {
          console.log(`   ✅ Likely database secret`);
        }
        console.log('   ---');
      });
      
      if (secrets.length === 0) {
        console.log('❌ No secrets found. Make sure you have deployed the stack.');
      }
    } catch (error) {
      console.error(`❌ Failed to list secrets: ${error}`);
      process.exit(1);
    }
  });

// Add a new command to query users
dbCommand
  .command('users')
  .description('List users from the database')
  .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
  .action(async (options: { environment: string }) => {
    console.log(`📊 Listing users from ${options.environment} environment...\n`);
    
    setupDatabaseEnvironment(options.environment);
    
    try {
      const { getDatabase } = await import('./src/scripts/initDatabase');
      const db = await getDatabase();
      
      const users = await db
        .selectFrom('users')
        .leftJoin('posts', 'posts.user_id', 'users.id')
        .select([
          'users.id',
          'users.name',
          'users.email',
          'users.created_at',
          sql<number>`COUNT(posts.id)`.as('posts_count')
        ])
        .groupBy(['users.id', 'users.name', 'users.email', 'users.created_at'])
        .orderBy('users.created_at', 'desc')
        .limit(20)
        .execute();
      
      console.log('👥 Users:');
      users.forEach((user: any) => {
        console.log(`  ID: ${user.id}`);
        console.log(`  Name: ${user.name}`);
        console.log(`  Email: ${user.email}`);
        console.log(`  Posts: ${user.posts_count}`);
        console.log(`  Created: ${user.created_at.toISOString()}`);
        console.log('  ---');
      });
      
      await db.destroy();
    } catch (error) {
      console.error(`❌ Failed to fetch users: ${error}`);
      process.exit(1);
    }
  });

dbCommand
  .command('migrate')
  .description('Run all pending database migrations')
  .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
  .action(async (options: { environment: string }) => {
    console.log(`🔄 Running database migrations for ${options.environment} environment...\n`);
    
    setupDatabaseEnvironment(options.environment);
    
    try {
      // Import and run the migration
      const { initDatabase } = await import('./src/scripts/initDatabase');
      await initDatabase();
      console.log('✅ Database migrations completed successfully');
    } catch (error) {
      console.error(`❌ Database migration failed: ${error}`);
      process.exit(1);
    }
  });

dbCommand
  .command('up [targetId]')
  .description('Run migrations up to a specific migration ID')
  .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
  .action(async (targetId: string | undefined, options: { environment: string }) => {
    console.log(`🔼 Running migrations UP for ${options.environment} environment...\n`);
    
    setupDatabaseEnvironment(options.environment);
    
    try {
      const { handleMigrationCommand } = await import('./src/scripts/initDatabase');
      const parsedTargetId = targetId ? parseInt(targetId) : undefined;
      await handleMigrationCommand('up', parsedTargetId);
      console.log('✅ Migrations UP completed successfully');
    } catch (error) {
      console.error(`❌ Migrations UP failed: ${error}`);
      process.exit(1);
    }
  });

dbCommand
  .command('down [targetId]')
  .description('Rollback migrations down to a specific migration ID')
  .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
  .action(async (targetId: string | undefined, options: { environment: string }) => {
    console.log(`🔽 Running migrations DOWN for ${options.environment} environment...\n`);
    
    setupDatabaseEnvironment(options.environment);
    
    try {
      const { handleMigrationCommand } = await import('./src/scripts/initDatabase');
      const parsedTargetId = targetId ? parseInt(targetId) : undefined;
      await handleMigrationCommand('down', parsedTargetId);
      console.log('✅ Migrations DOWN completed successfully');
    } catch (error) {
      console.error(`❌ Migrations DOWN failed: ${error}`);
      process.exit(1);
    }
  });

dbCommand
  .command('history')
  .description('Show migration history with status and errors')
  .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
  .action(async (options: { environment: string }) => {
    console.log(`📊 Migration history for ${options.environment} environment...\n`);
    
    setupDatabaseEnvironment(options.environment);
    
    try {
      const { handleMigrationCommand } = await import('./src/scripts/initDatabase');
      
      // Add a timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Operation timed out after 30 seconds')), 30000);
      });
      
      await Promise.race([
        handleMigrationCommand('history'),
        timeoutPromise
      ]);
    } catch (error) {
      console.error(`❌ Failed to fetch migration history: ${error}`);
      process.exit(1);
    }
  });

// Add a command to show current IP address and optionally update security group and make database public
program
  .command('my-ip')
  .description('Show your current public IP address for security group configuration')
  .option('--update-sg', 'Automatically update the RDS security group with your current IP')
  .option('--make-db-public', 'Ensure the RDS database is publicly accessible (requires redeploy)')
  .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
  .action(async (options: { updateSg?: boolean; makeDbPublic?: boolean; environment: string }) => {
    console.log('🌐 Getting your public IP address...\n');
    
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      const currentIp = data.ip;
      console.log(`✅ Your public IP address is: ${currentIp}`);
      
      if (options.updateSg) {
        console.log('\n🔄 Updating RDS security group...');
        
        try {
          const { EC2Client, AuthorizeSecurityGroupIngressCommand, DescribeSecurityGroupsCommand } = await import('@aws-sdk/client-ec2');
          const ec2Client = new EC2Client({});
          
          // First, find the RDS security group
          const dbIdentifier = `indrastack${options.environment === 'test' ? 'test' : 'prod'}-databaseb269d8bb-qbf1oxdzz3af`;
          const { RDSClient, DescribeDBInstancesCommand } = await import('@aws-sdk/client-rds');
          const rdsClient = new RDSClient({});
          
          const dbCommand = new DescribeDBInstancesCommand({
            DBInstanceIdentifier: dbIdentifier
          });
          
          const dbResponse = await rdsClient.send(dbCommand);
          const dbInstance = dbResponse.DBInstances?.[0];
          
          if (!dbInstance || !dbInstance.VpcSecurityGroups?.[0]) {
            throw new Error('Could not find RDS instance or security group');
          }
          
          const securityGroupId = dbInstance.VpcSecurityGroups[0].VpcSecurityGroupId!;
          
          // Add ingress rule
          const sgCommand = new AuthorizeSecurityGroupIngressCommand({
            GroupId: securityGroupId,
            IpPermissions: [
              {
                IpProtocol: 'tcp',
                FromPort: 5432,
                ToPort: 5432,
                IpRanges: [
                  {
                    CidrIp: `${currentIp}/32`,
                    Description: 'Temporary access for development'
                  }
                ]
              }
            ]
          });
          
          await ec2Client.send(sgCommand);
          console.log(`✅ Added ${currentIp}/32 to security group ${securityGroupId}`);
          console.log('💡 This rule will allow PostgreSQL connections from your current IP');
          
        } catch (error) {
          console.error('❌ Failed to update security group:', error);
          console.log('💡 You may need to manually add the rule through AWS Console');
        }
      } else {
        console.log('\n💡 To allow database access from your current location:');
        console.log('   Add this IP to the RDS security group inbound rules on port 5432');
        console.log(`   CIDR: ${currentIp}/32`);
        console.log('\n   Or run: yarn cli my-ip --update-sg -e test');
      }
      
      if (options.makeDbPublic) {
        console.log('\n🔄 Checking if database is publicly accessible...');
        
        try {
          const { RDSClient, DescribeDBInstancesCommand, ModifyDBInstanceCommand } = await import('@aws-sdk/client-rds');
          const rdsClient = new RDSClient({});
          
          const dbIdentifier = `indrastack${options.environment === 'test' ? 'test' : 'prod'}-databaseb269d8bb-qbf1oxdzz3af`;
          
          const describeCommand = new DescribeDBInstancesCommand({
            DBInstanceIdentifier: dbIdentifier
          });
          
          const response = await rdsClient.send(describeCommand);
          const dbInstance = response.DBInstances?.[0];
          
          if (dbInstance) {
            if (!dbInstance.PubliclyAccessible) {
              console.log('🔄 Making database publicly accessible...');
              
              const modifyCommand = new ModifyDBInstanceCommand({
                DBInstanceIdentifier: dbIdentifier,
                PubliclyAccessible: true,
                ApplyImmediately: true
              });
              
              await rdsClient.send(modifyCommand);
              console.log('✅ Database is now being updated to be publicly accessible');
              console.log('💡 This may take a few minutes to complete');
            } else {
              console.log('✅ Database is already publicly accessible');
            }
          }
        } catch (error) {
          console.error('❌ Failed to update database public accessibility:', error);
          console.log('💡 You may need to redeploy the stack: npm run deploy:test');
        }
      }
    } catch (error) {
      console.error('❌ Failed to get public IP address:', error);
    }
  });

// Status command
program
  .command('status')
  .description('Show project status and health')
  .action(async () => {
    console.log('📊 Indra Project Status\n');
    
    // Check if we can connect to the test API
    const testApiUrl = config.environments.test.apiUrl;
    if (testApiUrl) {
      try {
        const response = await fetch(`${testApiUrl}health`).catch(() => null);
        if (response && response.ok) {
          console.log('✅ Test API: Online');
        } else {
          console.log('❌ Test API: Offline or health endpoint not available');
        }
      } catch {
        console.log('❌ Test API: Connection failed');
      }
    } else {
      console.log('❌ Test API: Not configured');
    }
    
    console.log('\n👤 Test Users:');
    console.log('  Password for all test users: TestPassword123!');
    console.log('  Email pattern: TIMESTAMP-ADJECTIVE-NOUN-VERB-ADVERB@test.indra.com');
    
    console.log('\n💡 Quick Commands:');
    console.log('  indra auth create-test-user    - Create a new test user');
    console.log('  indra auth list-test-users     - List test user examples');
    console.log('  indra auth login               - Login and get token');
    console.log('  indra user delete              - Delete a test user');
    console.log('  indra usage record             - Record usage for a user');
    console.log('  indra usage get                - Get user usage and billing');
    console.log('  indra cost process             - Trigger cost processing');
    console.log('  indra logs api                 - View API logs');
    console.log('  indra aws login                - Setup AWS SSO');
  });

// Parse command line arguments
program.parse();

// Show help if no arguments provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
