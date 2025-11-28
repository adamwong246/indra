import { Kysely, PostgresDialect, Generated, sql } from 'kysely';
import { Pool } from 'pg';
import { SecretsManager } from '@aws-sdk/client-secrets-manager';
import { fileURLToPath } from 'url';

// Define database schema
interface Database {
  migrations: {
    id: number;
    name: string;
    status: 'pending' | 'success' | 'failed';
    executed_at: Date;
    error_message?: string;
    duration_ms?: number;
  };
  users: {
    id: Generated<number>;
    name: string;
    email: string;
    created_at: Date;
    updated_at: Date;
  };
  posts: {
    id: Generated<number>;
    user_id: number;
    title: string;
    content: string | null;
    created_at: Date;
    updated_at: Date;
  };
}

interface DatabaseSecret {
  username: string;
  password: string;
  host: string;
  port: number;
  dbname: string;
}

// Enhanced Migration interface
interface Migration {
  id: number;
  name: string;
  up: (db: Kysely<Database>) => Promise<void>;
  down?: (db: Kysely<Database>) => Promise<void>;
}

// Define migrations in order using Kysely
const migrations: Migration[] = [
  {
    id: 1,
    name: 'create_migrations_table',
    up: async (db: Kysely<Database>) => {
      await db.schema
        .createTable('migrations')
        .addColumn('id', 'integer', col => col.primaryKey())
        .addColumn('name', 'varchar(255)', col => col.notNull())
        .addColumn('status', 'varchar(50)', col => col.notNull().defaultTo('pending'))
        .addColumn('executed_at', 'timestamp', col => col.defaultTo(sql`CURRENT_TIMESTAMP`))
        .addColumn('error_message', 'text')
        .addColumn('duration_ms', 'integer')
        .execute();
    },
    down: async (db: Kysely<Database>) => {
      await db.schema.dropTable('migrations').execute();
    }
  },
  {
    id: 2,
    name: 'create_users_table',
    up: async (db: Kysely<Database>) => {
      await db.schema
        .createTable('users')
        .addColumn('id', 'serial', col => col.primaryKey())
        .addColumn('name', 'varchar(255)', col => col.notNull())
        .addColumn('email', 'varchar(255)', col => col.notNull().unique())
        .addColumn('created_at', 'timestamp', col => col.defaultTo(sql`CURRENT_TIMESTAMP`))
        .addColumn('updated_at', 'timestamp', col => col.defaultTo(sql`CURRENT_TIMESTAMP`))
        .execute();
    },
    down: async (db: Kysely<Database>) => {
      await db.schema.dropTable('users').execute();
    }
  },
  {
    id: 3,
    name: 'create_posts_table',
    up: async (db: Kysely<Database>) => {
      await db.schema
        .createTable('posts')
        .addColumn('id', 'serial', col => col.primaryKey())
        .addColumn('user_id', 'integer', col => col.notNull())
        .addColumn('title', 'varchar(255)', col => col.notNull())
        .addColumn('content', 'text')
        .addColumn('created_at', 'timestamp', col => col.defaultTo(sql`CURRENT_TIMESTAMP`))
        .addColumn('updated_at', 'timestamp', col => col.defaultTo(sql`CURRENT_TIMESTAMP`))
        .addForeignKeyConstraint('posts_user_id_fk', ['user_id'], 'users', ['id'])
        .execute();
    },
    down: async (db: Kysely<Database>) => {
      await db.schema.dropTable('posts').execute();
    }
  }
];

