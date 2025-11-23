import { Command } from 'commander';
import { config } from '../../config';
import { AuthService } from '../indra-cli-auth-service';

export function setupUserCommands(program: Command) {
  const userCommand = program.command('user')
    .description('User management operations (application level)');

  userCommand
    .command('delete <email>')
    .description('Delete a test user by email')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (email: string, options: { environment: string }) => {
      console.log(`🧹 Deleting user: ${email} from ${options.environment} environment\n`);
      try {
        const authService = new AuthService();
        await authService.deleteUserByEmail(email, config);
        console.log(`✅ Successfully deleted user ${email}`);
      } catch (error) {
        console.error(`❌ Failed to delete user: ${error}`);
        process.exit(1);
      }
    });
}
