import { Command } from 'commander';
import { RDSClient, DescribeDBInstancesCommand } from '@aws-sdk/client-rds';
import { EC2Client, DescribeSecurityGroupsCommand } from '@aws-sdk/client-ec2';

export function setupSecurityGroupInfoCommand(program: Command) {
  program
    .command('security-group-info')
    .description('Show database security group information')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      console.log(`🔒 Database security group information for ${options.environment} environment...\n`);
      
      try {
        // Get RDS endpoint by listing all instances and finding ours
        const rdsClient = new RDSClient({});
        const describeCommand = new DescribeDBInstancesCommand({});
        
        const dbResponse = await rdsClient.send(describeCommand);
        const dbInstances = dbResponse.DBInstances || [];
        
        // Find our database instance by looking for indra in the identifier
        const dbInstance = dbInstances.find(instance => 
          instance.DBInstanceIdentifier?.toLowerCase().includes('indra') &&
          instance.DBInstanceIdentifier?.toLowerCase().includes(options.environment)
        );
        
        if (!dbInstance) {
          console.log('Available RDS instances:');
          dbInstances.forEach(instance => {
            console.log(`  - ${instance.DBInstanceIdentifier} (${instance.DBInstanceStatus})`);
          });
          throw new Error(`Could not find Indra database instance for ${options.environment} environment`);
        }
        
        if (!dbInstance?.VpcSecurityGroups?.[0]?.VpcSecurityGroupId) {
          throw new Error('Could not find database security group');
        }
        
        const securityGroupId = dbInstance.VpcSecurityGroups[0].VpcSecurityGroupId;
        
        // Get security group details
        const ec2Client = new EC2Client({});
        const sgCommand = new DescribeSecurityGroupsCommand({
          GroupIds: [securityGroupId]
        });
        
        const sgResponse = await ec2Client.send(sgCommand);
        const securityGroup = sgResponse.SecurityGroups?.[0];
        
        if (securityGroup) {
          console.log(`📊 Security Group: ${securityGroup.GroupId} (${securityGroup.GroupName})`);
          console.log(`   Description: ${securityGroup.Description}`);
          console.log(`   VPC: ${securityGroup.VpcId}`);
          
          console.log('\n📡 Ingress Rules:');
          securityGroup.IpPermissions?.forEach(perm => {
            if (perm.IpProtocol === 'tcp' && perm.FromPort === 5432 && perm.ToPort === 5432) {
              perm.IpRanges?.forEach(range => {
                console.log(`   - ${range.CidrIp}${range.Description ? ` (${range.Description})` : ''}`);
              });
            }
          });
          
          if (!securityGroup.IpPermissions?.some(perm => 
            perm.IpProtocol === 'tcp' && 
            perm.FromPort === 5432 && 
            perm.ToPort === 5432
          )) {
            console.log('   No PostgreSQL (port 5432) rules found');
          }
        }
        
        console.log('\n🔧 To modify security groups:');
        console.log('   Update infrastructure/database-stack.ts');
        console.log('   Then redeploy: indra deploy test');
      } catch (error) {
        console.error(`❌ Failed to get security group info: ${error}`);
      }
    });
}
