import { Command } from 'commander';
import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';

export function setupBastionInfoCommand(program: Command) {
  program
    .command('bastion-info')
    .description('Show bastion host information for database access')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      console.log(`🛡️  Bastion Host Information for ${options.environment} environment\n`);
      
      if (options.environment !== 'test') {
        console.log('❌ Bastion host is only available for test environment');
        return;
      }
      
      try {
        const cloudFormationClient = new CloudFormationClient({});
        
        const describeStacksCommand = new DescribeStacksCommand({
          StackName: 'IndraStackTest'
        });
        
        const response = await cloudFormationClient.send(describeStacksCommand);
        const stack = response.Stacks?.[0];
        
        if (!stack) {
          throw new Error('Could not find IndraStackTest');
        }
        
        // Look for the bastion host outputs with the correct names
        const bastionIpOutput = stack.Outputs?.find(output => 
          output.OutputKey === 'BastionHostPublicIp' || 
          output.OutputKey === 'OutputsStackBastionHostPublicIp0DD39173'
        );
        const connectionCommandOutput = stack.Outputs?.find(output => 
          output.OutputKey === 'BastionHostConnectionCommand' || 
          output.OutputKey === 'OutputsStackBastionHostConnectionCommand244D45DF'
        );
        
        if (bastionIpOutput?.OutputValue) {
          console.log('📊 Bastion Host Information:');
          console.log(`   Public IP: ${bastionIpOutput.OutputValue}`);
          
          if (connectionCommandOutput?.OutputValue) {
            console.log(`   SSH Command: ${connectionCommandOutput.OutputValue}`);
          } else {
            console.log(`   SSH Command: ssh -i "your-key.pem" ec2-user@${bastionIpOutput.OutputValue}`);
          }
          
          console.log('\n💡 Usage Instructions:');
          console.log('1. SSH into the bastion host using the command above');
          console.log('2. From the bastion host, you can connect to the database using:');
          console.log('   indra db connect -e test');
          console.log('   OR');
          console.log('   Use psql directly with database credentials');
          
          console.log('\n🔑 SSH Key Setup:');
          console.log('   The bastion host uses the default EC2 key pair behavior.');
          console.log('   Try using your existing SSH key:');
          console.log(`   ssh -i ~/.ssh/id_rsa ec2-user@${bastionIpOutput.OutputValue}`);
          console.log('\n   If that fails, you may need to:');
          console.log('   1. Generate a new key: ssh-keygen -t rsa -b 4096 -f ~/.ssh/indra-bastion');
          console.log('   2. Add the public key to the bastion host manually via AWS Console');
          console.log('   3. Or update the infrastructure code to specify a key pair');
        } else {
          console.log('❌ Bastion host not found in CloudFormation outputs');
          console.log('This could mean:');
          console.log('   • The bastion host is still being created');
          console.log('   • The stack deployment is incomplete');
          console.log('   • The bastion host was not created due to an error');
          console.log('\n💡 Try redeploying the test environment:');
          console.log('   indra deploy test');
        }
        
      } catch (error) {
        console.error(`❌ Failed to get bastion host info: ${error}`);
        console.log('💡 Make sure:');
        console.log('   • The test environment is deployed: indra deploy test');
        console.log('   • You have AWS credentials configured');
        console.log('   • You are in the correct AWS region (us-east-1)');
      }
    });
}
