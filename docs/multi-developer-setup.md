# Multi-Developer Deployment Setup

This guide helps multiple developers deploy to specific environments using AWS IAM Identity Center (SSO).

## Prerequisites

- AWS CLI v2 installed
- Access to your organization's AWS IAM Identity Center

## Quick Setup

1. **Run the setup script**:
   ```bash
   npm run aws:sso:setup
   ```

2. **Configure SSO**:
   ```bash
   aws configure sso --profile indra-dev
   ```
   Follow the browser flow to authenticate and select the appropriate role.

## Available Profiles

- **indra-dev**: General development access
- **indra-test**: Test environment deployment permissions  
- **indra-prod**: Production environment deployment permissions

## Deployment Commands

### Test Environment
```bash
npm run aws:sso:test
```

### Production Environment  
```bash
npm run aws:sso:prod
```

## Manual SSO Configuration

If the setup script doesn't work, manually add to `~/.aws/config`:

```ini
[profile indra-dev]
sso_start_url = https://your-company.awsapps.com/start
sso_region = us-east-1
sso_account_id = YOUR_ACCOUNT_ID
sso_role_name = IndraDeveloper
region = us-east-1
output = json

[profile indra-test]
sso_start_url = https://your-company.awsapps.com/start  
sso_region = us-east-1
sso_account_id = YOUR_ACCOUNT_ID
sso_role_name = IndraTestDeployer
region = us-east-1
output = json

[profile indra-prod]
sso_start_url = https://your-company.awsapps.com/start
sso_region = us-east-1  
sso_account_id = YOUR_ACCOUNT_ID
sso_role_name = IndraProdDeployer
region = us-east-1
output = json
```

## Permission Sets

Your AWS administrator needs to create these permission sets in IAM Identity Center:

### IndraDeveloper
- CloudFormation:*
- DynamoDB:*  
- SQS:*
- Lambda:*
- API Gateway:*
- IAM:PassRole
- Cognito:*
- CloudFront:*
- S3:*
- CloudWatch:*
- Events:*

### IndraTestDeployer  
Same as IndraDeveloper, but potentially with test-specific restrictions.

### IndraProdDeployer
Same as IndraDeveloper, but potentially with additional approval requirements.

## Troubleshooting

**SSO Token Expired**:
```bash
aws sso login --profile indra-dev
```

**Check Current Identity**:
```bash
aws sts get-caller-identity --profile indra-dev
```

**List Available Profiles**:
```bash
aws configure list-profiles
```

## Security Notes

- Credentials are temporary and automatically refresh
- Each developer gets their own session
- Permissions are centrally managed
- Audit trail for all deployments
