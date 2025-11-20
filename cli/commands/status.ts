import { Command } from 'commander';
import { config } from '../../config';

export function setupStatusCommands(program: Command) {
  program
    .command('status')
    .description('Show project status and health')
    .action(async () => {
      console.log('📊 Indra Project Status\n');
      
      // Check if we can connect to the test API
      const testApiUrl = config.environments.test.apiUrl;
      if (testApiUrl) {
        try {
          const response = await fetch(`${testApiUrl}health`).catch(() => null);
          if (response && response.ok) {
            console.log('✅ Test API: Online');
          } else {
            console.log('❌ Test API: Offline or health endpoint not available');
          }
        } catch {
          console.log('❌ Test API: Connection failed');
        }
      } else {
        console.log('❌ Test API: Not configured');
      }
      
      console.log('\n👤 Test Users:');
      console.log('  Password for all test users: TestPassword123!');
      console.log('  Email pattern: TIMESTAMP-ADJECTIVE-NOUN-VERB-ADVERB@test.indra.com');
      
      console.log('\n💡 Quick Commands:');
      console.log('  indra auth create-test-user    - Create a new test user');
      console.log('  indra auth list-test-users     - List test user examples');
      console.log('  indra auth login               - Login and get token');
      console.log('  indra user delete              - Delete a test user');
      console.log('  indra usage record             - Record usage for a user');
      console.log('  indra usage get                - Get user usage and billing');
      console.log('  indra cost process             - Trigger cost processing');
      console.log('  indra logs api -e test -f      - Follow API logs in real-time');
      console.log('  indra logs api:test            - View test API log groups');
      console.log('  indra logs search "error"      - Search for errors in logs');
      console.log('  indra logs list-groups         - List available log groups');
      console.log('  indra aws login                - Setup AWS SSO');
    });
}
