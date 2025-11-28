import * as cdk from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as rds from "aws-cdk-lib/aws-rds";
import * as iam from "aws-cdk-lib/aws-iam";
import { Construct } from "constructs";

export interface DatabaseStackProps extends cdk.StackProps {
  environment: "prod" | "test";
}

export class DatabaseStack extends Construct {
  public readonly vpc: ec2.Vpc;
  public readonly database: rds.DatabaseInstance;
  public readonly databaseSecurityGroup: ec2.SecurityGroup;
  public readonly bastionHost?: ec2.BastionHostLinux;
  public readonly bastionSecurityGroup?: ec2.SecurityGroup;
  public readonly databaseSecretArn: string;
  public readonly databaseEndpoint: string;

  constructor(scope: Construct, id: string, props: DatabaseStackProps) {
    super(scope, id);

    // RDS PostgreSQL Database - Create VPC with only public subnets
    this.vpc = new ec2.Vpc(this, "Vpc", {
      maxAzs: 2,
      natGateways: 0,
      subnetConfiguration: [
        {
          name: 'Public',
          subnetType: ec2.SubnetType.PUBLIC,
          cidrMask: 24,
          mapPublicIpOnLaunch: true, // Ensure instances get public IPs
        }
      ],
    });

    // Debug: Print VPC information
    console.log(`VPC ID: ${this.vpc.vpcId}`);
    console.log(`Internet Gateway ID: ${this.vpc.internetGatewayId}`);
    console.log(`Number of public subnets: ${this.vpc.publicSubnets.length}`);
    this.vpc.publicSubnets.forEach((subnet, index) => {
      console.log(`Public subnet ${index}: ${subnet.subnetId} in ${subnet.availabilityZone}`);
    });
    
    // Use the default Network ACL for the VPC and ensure it allows all traffic
    // The default Network ACL already allows all inbound and outbound traffic
    // We just need to make sure our subnets are using it
    
    // For new VPCs, the default Network ACL should already allow all traffic
    // Let's add explicit rules to ensure SSH is allowed if needed
    // Get the default Network ACL
    const defaultNetworkAcl = this.vpc.node.children.find(child => 
      child instanceof ec2.CfnNetworkAcl && (child as any).isDefault
    ) as ec2.CfnNetworkAcl;
    
    if (defaultNetworkAcl) {
      // Add explicit SSH inbound rule (rule number 200)
      new ec2.CfnNetworkAclEntry(this, "SSHInbound", {
        networkAclId: defaultNetworkAcl.ref,
        ruleNumber: 200,
        protocol: 6, // TCP
        ruleAction: 'allow',
        cidrBlock: '0.0.0.0/0',
        portRange: {
          from: 22,
          to: 22
        },
        egress: false
      });
      
      // Add explicit SSH outbound rule for responses (rule number 200)
      new ec2.CfnNetworkAclEntry(this, "SSHOutbound", {
        networkAclId: defaultNetworkAcl.ref,
        ruleNumber: 200,
        protocol: 6, // TCP
        ruleAction: 'allow',
        cidrBlock: '0.0.0.0/0',
        portRange: {
          from: 1024,
          to: 65535
        },
        egress: true
      });
    }
    
    // Create a security group that allows PostgreSQL access from anywhere
    this.databaseSecurityGroup = new ec2.SecurityGroup(this, "DatabaseSecurityGroup", {
      vpc: this.vpc,
      description: `Security group for Indra ${props.environment} database`,
      allowAllOutbound: true,
    });
    
    // Allow PostgreSQL connections from any IP address
    this.databaseSecurityGroup.addIngressRule(
      ec2.Peer.anyIpv4(),
      ec2.Port.tcp(5432),
      'Allow PostgreSQL access from anywhere'
    );
    
    this.database = new rds.DatabaseInstance(this, "Database", {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.VER_15,
      }),
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T3, ec2.InstanceSize.MICRO),
      vpc: this.vpc,
      vpcSubnets: {
        subnetType: ec2.SubnetType.PUBLIC,
      },
      securityGroups: [this.databaseSecurityGroup],
      publiclyAccessible: true,
      databaseName: `indra_${props.environment === 'test' ? 'test' : 'prod'}`,
      credentials: rds.Credentials.fromGeneratedSecret('indra_admin'),
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    
    // Store the database secret ARN
    this.databaseSecretArn = this.database.secret?.secretArn || '';
    
