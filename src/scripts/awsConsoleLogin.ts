import { execSync } from 'child_process';
import { readFileSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

function checkAwsLogin(): void {
    console.log('🔐 AWS Console Login Helper\n');
    
    // Check for SSO profiles
    const awsConfigPath = join(homedir(), '.aws', 'config');
    let hasSsoProfiles = false;
    
    try {
        const config = readFileSync(awsConfigPath, 'utf8');
        hasSsoProfiles = config.includes('indra-dev') || config.includes('indra-test') || config.includes('indra-prod');
    } catch (error) {
        // Config file might not exist yet
    }
    
    if (hasSsoProfiles) {
        console.log('✅ AWS SSO profiles detected for Indra');
        console.log('\n🔧 Available deployment commands:');
        console.log('   Test Environment:  npm run aws:sso:test');
        console.log('   Prod Environment:  npm run aws:sso:prod');
        console.log('\n📋 Configure SSO with: npm run aws:sso:setup');
    }
    
    try {
        // Check if AWS CLI is configured and get caller identity
        const identity = execSync('aws sts get-caller-identity --output json', { encoding: 'utf8' });
        const identityObj = JSON.parse(identity);
        
        console.log('\n✅ AWS CLI is configured with:');
        console.log(`   Account: ${identityObj.Account}`);
        console.log(`   User ID: ${identityObj.UserId}`);
        console.log(`   ARN: ${identityObj.Arn}`);
        
        console.log('\n🌐 To open AWS Console:');
        console.log('   Option 1: Run "yarn aws:console"');
        console.log('   Option 2: Visit https://console.aws.amazon.com/');
        console.log('   Option 3: Run "aws console"');
        
        console.log('\n📊 Your IndraStack resources will be in:');
        console.log('   - CloudFormation: Search for "IndraStack"');
        console.log('   - DynamoDB: Look for table starting with "IndraStack-UsageTable"');
        console.log('   - SQS: Look for queue starting with "IndraStack-UsageQueue"');
        console.log('   - Lambda: Look for functions starting with "IndraStack-"');
        console.log('   - API Gateway: Look for "IndraApi"');
        console.log('   - Cognito: Look for "IndraUserPool"');
        
    } catch (error) {
        console.log('❌ AWS CLI not configured or credentials expired.');
        console.log('\n📝 Setup instructions:');
        console.log('   1. Install AWS CLI v2: https://aws.amazon.com/cli/');
        console.log('   2. For SSO setup: npm run aws:sso:setup');
        console.log('   3. Or configure manually: aws configure');
        console.log('\n🔑 Required IAM permissions for deployment:');
        console.log('   - CloudFormation:*');
        console.log('   - DynamoDB:*');
        console.log('   - SQS:*');
        console.log('   - Lambda:*');
        console.log('   - API Gateway:*');
        console.log('   - IAM:PassRole');
        console.log('   - Cognito:*');
        console.log('   - CloudFront:*');
        console.log('   - S3:*');
    }
}

if (require.main === module) {
    checkAwsLogin();
}