async function getDatabase(): Promise<Kysely<Database>> {
  const secretsManager = new SecretsManager({});
  
  // Support SSH tunnel connection
  const useTunnel = process.env.USE_SSH_TUNNEL === 'true' || process.env.DATABASE_HOST === 'localhost';
  const tunnelHost = process.env.DATABASE_HOST || 'localhost';
  const tunnelPort = process.env.DATABASE_PORT ? parseInt(process.env.DATABASE_PORT) : 5433;
  
  // Try to get the secret ARN from environment variable
  let secretArn = process.env.DATABASE_SECRET_ARN;
  
  // If the secret ARN contains placeholders or is not set, try to find the actual secret
  if (!secretArn || secretArn.includes('??????')) {
    console.log('🔍 Searching for database secret...');
    
    // List secrets and find the one matching our pattern
    const listResponse = await secretsManager.listSecrets({});
    const secrets = listResponse.SecretList || [];
    
    console.log(`📋 Found ${secrets.length} total secrets`);
    
    // Look for secrets matching various patterns - be very flexible
    const matchingSecrets = secrets.filter(secret => {
      const name = secret.Name || '';
      // Check for different possible naming patterns
      // Include any secret that might be related to our stack
      return name.toLowerCase().includes('indra') || 
             name.toLowerCase().includes('database') ||
             name.toLowerCase().includes('db') ||
             name.toLowerCase().includes('postgres') ||
             name.toLowerCase().includes('stack') ||
             name.toLowerCase().includes('secret');
    });
    
    // If we still don't find any, just use all secrets and pick the most recent one
    // This is a fallback for when naming conventions don't match
    if (matchingSecrets.length === 0 && secrets.length > 0) {
      console.log('⚠️  No specifically matching secrets found, using all available secrets');
      matchingSecrets.push(...secrets);
    }
    
    // Also try to find secrets by checking their description or tags
    // Some secrets might not have obvious names
    if (matchingSecrets.length === 0) {
      console.log('🔍 Checking secret descriptions and tags...');
      for (const secret of secrets) {
        try {
          const secretDetails = await secretsManager.describeSecret({ SecretId: secret.ARN });
          const description = secretDetails.Description || '';
          if (description.toLowerCase().includes('database') || 
              description.toLowerCase().includes('postgres') ||
              description.toLowerCase().includes('rds')) {
            matchingSecrets.push(secret);
          }
        } catch (error) {
          // Skip secrets we can't describe
          continue;
        }
      }
    }
    
    console.log(`📋 Found ${matchingSecrets.length} matching secrets`);
    matchingSecrets.forEach(secret => {
      console.log(`  - ${secret.Name} (${secret.ARN})`);
    });
    
    if (matchingSecrets.length === 0) {
      console.log('Available secrets:');
      secrets.forEach(secret => {
        console.log(`  - ${secret.Name} (${secret.ARN})`);
      });
      throw new Error('No matching database secrets found. Please deploy the stack first.');
    }
    
    // Sort by creation date to get the most recent one
    matchingSecrets.sort((a, b) => {
      const aTime = a.CreatedDate?.getTime() || 0;
      const bTime = b.CreatedDate?.getTime() || 0;
      return bTime - aTime;
    });
    
    secretArn = matchingSecrets[0].ARN!;
    console.log(`✅ Found database secret: ${matchingSecrets[0].Name} (${secretArn})`);
  }

  const secret = await secretsManager.getSecretValue({ SecretId: secretArn });
  const secretValue = secret.SecretString;
  
  if (!secretValue) {
    throw new Error('Failed to retrieve database secret');
  }

  const dbSecret: DatabaseSecret = JSON.parse(secretValue);
  
  console.log(`🔗 Connecting to database: ${dbSecret.host}:${dbSecret.port}/${process.env.DATABASE_NAME || 'indra'}`);
  
  const dialect = new PostgresDialect({
    pool: new Pool({
      host: useTunnel ? tunnelHost : dbSecret.host,
      port: useTunnel ? tunnelPort : dbSecret.port,
      database: process.env.DATABASE_NAME || 'indra',
      user: dbSecret.username,
      password: dbSecret.password,
      ssl: useTunnel ? false : {
        rejectUnauthorized: false
      },
      max: 10,
      connectionTimeoutMillis: 30000, // 30 second timeout
      idleTimeoutMillis: 30000,
      // Add keep-alive settings
      keepAlive: true,
      // Add retry logic
      retryConnection: true,
    })
  });

  const db = new Kysely<Database>({
    dialect,
  });

  // Test the connection with a simple query first
  try {
    console.log('🔄 Testing database connection...');
    console.log(`   Host: ${dbSecret.host}`);
    console.log(`   Port: ${dbSecret.port}`);
    console.log(`   Database: ${process.env.DATABASE_NAME || 'indra'}`);
    console.log(`   Username: ${dbSecret.username}`);
    
    // First try a direct connection test
    const testPool = new Pool({
      host: dbSecret.host,
      port: dbSecret.port,
      database: process.env.DATABASE_NAME || 'indra',
      user: dbSecret.username,
      password: dbSecret.password,
      ssl: {
        rejectUnauthorized: false
      },
      connectionTimeoutMillis: 30000,
    });
    
    const client = await testPool.connect();
    try {
      const result = await client.query('SELECT 1 as test');
      console.log('✅ Database connection successful');
    } finally {
      client.release();
      await testPool.end();
    }
    
    // Now test with Kysely
    await db.selectNoFrom(sql`1`.as('one')).execute();
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    console.log('💡 Troubleshooting tips:');
    console.log('   • Check if the RDS instance is publicly accessible');
    console.log('   • Verify the security group allows inbound connections on port 5432');
    console.log('   • Check if your IP address is allowed to connect');
    console.log('   • Ensure the database credentials are correct');
    console.log('   • The RDS instance might be in a VPC that blocks external connections');
    console.log('   • Try connecting from within the VPC using a bastion host');
    
    // Try to get more specific error information
    if (error.code === 'ETIMEDOUT') {
      console.log('   • Connection timeout - the host may not be reachable from your network');
    } else if (error.code === 'ECONNREFUSED') {
      console.log('   • Connection refused - the port may be blocked or service not running');
    } else if (error.code === 'ENOTFOUND') {
      console.log('   • Host not found - DNS resolution failed');
    }
    
    await db.destroy();
    throw error;
  }

  return db;
}