    // Store the database endpoint
    this.databaseEndpoint = this.database.dbInstanceEndpointAddress;

    // Create bastion host for test environment only
    if (props.environment === 'test') {
      // Create a dedicated security group for the bastion host
      this.bastionSecurityGroup = new ec2.SecurityGroup(this, "BastionSecurityGroup", {
        vpc: this.vpc,
        description: `Security group for Indra ${props.environment} bastion host`,
        allowAllOutbound: true,
      });

      // Allow SSH access to bastion host from anywhere
      this.bastionSecurityGroup.addIngressRule(
        ec2.Peer.anyIpv4(),
        ec2.Port.tcp(22),
        'Allow SSH access to bastion host from anywhere'
      );
      
      // Also allow SSH from IPv6 addresses
      this.bastionSecurityGroup.addIngressRule(
        ec2.Peer.anyIpv6(),
        ec2.Port.tcp(22),
        'Allow SSH access to bastion host from anywhere (IPv6)'
      );

      // Also allow ICMP (ping) for connectivity testing
      this.bastionSecurityGroup.addIngressRule(
        ec2.Peer.anyIpv4(),
        ec2.Port.allIcmp(),
        'Allow ICMP (ping) for connectivity testing'
      );
    
      // Create a custom role for the bastion host with a simpler name
      const bastionRole = new iam.Role(this, 'BastionRole', {
        roleName: `IndraBastionRole-${props.environment}`.substring(0, 64),
        assumedBy: new iam.ServicePrincipal('ec2.amazonaws.com'),
        description: `Role for Indra ${props.environment} bastion host`,
      });
      
      // Add SSM permissions using the managed policy
      bastionRole.addManagedPolicy(
        iam.ManagedPolicy.fromAwsManagedPolicyName('AmazonSSMManagedInstanceCore')
      );
      
      // Add CloudWatch agent permissions for logging
      bastionRole.addManagedPolicy(
        iam.ManagedPolicy.fromAwsManagedPolicyName('CloudWatchAgentServerPolicy')
      );

      // Create the bastion host
      this.bastionHost = new ec2.BastionHostLinux(this, "BastionHost", {
        vpc: this.vpc,
        instanceType: ec2.InstanceType.of(ec2.InstanceClass.T3, ec2.InstanceSize.MICRO),
        subnetSelection: {
          subnetType: ec2.SubnetType.PUBLIC,
        },
        securityGroup: this.bastionSecurityGroup,
        instanceName: `IndraBastion-${props.environment}`,
        machineImage: new ec2.AmazonLinuxImage({
          generation: ec2.AmazonLinuxGeneration.AMAZON_LINUX_2,
        }),
      });

      // Attach the IAM role to the bastion host instance
      // We need to access the underlying CfnInstance to set the IAM instance profile
      const cfnInstance = this.bastionHost.instance.node.defaultChild as ec2.CfnInstance;
      
      // Create an instance profile for the role
      const instanceProfile = new iam.CfnInstanceProfile(this, 'BastionInstanceProfile', {
        roles: [bastionRole.roleName],
        instanceProfileName: `IndraBastionProfile-${props.environment}`.substring(0, 64),
      });
      
      // Set the IAM instance profile on the EC2 instance
      cfnInstance.iamInstanceProfile = instanceProfile.ref;

      // Debug: Print subnet information
      const publicSubnets = this.vpc.publicSubnets;
      console.log(`Number of public subnets: ${publicSubnets.length}`);
      publicSubnets.forEach((subnet, index) => {
        console.log(`Public subnet ${index}: ${subnet.subnetId}`);
        console.log(`  Availability Zone: ${subnet.availabilityZone}`);
        console.log(`  Route Table: ${subnet.routeTable.routeTableId}`);
      });
      
      // The bastion host in a public subnet should automatically get a public IP
      // Let's not override any properties to avoid validation errors
      // The instance should get a public IP by default in a public subnet

      // Add dependency to ensure security group and IAM resources are created before bastion host
      this.bastionHost.node.addDependency(this.bastionSecurityGroup);
      this.bastionHost.node.addDependency(bastionRole);
      this.bastionHost.node.addDependency(instanceProfile);
      
      // Add dependency on Network ACL if we're using the default one
      if (defaultNetworkAcl) {
        this.bastionHost.node.addDependency(defaultNetworkAcl);
      }

      // Allow bastion host to connect to the database
      this.database.connections.allowFrom(this.bastionHost, ec2.Port.tcp(5432), 'Allow bastion host to connect to database');

      // Enhanced user data script to ensure SSM agent works reliably
      this.bastionHost.instance.addUserData(
        '#!/bin/bash',
        'set -x',  // Enable debugging
        'sudo yum update -y -q',
        'sudo yum install -y openssh-server',
        // Configure SSH
        'sudo sed -i "s/^#\\?PasswordAuthentication.*/PasswordAuthentication no/" /etc/ssh/sshd_config',
        'sudo sed -i "s/^#\\?PermitRootLogin.*/PermitRootLogin no/" /etc/ssh/sshd_config',
        'sudo sed -i "s/^#\\?PubkeyAuthentication.*/PubkeyAuthentication yes/" /etc/ssh/sshd_config',
        'sudo systemctl enable sshd',
        'sudo systemctl start sshd',
        // Create .ssh directory
        'sudo mkdir -p /home/ec2-user/.ssh',
        'sudo chmod 700 /home/ec2-user/.ssh',
        'sudo chown ec2-user:ec2-user /home/ec2-user/.ssh',
        // Install and configure SSM agent - Amazon Linux 2 should have it pre-installed
        // But let's ensure it's properly installed and running
        'sudo yum install -y https://s3.amazonaws.com/ec2-downloads-windows/SSMAgent/latest/linux_amd64/amazon-ssm-agent.rpm',
        // Stop any existing SSM agent
        'sudo systemctl stop amazon-ssm-agent 2>/dev/null || true',
        'sleep 2',
        // Clean up any existing registration
        'sudo rm -rf /var/lib/amazon/ssm/registration 2>/dev/null || true',
        // Start SSM agent - it should auto-register with the IAM role
        'sudo systemctl enable amazon-ssm-agent',
        'sudo systemctl start amazon-ssm-agent',
        'sleep 15', // Wait longer for registration
        // Debug info
        'echo "=== Checking IAM Role ==="',
        'curl -s http://169.254.169.254/latest/meta-data/iam/info && echo "✅ IAM Role found" || echo "❌ No IAM role"',
        'echo "=== Checking SSM Agent Status ==="',
        'sudo systemctl status amazon-ssm-agent --no-pager',
        'echo "=== Checking SSM Agent Process ==="',
        'sudo ps aux | grep amazon-ssm-agent | grep -v grep || echo "❌ SSM Agent process not found"',
        'echo "=== Checking SSM Agent Logs ==="',
        'sudo tail -30 /var/log/amazon/ssm/amazon-ssm-agent.log 2>/dev/null || echo "No SSM logs found"',
        'echo "=== Checking if instance is registered with SSM ==="',
        'sudo /opt/aws/amazon-ssm-agent/bin/amazon-ssm-agent -status 2>/dev/null && echo "✅ SSM Agent is registered" || echo "❌ SSM Agent not registered"',
        'echo "=== User Data Complete ==="'
      );
      
    } else {
      // Ensure bastionHost is undefined for non-test environments
      this.bastionHost = undefined;
    }
  }
}
