import { Command } from 'commander';
import { EC2Client, DescribeSecurityGroupsCommand, DescribeInstancesCommand } from '@aws-sdk/client-ec2';
import { RDSClient, DescribeDBInstancesCommand } from '@aws-sdk/client-rds';
import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';
import { setupBastionSetupKeyCommand } from './bastion-setup-key';
import { setupBastionDiagnoseCommand } from './bastion-diagnose';
import { setupSecurityGroupInfoCommand } from './security-group-info';
import { setupBastionInfoCommand } from './bastion-info';
import { setupDiagnoseCommand } from './diagnose';
import { setupSsmDiagnoseCommand } from './ssm-diagnose';

export function setupNetworkCommands(program: Command) {
  const networkCommand = program.command('network')
    .description('Network configuration information (read-only)');
  
  setupBastionSetupKeyCommand(networkCommand);
  setupBastionDiagnoseCommand(networkCommand);
  setupSecurityGroupInfoCommand(networkCommand);
  setupBastionInfoCommand(networkCommand);
  setupDiagnoseCommand(networkCommand);
  setupSsmDiagnoseCommand(networkCommand);

  networkCommand
    .command('my-ip')
    .description('Show your current public IP address')
    .action(async () => {
      console.log('🌐 Getting your public IP address...\n');
      
      try {
        const response = await fetch('https://api.ipify.org?format=json');
        const data = await response.json();
        const currentIp = data.ip;
        console.log(`✅ Your public IP address is: ${currentIp}`);
        console.log('\n💡 The database security group is configured to allow connections from anywhere (0.0.0.0/0)');
        console.log('   No manual security group updates are needed');
        console.log('\n🔧 To modify security groups, update the CloudFormation template:');
        console.log('   infrastructure/database-stack.ts');
        console.log('   Then redeploy: indra deploy test');
      } catch (error) {
        console.error('❌ Failed to get public IP address:', error);
      }
    });


}
