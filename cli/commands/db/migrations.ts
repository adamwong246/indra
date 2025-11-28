import { Command } from 'commander';
import { setupDatabaseEnvironment } from './setupDatabaseEnvironment';

const { initDatabase, handleMigrationCommand } = await import('../../../src/scripts/initDatabase');

export default (dbCommand: Command) => {

    dbCommand
    .command('migrations')
    .description('Show migration history with status and errors')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      console.log(`📊 Migration history for ${options.environment} environment...\n`);
      
      setupDatabaseEnvironment(options.environment);
      
      try {
        // const { handleMigrationCommand } = await import('../../../../src/scripts/initDatabase');
        
        // Add a timeout to prevent hanging
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Operation timed out after 30 seconds')), 30000);
        });
        
        await Promise.race([
          handleMigrationCommand('history'),
          timeoutPromise
        ]);
      } catch (error) {
        console.error(`❌ Failed to fetch migration history: ${error}`);
        process.exit(1);
      }
    });
  
    dbCommand
      .command('migrate')
      .description('Run all pending database migrations')
      .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
      .action(async (options: { environment: string }) => {
        console.log(`🔄 Running database migrations for ${options.environment} environment...\n`);
        
        setupDatabaseEnvironment(options.environment);
        
        try {
          // Import and run the migration
          
          await initDatabase();
          console.log('✅ Database migrations completed successfully');
        } catch (error) {
          console.error(`❌ Database migration failed: ${error}`);
          process.exit(1);
        }
      });
  
    dbCommand
      .command('up [targetId]')
      .description('Run migrations up to a specific migration ID')
      .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
      .action(async (targetId: string | undefined, options: { environment: string }) => {
        console.log(`🔼 Running migrations UP for ${options.environment} environment...\n`);
        
        setupDatabaseEnvironment(options.environment);
        
        try {
          // const { handleMigrationCommand } = await import('../../../../src/scripts/initDatabase');
          const parsedTargetId = targetId ? parseInt(targetId) : undefined;
          await handleMigrationCommand('up', parsedTargetId);
          console.log('✅ Migrations UP completed successfully');
        } catch (error) {
          console.error(`❌ Migrations UP failed: ${error}`);
          process.exit(1);
        }
      });
  
    dbCommand
      .command('down [targetId]')
      .description('Rollback migrations down to a specific migration ID')
      .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
      .action(async (targetId: string | undefined, options: { environment: string }) => {
        console.log(`🔽 Running migrations DOWN for ${options.environment} environment...\n`);
        
        setupDatabaseEnvironment(options.environment);
        
        try {
          // const { handleMigrationCommand } = await import('../../../../src/scripts/initDatabase');
          const parsedTargetId = targetId ? parseInt(targetId) : undefined;
          await handleMigrationCommand('down', parsedTargetId);
          console.log('✅ Migrations DOWN completed successfully');
        } catch (error) {
          console.error(`❌ Migrations DOWN failed: ${error}`);
          process.exit(1);
        }
      });
}