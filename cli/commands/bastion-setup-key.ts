import { Command } from 'commander';
import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';

export function setupBastionSetupKeyCommand(program: Command) {
  program
    .command('bastion-setup-key')
    .description('Setup SSH key for bastion host access')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      if (options.environment !== 'test') {
        console.log('❌ Bastion host is only available for test environment');
        return;
      }
      
      console.log('🔑 Setting up SSH key for bastion host...\n');
      
      try {
        // Get bastion host IP
        const cloudFormationClient = new CloudFormationClient({});
        
        const describeStacksCommand = new DescribeStacksCommand({
          StackName: 'IndraStackTest'
        });
        
        const response = await cloudFormationClient.send(describeStacksCommand);
        const stack = response.Stacks?.[0];
        const bastionIpOutput = stack?.Outputs?.find(output => 
          output.OutputKey === 'BastionHostPublicIp' || 
          output.OutputKey === 'OutputsStackBastionHostPublicIp0DD39173'
        );
        
        if (!bastionIpOutput?.OutputValue) {
          throw new Error('Could not find bastion host IP');
        }
        
        const bastionIp = bastionIpOutput.OutputValue;
        
        console.log('📋 SSH Key Options:');
        console.log('1. Use existing key (~/.ssh/id_rsa)');
        console.log('2. Generate new key specifically for bastion host');
        console.log('3. Manual setup via AWS Console');
        console.log('\n💡 Recommended: Try option 1 first');
        
        console.log(`\n🔗 Test connection with existing key:`);
        console.log(`   ssh -i ~/.ssh/id_rsa ec2-user@${bastionIp}`);
        
        console.log(`\n🔗 If that fails, generate a new key:`);
        console.log(`   ssh-keygen -t rsa -b 4096 -f ~/.ssh/indra-bastion`);
        console.log(`   Then try: ssh -i ~/.ssh/indra-bastion ec2-user@${bastionIp}`);
        
        console.log(`\n🔗 Manual setup via AWS Console:`);
        console.log(`   1. Go to EC2 Console -> Key Pairs`);
        console.log(`   2. Import your public key or create a new key pair`);
        console.log(`   3. Associate the key pair with the bastion host instance`);
        
      } catch (error) {
        console.error(`❌ Failed to setup SSH key: ${error}`);
      }
    });
}
