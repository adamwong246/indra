# indra
## indra is a SASS product social network. Users join networks in order to share content. Users are charged directly plus 10%. indra is built with typescript and the package testeranto.

## Multi-Developer Deployment

indra supports secure multi-developer deployment using AWS IAM Identity Center (SSO). 

### Quick Start for Developers

1. **Setup AWS SSO**:
   ```bash
   npm run aws:sso:setup
   aws configure sso --profile indra-dev
   ```

2. **Deploy to environments**:
   ```bash
   # Test environment
   npm run aws:sso:test
   
   # Production environment  
   npm run aws:sso:prod
   ```

3. **Get API Gateway URL**:
   After deployment, look for the output `ApiUrl` in the CloudFormation stack outputs
   ```bash
   # Check deployment outputs
   aws cloudformation describe-stacks --stack-name IndraStackTest --query 'Stacks[0].Outputs'
   ```

4. **Update Frontend**:
   Copy the `ApiUrl` value and paste it into the frontend's "API Gateway URL" field

### Troubleshooting API Connection Issues

If you see `ERR_NAME_NOT_RESOLVED`:

1. **Check if the stack is deployed**:
   ```bash
   aws cloudformation describe-stacks --stack-name IndraStackTest
   ```

2. **Redeploy if necessary**:
   ```bash
   npm run deploy:test
   ```

3. **Find the API URL**:
   The API URL is output during deployment. Look for:
   ```
   ✅  IndraStackTest.ApiUrl = https://xxxxxxxxxx.execute-api.us-east-1.amazonaws.com/prod
   ```

4. **Use the Test Connection button** in the frontend to verify the URL works

See [Multi-Developer Setup Guide](docs/multi-developer-setup.md) for detailed instructions.

### Production Metering Infrastructure

The metering system is built with AWS serverless components:
- **UsageCollector**: SQS implementation for reliable event collection
- **UsageAggregator**: DynamoDB implementation for persistent usage aggregation
- **UsageProcessor**: Lambda function to process SQS messages and update usage
- **BillingCalculator**: Calculates charges with 10% fee

#### AWS Infrastructure Requirements:
- **SQS Queue**: For usage events (set USAGE_QUEUE_URL environment variable)
- **DynamoDB Table**: For user usage aggregation (set USAGE_TABLE_NAME environment variable)
- **Lambda Function**: To process SQS messages
- **IAM Roles**: Appropriate permissions for SQS, DynamoDB, and Lambda

#### Environment Variables:
- `USAGE_QUEUE_URL`: URL of the SQS queue
- `USAGE_TABLE_NAME`: Name of the DynamoDB table

#### Roadmap

we follow a roadmap that prioritizes difficult and risky tasks

- [x] app scaffolded and deployed to aws
- [x] switch to cognito
- [ ] metering per user (infrastructure)
- [ ] user networks
- [ ] basic social network app
- [ ] hosting
- [ ] sharing, feeds, messaging