async function migrateUp(db: Kysely<Database>, targetMigrationId?: number): Promise<void> {
  // Get current migration state
  const executedMigrations = await db
    .selectFrom('migrations')
    .select('id')
    .where('status', '=', 'success')
    .orderBy('id', 'asc')
    .execute();
  
  const executedMigrationIds = new Set(executedMigrations.map(row => row.id));
  
  // Execute pending migrations in order
  for (const migration of migrations) {
    if (targetMigrationId && migration.id > targetMigrationId) break;
    
    if (!executedMigrationIds.has(migration.id)) {
      console.log(`🔼 Running migration UP: ${migration.name} (ID: ${migration.id})`);
      const startTime = Date.now();
      
      try {
        await db.transaction().execute(async (trx) => {
          await migration.up(trx);
          
          await trx
            .insertInto('migrations')
            .values({
              id: migration.id,
              name: migration.name,
              status: 'success',
              executed_at: new Date(),
              duration_ms: Date.now() - startTime
            })
            .execute();
        });
        
        console.log(`✅ Migration ${migration.name} completed successfully`);
      } catch (error) {
        await db
          .insertInto('migrations')
          .values({
            id: migration.id,
            name: migration.name,
            status: 'failed',
            executed_at: new Date(),
            error_message: error instanceof Error ? error.message : String(error),
            duration_ms: Date.now() - startTime
          })
          .execute();
        
        console.error(`❌ Migration ${migration.name} failed:`, error);
        throw error;
      }
    }
  }
}

async function migrateDown(db: Kysely<Database>, targetMigrationId?: number): Promise<void> {
  // Get executed migrations in reverse order
  const executedMigrations = await db
    .selectFrom('migrations')
    .select(['id', 'name'])
    .where('status', '=', 'success')
    .orderBy('id', 'desc')
    .execute();
  
  for (const row of executedMigrations) {
    const migration = migrations.find(m => m.id === row.id);
    if (!migration) continue;
    
    // Skip if migration doesn't have a down function
    if (!migration.down) {
      console.log(`⚠️  Migration ${migration.name} (ID: ${migration.id}) has no down function, skipping`);
      continue;
    }
    
    if (targetMigrationId && row.id <= targetMigrationId) break;
    
    console.log(`🔽 Running migration DOWN: ${migration.name} (ID: ${migration.id})`);
    const startTime = Date.now();
    
    try {
      await db.transaction().execute(async (trx) => {
        await migration.down!(trx);
        await trx
          .deleteFrom('migrations')
          .where('id', '=', migration.id)
          .execute();
      });
      
      console.log(`✅ Migration ${migration.name} rolled back successfully`);
    } catch (error) {
      console.error(`❌ Migration ${migration.name} rollback failed:`, error);
      throw error;
    }
  }
}

async function showMigrationHistory(db: Kysely<Database>): Promise<void> {
  try {
    // First check if migrations table exists
    try {
      await db.selectFrom('migrations').select('id').limit(1).execute();
    } catch (error) {
      console.log('📊 No migrations table found - no migrations have been run yet');
      return;
    }

    const result = await db
      .selectFrom('migrations')
      .selectAll()
      .orderBy('executed_at', 'desc')
      .execute();
    
    if (result.length === 0) {
      console.log('📊 No migrations found in the history table');
      return;
    }
    
    console.log('\n📊 Migration History:');
    console.log('ID | Name | Status | Executed At | Duration (ms) | Error Message');
    console.log('---|------|--------|-------------|---------------|--------------');
    
    for (const row of result) {
      const errorMsg = row.error_message ? row.error_message.substring(0, 50) + '...' : '';
      console.log(
        `${row.id} | ${row.name} | ${row.status} | ${row.executed_at.toISOString()} | ${row.duration_ms || 'N/A'} | ${errorMsg}`
      );
    }
  } catch (error) {
    console.error('❌ Error fetching migration history:', error);
    throw error;
  }
}

async function initDatabase() {
  const db = await getDatabase();

  try {
    // Check if migrations table exists by trying to query it
    try {
      await db.selectFrom('migrations').select('id').limit(1).execute();
    } catch {
      // If the query fails, the table doesn't exist, so run the first migration manually
      console.log('Creating migrations table...');
      await migrations[0].up(db);
    }
    
    // Run all pending migrations
    await migrateUp(db);
    console.log('✅ All migrations completed successfully');
  } catch (error) {
    console.error('❌ Error running database migrations:', error);
    throw error;
  } finally {
    await db.destroy();
  }
}

// Enhanced CLI interface
async function handleMigrationCommand(command: string, targetId?: number) {
  const db = await getDatabase();
  
  try {
    switch (command) {
      case 'up':
        await migrateUp(db, targetId);
        break;
      case 'down':
        await migrateDown(db, targetId);
        break;
      case 'history':
        await showMigrationHistory(db);
        break;
      default:
        console.error('Unknown command. Use: up, down, or history');
    }
  } finally {
    await db.destroy();
  }
}

// Run if this file is executed directly
// import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const isMainModule = process.argv[1] === __filename;

if (isMainModule) {
  const command = process.argv[2];
  const targetId = process.argv[3] ? parseInt(process.argv[3]) : undefined;
  
  if (command) {
    handleMigrationCommand(command, targetId).catch(console.error);
  } else {
    initDatabase().catch(console.error);
  }
}

export { initDatabase, migrations, handleMigrationCommand, migrateUp, migrateDown, showMigrationHistory, getDatabase };
