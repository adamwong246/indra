import { Command } from 'commander';
import { EC2Client, AuthorizeSecurityGroupIngressCommand } from '@aws-sdk/client-ec2';
import { RDSClient, DescribeDBInstancesCommand, ModifyDBInstanceCommand } from '@aws-sdk/client-rds';

export function setupNetworkCommands(program: Command) {
  program
    .command('my-ip')
    .description('Show your current public IP address for security group configuration')
    .option('--update-sg', 'Automatically update the RDS security group with your current IP')
    .option('--make-db-public', 'Ensure the RDS database is publicly accessible (requires redeploy)')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { updateSg?: boolean; makeDbPublic?: boolean; environment: string }) => {
      console.log('🌐 Getting your public IP address...\n');
      
      try {
        const response = await fetch('https://api.ipify.org?format=json');
        const data = await response.json();
        const currentIp = data.ip;
        console.log(`✅ Your public IP address is: ${currentIp}`);
        
        if (options.updateSg) {
          console.log('\n🔄 Updating RDS security group...');
          
          try {
            const ec2Client = new EC2Client({});
            
            // First, find the RDS security group
            const dbIdentifier = `indrastack${options.environment === 'test' ? 'test' : 'prod'}-databaseb269d8bb-qbf1oxdzz3af`;
            const rdsClient = new RDSClient({});
            
            const dbCommand = new DescribeDBInstancesCommand({
              DBInstanceIdentifier: dbIdentifier
            });
            
            const dbResponse = await rdsClient.send(dbCommand);
            const dbInstance = dbResponse.DBInstances?.[0];
            
            if (!dbInstance || !dbInstance.VpcSecurityGroups?.[0]) {
              throw new Error('Could not find RDS instance or security group');
            }
            
            const securityGroupId = dbInstance.VpcSecurityGroups[0].VpcSecurityGroupId!;
            
            // Add ingress rule
            const sgCommand = new AuthorizeSecurityGroupIngressCommand({
              GroupId: securityGroupId,
              IpPermissions: [
                {
                  IpProtocol: 'tcp',
                  FromPort: 5432,
                  ToPort: 5432,
                  IpRanges: [
                    {
                      CidrIp: `${currentIp}/32`,
                      Description: 'Temporary access for development'
                    }
                  ]
                }
              ]
            });
            
            await ec2Client.send(sgCommand);
            console.log(`✅ Added ${currentIp}/32 to security group ${securityGroupId}`);
            console.log('💡 This rule will allow PostgreSQL connections from your current IP');
            
          } catch (error) {
            console.error('❌ Failed to update security group:', error);
            console.log('💡 You may need to manually add the rule through AWS Console');
          }
        } else {
          console.log('\n💡 To allow database access from your current location:');
          console.log('   Add this IP to the RDS security group inbound rules on port 5432');
          console.log(`   CIDR: ${currentIp}/32`);
          console.log('\n   Or run: yarn cli my-ip --update-sg -e test');
        }
        
        if (options.makeDbPublic) {
          console.log('\n🔄 Checking if database is publicly accessible...');
          
          try {
            const rdsClient = new RDSClient({});
            
            const dbIdentifier = `indrastack${options.environment === 'test' ? 'test' : 'prod'}-databaseb269d8bb-qbf1oxdzz3af`;
            
            const describeCommand = new DescribeDBInstancesCommand({
              DBInstanceIdentifier: dbIdentifier
            });
            
            const response = await rdsClient.send(describeCommand);
            const dbInstance = response.DBInstances?.[0];
            
            if (dbInstance) {
              if (!dbInstance.PubliclyAccessible) {
                console.log('🔄 Making database publicly accessible...');
                
                const modifyCommand = new ModifyDBInstanceCommand({
                  DBInstanceIdentifier: dbIdentifier,
                  PubliclyAccessible: true,
                  ApplyImmediately: true
                });
                
                await rdsClient.send(modifyCommand);
                console.log('✅ Database is now being updated to be publicly accessible');
                console.log('💡 This may take a few minutes to complete');
              } else {
                console.log('✅ Database is already publicly accessible');
              }
            }
          } catch (error) {
            console.error('❌ Failed to update database public accessibility:', error);
            console.log('💡 You may need to redeploy the stack: npm run deploy:test');
          }
        }
      } catch (error) {
        console.error('❌ Failed to get public IP address:', error);
      }
    });
}
