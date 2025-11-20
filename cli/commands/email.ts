import { Command } from 'commander';
import { SESClient, GetIdentityVerificationAttributesCommand } from '@aws-sdk/client-ses';

export function setupEmailCommands(program: Command) {
  const emailCommand = program.command('email')
    .description('Email configuration operations');

  emailCommand
    .command('check-verification')
    .description('Check SES email verification status')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      console.log(`🔍 Checking SES verification status for ${options.environment} environment...\n`);
      
      try {
        const sesClient = new SESClient({});
        
        const developerEmail = 'adamwong246@gmail.com'; // Should match what's in the stack
        const command = new GetIdentityVerificationAttributesCommand({
          Identities: [developerEmail]
        });
        
        const response = await sesClient.send(command);
        const verificationAttributes = response.VerificationAttributes[developerEmail];
        
        if (verificationAttributes) {
          console.log(`📧 Email: ${developerEmail}`);
          console.log(`📊 Verification Status: ${verificationAttributes.VerificationStatus}`);
          
          if (verificationAttributes.VerificationStatus === 'Success') {
            console.log('✅ Email is verified and ready to receive emails');
          } else if (verificationAttributes.VerificationStatus === 'Pending') {
            console.log('⏳ Verification pending - check your email for verification link');
          } else {
            console.log('❌ Verification failed - check AWS Console for details');
          }
        } else {
          console.log('❌ Email identity not found in SES');
          console.log('💡 Deploy the test environment first: npm run deploy:test');
        }
      } catch (error) {
        console.error(`❌ Failed to check verification status: ${error}`);
      }
    });
}
