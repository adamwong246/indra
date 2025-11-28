import { Command } from 'commander';
import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';
import { EC2Client, DescribeInstancesCommand, DescribeInstanceStatusCommand } from '@aws-sdk/client-ec2';
import { SSMClient, DescribeInstanceInformationCommand } from '@aws-sdk/client-ssm';
import { IAMClient, ListAttachedRolePoliciesCommand, GetRoleCommand } from '@aws-sdk/client-iam';

export function setupSsmDiagnoseCommand(program: Command) {
  program
    .command('ssm-diagnose')
    .description('Diagnose SSM agent connectivity issues on bastion host')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      if (options.environment !== 'test') {
        console.log('❌ Bastion host is only available for test environment');
        return;
      }
      
      console.log('🔍 Diagnosing SSM agent connectivity...\n');
      
      try {
        // Get bastion host instance ID
        const cloudFormationClient = new CloudFormationClient({});
        
        const describeStacksCommand = new DescribeStacksCommand({
          StackName: 'IndraStackTest'
        });
        
        const response = await cloudFormationClient.send(describeStacksCommand);
        const stack = response.Stacks?.[0];
        
        // Find the bastion host instance ID from outputs
        const bastionHostIdOutput = stack?.Outputs?.find(output => 
          output.OutputKey === 'DatabaseStackBastionHostBastionHostId291C39FF'
        );
        
        if (!bastionHostIdOutput?.OutputValue) {
          throw new Error('Could not find bastion host instance ID');
        }
        
        const instanceId = bastionHostIdOutput.OutputValue;
        console.log(`📊 Instance ID: ${instanceId}`);
        
        // Check EC2 instance state
        console.log('\n🔍 Checking EC2 instance state...');
        const ec2Client = new EC2Client({});
        
        const describeInstancesCommand = new DescribeInstancesCommand({
          InstanceIds: [instanceId]
        });
        
        const instancesResponse = await ec2Client.send(describeInstancesCommand);
        const instance = instancesResponse.Reservations?.[0]?.Instances?.[0];
        
        if (!instance) {
          throw new Error('Could not find instance');
        }
        
        console.log(`   State: ${instance.State?.Name}`);
        console.log(`   Instance Type: ${instance.InstanceType}`);
        console.log(`   Launch Time: ${instance.LaunchTime}`);
        
        if (instance.State?.Name !== 'running') {
          console.log('   ❌ Instance is not running. SSM requires instance to be in running state.');
          return;
        }
        
        // Check instance status
        console.log('\n🔍 Checking instance status checks...');
        const describeInstanceStatusCommand = new DescribeInstanceStatusCommand({
          InstanceIds: [instanceId],
          IncludeAllInstances: true
        });
        
        const statusResponse = await ec2Client.send(describeInstanceStatusCommand);
        const instanceStatus = statusResponse.InstanceStatuses?.[0];
        
        if (instanceStatus) {
          console.log(`   Instance Status: ${instanceStatus.InstanceStatus?.Status || 'N/A'}`);
          console.log(`   System Status: ${instanceStatus.SystemStatus?.Status || 'N/A'}`);
          
          if (instanceStatus.InstanceStatus?.Status !== 'ok' || instanceStatus.SystemStatus?.Status !== 'ok') {
            console.log('   ⚠️ Instance status checks are not passing. This may affect SSM connectivity.');
          } else {
            console.log('   ✅ Instance status checks are passing');
          }
        }
        
        // Check SSM instance information
        console.log('\n🔍 Checking SSM agent status...');
        const ssmClient = new SSMClient({});
        
        try {
          const describeInstanceInfoCommand = new DescribeInstanceInformationCommand({});
          const ssmResponse = await ssmClient.send(describeInstanceInfoCommand);
          
          const ssmInstance = ssmResponse.InstanceInformationList?.find(
            info => info.InstanceId === instanceId
          );
          
          if (ssmInstance) {
            console.log(`   ✅ SSM agent is running and connected`);
            console.log(`   Agent Version: ${ssmInstance.AgentVersion}`);
            console.log(`   Ping Status: ${ssmInstance.PingStatus}`);
            console.log(`   Last Ping: ${ssmInstance.LastPingDateTime}`);
            console.log(`   Platform: ${ssmInstance.PlatformName} ${ssmInstance.PlatformVersion}`);
            
            if (ssmInstance.PingStatus !== 'Online') {
              console.log('   ⚠️ SSM agent is not online. This may indicate connectivity issues.');
            }
          } else {
            console.log('   ❌ Instance not found in SSM managed instances');
            console.log('   This means the SSM agent is not running or cannot connect to SSM service');
            console.log('\n🔍 Additional troubleshooting:');
            console.log('   • Check if the instance has internet access (outbound HTTPS to SSM endpoints)');
            console.log('   • Verify the IAM role has AmazonSSMManagedInstanceCore policy attached');
            console.log('   • Check instance system logs for SSM agent errors');
            console.log('   • The SSM agent may need more time to initialize (up to 5-10 minutes)');
            console.log('   • Ensure the instance is in a subnet with route to internet gateway');
          }
        } catch (ssmError: any) {
          console.log(`   ❌ Failed to check SSM instance information: ${ssmError.message}`);
          console.log('   💡 This could be due to:');
          console.log('      - Missing permissions to access SSM');
          console.log('      - Network connectivity issues');
          console.log('      - SSM service being unavailable in the region');
        }
        
        // Check IAM role permissions
        console.log('\n🔍 Checking IAM role permissions...');
        if (instance.IamInstanceProfile?.Arn) {
          const profileArn = instance.IamInstanceProfile.Arn;
          console.log(`   Instance Profile ARN: ${profileArn}`);
          
          // Get the instance profile to find the role
          try {
            const { IAMClient: IAMClient2, GetInstanceProfileCommand } = await import('@aws-sdk/client-iam');
            const iamClient2 = new IAMClient2({});
            
            // Extract instance profile name from ARN
            const profileName = profileArn.split('/').pop();
            if (profileName) {
              const getInstanceProfileCommand = new GetInstanceProfileCommand({
                InstanceProfileName: profileName
              });
              
              const instanceProfileResponse = await iamClient2.send(getInstanceProfileCommand);
              const role = instanceProfileResponse.InstanceProfile?.Roles?.[0];
              
              if (role) {
                console.log(`   IAM Role: ${role.RoleName}`);
                console.log(`   Role ARN: ${role.Arn}`);
                
                // List attached policies
                const iamClient = new IAMClient({});
                const listPoliciesCommand = new ListAttachedRolePoliciesCommand({
                  RoleName: role.RoleName!
                });
                
                const policiesResponse = await iamClient.send(listPoliciesCommand);
                
                console.log('   Attached Policies:');
                policiesResponse.AttachedPolicies?.forEach(policy => {
                  console.log(`     - ${policy.PolicyName}`);
                });
                
                // Check for required SSM policies
                const hasSSMPolicy = policiesResponse.AttachedPolicies?.some(policy => 
                  policy.PolicyName === 'AmazonSSMManagedInstanceCore'
                );
                
                if (hasSSMPolicy) {
                  console.log('   ✅ Required SSM policy is attached');
                } else {
                  console.log('   ❌ Required SSM policy (AmazonSSMManagedInstanceCore) is NOT attached');
                }
              } else {
                console.log('   ❌ No role found in instance profile');
              }
            } else {
              console.log('   ❌ Could not extract instance profile name from ARN');
            }
          } catch (profileError: any) {
            console.log(`   ⚠️ Could not get instance profile: ${profileError.message}`);
            console.log('   💡 The instance profile may still be initializing');
          }
        } else {
          console.log('   ❌ Instance does not have an IAM instance profile attached');
        }
        
        // Check network connectivity for SSM
        console.log('\n🔍 Checking network connectivity for SSM...');
        console.log('   SSM requires outbound HTTPS (port 443) access to:');
        console.log('     - ssm.[region].amazonaws.com');
        console.log('     - ec2messages.[region].amazonaws.com');
        console.log('     - ssmmessages.[region].amazonaws.com');
        
        // Get the region
        const region = await cloudFormationClient.config.region();
        console.log(`   Region: ${region}`);
        
        // Check instance system logs for SSM agent errors
        console.log('\n📋 Checking instance system logs for SSM agent errors...');
        try {
          const { EC2Client, GetConsoleOutputCommand } = await import('@aws-sdk/client-ec2');
          const ec2ClientForLogs = new EC2Client({});
          const logCommand = new GetConsoleOutputCommand({
            InstanceId: instanceId
          });
          const logResponse = await ec2ClientForLogs.send(logCommand);
          if (logResponse.Output) {
            const logs = Buffer.from(logResponse.Output, 'base64').toString();
            const ssmLogLines = logs.split('\n').filter(line => 
              line.toLowerCase().includes('ssm') || 
              line.toLowerCase().includes('amazon-ssm-agent')
            ).slice(-10);
            
            if (ssmLogLines.length > 0) {
              console.log('   Last 10 SSM-related log lines:');
              ssmLogLines.forEach(line => {
                console.log(`     ${line}`);
              });
            } else {
              console.log('   No SSM-related log lines found');
            }
          } else {
            console.log('   No system logs available yet');
          }
        } catch (logError: any) {
          console.log(`   ⚠️ Could not retrieve system logs: ${logError.message}`);
        }

        // Common troubleshooting steps
        console.log('\n💡 Troubleshooting Steps:');
        console.log('   1. Wait 5-10 minutes after instance launch for SSM agent to initialize');
        console.log('   2. Check if the instance has the AmazonSSMManagedInstanceCore policy');
        console.log('   3. Verify the instance is in a running state');
        console.log('   4. Check if the instance can reach the SSM endpoints (outbound 443)');
        console.log('   5. Ensure the SSM agent is installed and running on the instance');
        console.log('   6. Check instance system logs for SSM agent errors (see above)');
        console.log('   7. Try restarting the SSM agent: sudo systemctl restart amazon-ssm-agent');
        console.log('   8. The instance might need to be recreated if SSM agent cannot connect');
        
        console.log('\n🔄 To force recreate the bastion host:');
        console.log('   indra deploy test --force');
        
      } catch (error: any) {
        console.error(`❌ Failed to diagnose SSM connectivity: ${error.message}`);
        console.log('\n💡 Additional troubleshooting:');
        console.log('   - Check CloudWatch logs for the instance');
        console.log('   - Verify the instance subnet has internet access');
        console.log('   - Ensure Network ACLs allow outbound HTTPS traffic');
      }
    });
}
