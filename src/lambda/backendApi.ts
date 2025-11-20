import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import { Kysely, PostgresDialect, Generated, sql } from 'kysely';
import { Pool } from 'pg';
import { SecretsManager } from '@aws-sdk/client-secrets-manager';

interface DatabaseSecret {
  username: string;
  password: string;
  host: string;
  port: number;
  dbname: string;
}

// Define database schema
interface Database {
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

let db: Kysely<Database> | null = null;

async function getDatabase(): Promise<Kysely<Database>> {
  if (db) {
    return db;
  }

  const secretsManager = new SecretsManager({});
  const secretArn = process.env.DATABASE_SECRET_ARN;
  
  if (!secretArn) {
    throw new Error('DATABASE_SECRET_ARN environment variable is not set');
  }

  const secret = await secretsManager.getSecretValue({ SecretId: secretArn });
  const secretValue = secret.SecretString;
  
  if (!secretValue) {
    throw new Error('Failed to retrieve database secret');
  }

  const dbSecret: DatabaseSecret = JSON.parse(secretValue);
  
  const dialect = new PostgresDialect({
    pool: new Pool({
      host: dbSecret.host,
      port: dbSecret.port,
      database: process.env.DATABASE_NAME || 'indra',
      user: dbSecret.username,
      password: dbSecret.password,
      ssl: {
        rejectUnauthorized: false
      },
      max: 10,
    })
  });

  db = new Kysely<Database>({
    dialect,
  });

  return db;
}

export const handler = async (event: APIGatewayProxyEvent, context: Context): Promise<APIGatewayProxyResult> => {
  console.log('Backend API Event:', JSON.stringify(event, null, 2));
  
  try {
    const db = await getDatabase();
    
    // Handle different HTTP methods and routes
    const { httpMethod, path } = event;
    
    // Simple health check
    if (path === '/health' && httpMethod === 'GET') {
      await db.selectFrom('users').select('id').limit(1).execute();
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
        body: JSON.stringify({ status: 'healthy', timestamp: new Date().toISOString() }),
      };
    }
    
    // Example: Get users with posts count
    if (path === '/users' && httpMethod === 'GET') {
      const users = await db
        .selectFrom('users')
        .leftJoin('posts', 'posts.user_id', 'users.id')
        .select([
          'users.id',
          'users.name',
          'users.email',
          'users.created_at',
          'users.updated_at',
          sql<number>`COUNT(posts.id)`.as('posts_count')
        ])
        .groupBy(['users.id', 'users.name', 'users.email', 'users.created_at', 'users.updated_at'])
        .limit(10)
        .execute();
      
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
        body: JSON.stringify({ users }),
      };
    }
    
    // Example: Create user with validation
    if (path === '/users' && httpMethod === 'POST') {
      if (!event.body) {
        return {
          statusCode: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
          body: JSON.stringify({ error: 'Request body is required' }),
        };
      }
      
      const { name, email } = JSON.parse(event.body);
      
      // Check if user already exists
      const existingUser = await db
        .selectFrom('users')
        .select('id')
        .where('email', '=', email)
        .executeTakeFirst();
      
      if (existingUser) {
        return {
          statusCode: 409,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
          body: JSON.stringify({ error: 'User with this email already exists' }),
        };
      }
      
      const user = await db
        .insertInto('users')
        .values({
          name,
          email,
          created_at: new Date(),
          updated_at: new Date(),
        })
        .returningAll()
        .executeTakeFirst();
      
      return {
        statusCode: 201,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
        body: JSON.stringify({ user }),
      };
    }
    
    // Handle OPTIONS request for CORS preflight
    if (httpMethod === 'OPTIONS') {
      return {
        statusCode: 200,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Allow-Credentials': 'true',
        },
        body: '',
      };
    }
    
    // Default response for unimplemented routes
    return {
      statusCode: 404,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({ 
        error: 'Route not found',
        path,
        method: httpMethod 
      }),
    };
    
  } catch (error) {
    console.error('Backend API Error:', error);
    
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({ 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
    };
  } finally {
    // Close database connection if it exists
    if (db) {
      await db.destroy();
      db = null;
    }
  }
};
