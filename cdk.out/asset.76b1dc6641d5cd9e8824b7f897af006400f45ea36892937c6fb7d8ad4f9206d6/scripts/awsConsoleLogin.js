"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const child_process_1 = require("child_process");
function checkAwsLogin() {
    console.log('🔐 AWS Console Login Helper\n');
    try {
        // Check if AWS CLI is configured and get caller identity
        const identity = (0, child_process_1.execSync)('aws sts get-caller-identity --output json', { encoding: 'utf8' });
        const identityObj = JSON.parse(identity);
        console.log('✅ AWS CLI is configured with:');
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
    }
    catch (error) {
        console.log('❌ AWS CLI not configured or credentials expired.');
        console.log('\n📝 Setup instructions:');
        console.log('   1. Install AWS CLI: https://aws.amazon.com/cli/');
        console.log('   2. Configure with: aws configure');
        console.log('   3. Or use AWS SSO: aws configure sso');
        console.log('\n🔑 Required IAM permissions for deployment:');
        console.log('   - CloudFormation:*');
        console.log('   - DynamoDB:*');
        console.log('   - SQS:*');
        console.log('   - Lambda:*');
        console.log('   - API Gateway:*');
        console.log('   - IAM:PassRole');
    }
}
if (require.main === module) {
    checkAwsLogin();
}
