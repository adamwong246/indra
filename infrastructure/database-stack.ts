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
        }
      ]
    });
    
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
    
      this.bastionHost = new ec2.BastionHostLinux(this, "BastionHost", {
        vpc: this.vpc,
        instanceType: ec2.InstanceType.of(ec2.InstanceClass.T3, ec2.InstanceSize.MICRO),
        subnetSelection: {
          subnetType: ec2.SubnetType.PUBLIC,
        },
        securityGroup: this.bastionSecurityGroup,
      });

      // Allow bastion host to connect to the database
      this.database.connections.allowFrom(this.bastionHost, ec2.Port.tcp(5432), 'Allow bastion host to connect to database');
    
      // Add user data to install and configure SSH and SSM properly
      this.bastionHost.instance.addUserData(
        '#!/bin/bash',
        'sudo yum update -y',
        'sudo yum install -y openssh-server',
        // Install and start SSM agent
        'sudo yum install -y https://s3.amazonaws.com/ec2-downloads-windows/SSMAgent/latest/linux_amd64/amazon-ssm-agent.rpm',
        'sudo systemctl enable amazon-ssm-agent',
        'sudo systemctl start amazon-ssm-agent',
        // Configure SSH
        'sudo systemctl enable sshd',
        'sudo systemctl start sshd',
        'sudo sed -i "s/.*PasswordAuthentication.*/PasswordAuthentication no/" /etc/ssh/sshd_config',
        'sudo sed -i "s/.*PermitRootLogin.*/PermitRootLogin no/" /etc/ssh/sshd_config',
        'sudo sed -i "s/.*ListenAddress.*/ListenAddress 0.0.0.0/" /etc/ssh/sshd_config',
        'sudo systemctl restart sshd',
        'sudo systemctl status sshd',
        'sudo netstat -tlnp | grep sshd',
        'echo "SSH and SSM configuration completed"'
      );
      
      // Add SSM permissions to the bastion host instance role
      this.bastionHost.instance.role.addManagedPolicy(
        iam.ManagedPolicy.fromAwsManagedPolicyName('AmazonSSMManagedInstanceCore')
      );
    } else {
      // Ensure bastionHost is undefined for non-test environments
      this.bastionHost = undefined;
    }
  }
}
