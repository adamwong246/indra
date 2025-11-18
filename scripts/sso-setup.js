#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

console.log('🔐 AWS SSO Setup for Indra Multi-Developer Deployment\n');

// Check if AWS CLI v2 is installed
try {
    const awsVersion = execSync('aws --version', { encoding: 'utf8' });
    console.log('✅ AWS CLI found:', awsVersion.trim());
} catch (error) {
    console.log('❌ AWS CLI v2 is required but not found.');
    console.log('   Download from: https://aws.amazon.com/cli/');
    process.exit(1);
}

// Create AWS config entries for SSO
const awsConfigPath = path.join(os.homedir(), '.aws', 'config');
const configContent = `

# Indra Development Profiles - Configure with: aws configure sso
[profile indra-dev]
sso_start_url = https://d-9067a9a8e3.awsapps.com/start
sso_region = us-east-1
sso_account_id = 268552146578
sso_role_name = IndraDeveloper
region = us-east-1
output = json

[profile indra-test]
sso_start_url = https://d-9067a9a8e3.awsapps.com/start
sso_region = us-east-1
sso_account_id = 268552146578
sso_role_name = IndraTestDeployer
region = us-east-1
output = json

[profile indra-prod]
sso_start_url = https://d-9067a9a8e3.awsapps.com/start
sso_region = us-east-1
sso_account_id = 268552146578
sso_role_name = IndraProdDeployer
region = us-east-1
output = json
`;

console.log('📝 Adding Indra SSO profiles to AWS config...');
try {
    // Ensure .aws directory exists
    const awsDir = path.dirname(awsConfigPath);
    if (!fs.existsSync(awsDir)) {
        fs.mkdirSync(awsDir, { recursive: true });
    }
    
    // Append to config file
    fs.appendFileSync(awsConfigPath, configContent);
    console.log('✅ Successfully added Indra SSO profiles to ~/.aws/config');
} catch (error) {
    console.log('❌ Failed to update AWS config:', error.message);
    process.exit(1);
}

console.log('\n🚀 Next Steps:');
console.log('   1. Run: aws configure sso --profile indra-dev');
console.log('   2. Follow the SSO login flow in your browser');
console.log('   3. Choose the "IndraDeveloper" role when prompted');
console.log('\n🔧 Deployment Commands:');
console.log('   Test Environment:  npm run aws:sso:test');
console.log('   Prod Environment:  npm run aws:sso:prod');
console.log('\n📋 Available Profiles:');
console.log('   - indra-dev:   General development access');
console.log('   - indra-test:  Test environment deployment');
console.log('   - indra-prod:  Production environment deployment');

// Verify the setup
console.log('\n🔍 Verifying AWS config...');
try {
    const config = fs.readFileSync(awsConfigPath, 'utf8');
    if (config.includes('indra-dev')) {
        console.log('✅ Indra profiles found in AWS config');
    } else {
        console.log('❌ Indra profiles not found in AWS config');
    }
} catch (error) {
    console.log('❌ Could not verify AWS config:', error.message);
}
