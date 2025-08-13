import { Sequelize } from 'sequelize';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Check if MSSQL is available, otherwise fallback to SQLite
const useMSSQL = process.env.DB_SERVER && process.env.DB_NAME && process.env.DB_USER && process.env.DB_PASSWORD;
const useSQLite = process.env.SQLITE_ENABLED === 'true';

let sequelize;
let sqliteSequelize;

if (useMSSQL) {
  // MSSQL Configuration (Primary Database)
  const mssqlConfig = {
    server: process.env.DB_SERVER || 'localhost',
    database: process.env.DB_NAME || 'challenge_hub',
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'YourPassword123!',
    options: {
      encrypt: process.env.DB_ENCRYPT === 'true',
      trustServerCertificate: process.env.DB_TRUST_CERT === 'true',
      enableArithAbort: true,
      requestTimeout: 30000,
    },
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  };

  // Initialize Sequelize with MSSQL
  sequelize = new Sequelize(
    mssqlConfig.database,
    mssqlConfig.user,
    mssqlConfig.password,
    // {
    //   dialect: 'mssql',
    //   host: mssqlConfig.server,
    //   dialectOptions: {
    //     options: mssqlConfig.options
    //   },
    //   pool: mssqlConfig.pool,
    //   logging: process.env.SEQUELIZE_LOGGING === 'true' ? console.log : false,
    //   define: {
    //     timestamps: true,
    //     underscored: true,
    //   }
    // }
    {
      host: mssqlConfig.server,
      dialect: "mssql",
      dialectOptions: {
        options: {
          encrypt: true,
        },
      },
      logging: false,
    },
  );
} else {
  // Fallback to SQLite for development
  const dbPath = join(__dirname, '..', '..', 'database', 'challenge_hub.db');
  
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: dbPath,
    logging: process.env.SEQUELIZE_LOGGING === 'true' ? console.log : false,
    define: {
      timestamps: true,
      underscored: true,
    }
  });
}

// Initialize SQLite for temporary storage (always available)
if (useSQLite) {
  const sqlitePath = process.env.SQLITE_PATH || join(__dirname, '..', '..', 'database', 'temp_storage.db');
  
  sqliteSequelize = new Sequelize({
    dialect: 'sqlite',
    storage: sqlitePath,
    logging: false, // Disable logging for temp storage
    define: {
      timestamps: true,
      underscored: true,
    }
  });
}

// Database initialization function
export const initializeDatabase = async () => {
  try {
    // Test the primary connection
    await sequelize.authenticate();
    console.log(`✅ ${useMSSQL ? 'MSSQL' : 'SQLite'} Database connection established successfully`);
    
    // Initialize SQLite if enabled
    if (useSQLite && sqliteSequelize) {
      await sqliteSequelize.authenticate();
      console.log('✅ SQLite temporary storage initialized');
    }
    
    // Create tables if they don't exist
    await createTablesIfNotExist();
    console.log('✅ Database tables verified/created');
    
    return true;
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
};

// Create tables using raw SQL
const createTablesIfNotExist = async () => {
  try {
    if (useMSSQL) {
      // MSSQL syntax
      await sequelize.query(`
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' AND xtype='U')
        CREATE TABLE [CH].[Users] (
          [id]            INT            IDENTITY(1,1) NOT NULL,
          [username]      NVARCHAR(255)  NOT NULL,
          [display_name]  NVARCHAR(255)  NOT NULL,
          [role]          NVARCHAR(50)   NOT NULL DEFAULT 'Employee',
          [department]    NVARCHAR(255)  NULL,
          [points]        INT            NOT NULL DEFAULT 0,
          [created_at]    DATETIME2(3)   NOT NULL DEFAULT SYSUTCDATETIME(),
          [updated_at]    DATETIME2(3)   NOT NULL DEFAULT SYSUTCDATETIME(),
          CONSTRAINT [PK_Users] PRIMARY KEY CLUSTERED ([id] ASC),
          CONSTRAINT [UQ_Users_Username] UNIQUE ([username])
        )
      `);

      await sequelize.query(`
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Challenges' AND xtype='U')
        CREATE TABLE [CH].[Challenges] (
          [id]                INT            IDENTITY(1,1) NOT NULL,
          [title]             NVARCHAR(500)  NOT NULL,
          [description]       NVARCHAR(MAX)  NULL,
          [full_description]  NVARCHAR(MAX)  NULL,
          [expected_outcome]  NVARCHAR(MAX)  NULL,
          [tags]              NVARCHAR(MAX)  NULL,
          [points]            INT            NOT NULL DEFAULT 500,
          [penalty_points]    INT            NOT NULL DEFAULT 75,
          [deadline]          DATETIME2(3)   NULL,
          [attachments]       NVARCHAR(MAX)  NULL,
          [created_by]        NVARCHAR(255)  NOT NULL,
          [created_at]        DATETIME2(3)   NOT NULL DEFAULT SYSUTCDATETIME(),
          [updated_at]        DATETIME2(3)   NOT NULL DEFAULT SYSUTCDATETIME(),
          CONSTRAINT [PK_Challenges] PRIMARY KEY CLUSTERED ([id] ASC)
        )
      `);

      await sequelize.query(`
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='ChallengeAcceptances' AND xtype='U')
        CREATE TABLE [CH].[ChallengeAcceptances] (
          [id]            INT            IDENTITY(1,1) NOT NULL,
          [challenge_id]  INT            NOT NULL,
          [username]      NVARCHAR(255)  NOT NULL,
          [status]        NVARCHAR(50)   NOT NULL DEFAULT 'Accepted',
          [committed_date] DATETIME2(3)  NULL,
          [accepted_at]   DATETIME2(3)   NOT NULL DEFAULT SYSUTCDATETIME(),
          [updated_at]    DATETIME2(3)   NOT NULL DEFAULT SYSUTCDATETIME(),
          CONSTRAINT [PK_ChallengeAcceptances] PRIMARY KEY CLUSTERED ([id] ASC),
          CONSTRAINT [FK_ChallengeAcceptances_Challenges] FOREIGN KEY ([challenge_id]) REFERENCES [CH].[Challenges] ([id]) ON DELETE CASCADE
        )
      `);

      await sequelize.query(`
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Submissions' AND xtype='U')
        CREATE TABLE [CH].[Submissions] (
          [id]                INT            IDENTITY(1,1) NOT NULL,
          [challenge_id]      INT            NOT NULL,
          [username]          NVARCHAR(255)  NOT NULL,
          [short_description] NVARCHAR(500)  NULL,
          [description]       NVARCHAR(MAX)  NULL,
          [technologies]      NVARCHAR(MAX)  NULL,
          [source_code_url]   NVARCHAR(500)  NULL,
          [hosted_app_url]    NVARCHAR(500)  NULL,
          [submitted]         BIT            NOT NULL DEFAULT 0,
          [status]            NVARCHAR(50)   NOT NULL DEFAULT 'Submitted',
          [submitted_at]      DATETIME2(3)   NOT NULL DEFAULT SYSUTCDATETIME(),
          [updated_at]        DATETIME2(3)   NOT NULL DEFAULT SYSUTCDATETIME(),
          CONSTRAINT [PK_Submissions] PRIMARY KEY CLUSTERED ([id] ASC),
          CONSTRAINT [FK_Submissions_Challenges] FOREIGN KEY ([challenge_id]) REFERENCES [CH].[Challenges] ([id]) ON DELETE CASCADE
        )
      `);

      await sequelize.query(`
        IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='SubmissionReviews' AND xtype='U')
        CREATE TABLE [CH].[SubmissionReviews] (
          [id]              INT            IDENTITY(1,1) NOT NULL,
          [submission_id]   INT            NOT NULL,
          [reviewed_by]     NVARCHAR(255)  NOT NULL,
          [status]          NVARCHAR(50)   NOT NULL,
          [review_comment]  NVARCHAR(MAX)  NULL,
          [points_awarded]  INT            NOT NULL DEFAULT 0,
          [reviewed_at]     DATETIME2(3)   NOT NULL DEFAULT SYSUTCDATETIME(),
          CONSTRAINT [PK_SubmissionReviews] PRIMARY KEY CLUSTERED ([id] ASC),
          CONSTRAINT [FK_SubmissionReviews_Submissions] FOREIGN KEY ([submission_id]) REFERENCES [CH].[Submissions] ([id]) ON DELETE CASCADE
        )
      `);
    } else {
      // SQLite syntax
      await sequelize.query(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          display_name TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'Employee',
          department TEXT,
          points INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await sequelize.query(`
        CREATE TABLE IF NOT EXISTS challenges (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          description TEXT,
          full_description TEXT,
          expected_outcome TEXT,
          tags TEXT,
          points INTEGER DEFAULT 500,
          penalty_points INTEGER DEFAULT 75,
          deadline DATETIME,
          attachments TEXT,
          created_by TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await sequelize.query(`
        CREATE TABLE IF NOT EXISTS challenge_acceptances (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          challenge_id INTEGER NOT NULL,
          username TEXT NOT NULL,
          status TEXT DEFAULT 'Accepted',
          committed_date DATETIME,
          accepted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE
        )
      `);

      await sequelize.query(`
        CREATE TABLE IF NOT EXISTS submissions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          challenge_id INTEGER NOT NULL,
          username TEXT NOT NULL,
          short_description TEXT,
          description TEXT,
          technologies TEXT,
          source_code_url TEXT,
          hosted_app_url TEXT,
          submitted INTEGER DEFAULT 0,
          status TEXT DEFAULT 'Submitted',
          submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE
        )
      `);

      await sequelize.query(`
        CREATE TABLE IF NOT EXISTS submission_reviews (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          submission_id INTEGER NOT NULL,
          reviewed_by TEXT NOT NULL,
          status TEXT NOT NULL,
          review_comment TEXT,
          points_awarded INTEGER DEFAULT 0,
          reviewed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE
        )
      `);
    }

    // Create SQLite temporary storage tables if enabled
    if (useSQLite && sqliteSequelize) {
      await createSQLiteTempTables();
    }

    console.log('✅ All tables verified/created successfully');
  } catch (error) {
    console.error('❌ Error creating tables:', error);
    throw error;
  }
};

// Create SQLite temporary storage tables
const createSQLiteTempTables = async () => {
  try {
    await sqliteSequelize.query(`
      CREATE TABLE IF NOT EXISTS [TempChallenges] (
        [id]                INTEGER        PRIMARY KEY AUTOINCREMENT,
        [title]             TEXT           NOT NULL,
        [description]       TEXT           NULL,
        [full_description]  TEXT           NULL,
        [expected_outcome]  TEXT           NULL,
        [tags]              TEXT           NULL,
        [points]            INTEGER        NOT NULL DEFAULT 500,
        [penalty_points]    INTEGER        NOT NULL DEFAULT 75,
        [deadline]          DATETIME       NULL,
        [attachments]       TEXT           NULL,
        [created_by]        TEXT           NOT NULL,
        [created_at]        DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
        [updated_at]        DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
        [sync_status]       TEXT           NOT NULL DEFAULT 'pending'
      )
    `);

    await sqliteSequelize.query(`
      CREATE TABLE IF NOT EXISTS [TempAcceptances] (
        [id]            INTEGER        PRIMARY KEY AUTOINCREMENT,
        [challenge_id]  INTEGER        NOT NULL,
        [username]      TEXT           NOT NULL,
        [status]        TEXT           NOT NULL DEFAULT 'Accepted',
        [committed_date] DATETIME      NULL,
        [accepted_at]   DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
        [updated_at]    DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
        [sync_status]   TEXT           NOT NULL DEFAULT 'pending'
      )
    `);

    await sqliteSequelize.query(`
      CREATE TABLE IF NOT EXISTS [TempSubmissions] (
        [id]                INTEGER        PRIMARY KEY AUTOINCREMENT,
        [challenge_id]      INTEGER        NOT NULL,
        [username]          TEXT           NOT NULL,
        [short_description] TEXT           NULL,
        [description]       TEXT           NULL,
        [technologies]      TEXT           NULL,
        [source_code_url]   TEXT           NULL,
        [hosted_app_url]    TEXT           NULL,
        [submitted]         INTEGER        NOT NULL DEFAULT 0,
        [status]            TEXT           NOT NULL DEFAULT 'Submitted',
        [submitted_at]      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
        [updated_at]        DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
        [sync_status]       TEXT           NOT NULL DEFAULT 'pending'
      )
    `);

    console.log('✅ SQLite temporary storage tables created');
  } catch (error) {
    console.error('❌ Error creating SQLite temp tables:', error);
    throw error;
  }
};

// Data synchronization functions
export const syncToMSSQL = async () => {
  if (!useMSSQL || !useSQLite || !sqliteSequelize) {
    console.log('⚠️ MSSQL or SQLite not configured for sync');
    return;
  }

  try {
    // Sync challenges
    const [tempChallenges] = await sqliteSequelize.query(
      "SELECT * FROM [TempChallenges] WHERE [sync_status] = 'pending'"
    );

    for (const challenge of tempChallenges) {
      await sequelize.query(`
        INSERT INTO [CH].[Challenges] (
          [title], [description], [full_description], [expected_outcome], 
          [tags], [points], [penalty_points], [deadline], [attachments], [created_by],
          [created_at], [updated_at]
        ) VALUES (@param0, @param1, @param2, @param3, @param4, @param5, @param6, @param7, @param8, @param9, SYSUTCDATETIME(), SYSUTCDATETIME())
      `, {
        replacements: {
          param0: challenge.title,
          param1: challenge.description,
          param2: challenge.full_description,
          param3: challenge.expected_outcome,
          param4: challenge.tags,
          param5: challenge.points,
          param6: challenge.penalty_points,
          param7: challenge.deadline,
          param8: challenge.attachments,
          param9: challenge.created_by
        }
      });

      // Mark as synced
      await sqliteSequelize.query(
        "UPDATE [TempChallenges] SET [sync_status] = 'synced' WHERE [id] = ?",
        { replacements: [challenge.id] }
      );
    }

    console.log(`✅ Synced ${tempChallenges.length} challenges to MSSQL`);
  } catch (error) {
    console.error('❌ Error syncing to MSSQL:', error);
    throw error;
  }
};

export const syncFromMSSQL = async () => {
  if (!useMSSQL || !useSQLite || !sqliteSequelize) {
    console.log('⚠️ MSSQL or SQLite not configured for sync');
    return;
  }

  try {
    // Sync challenges from MSSQL to SQLite
    const [challenges] = await sequelize.query("SELECT * FROM [CH].[Challenges]");
    
    for (const challenge of challenges) {
      await sqliteSequelize.query(`
        INSERT OR REPLACE INTO [TempChallenges] (
          [id], [title], [description], [full_description], [expected_outcome], 
          [tags], [points], [penalty_points], [deadline], [attachments], [created_by],
          [created_at], [updated_at], [sync_status]
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'synced')
      `, {
        replacements: [
          challenge.id, challenge.title, challenge.description, challenge.full_description,
          challenge.expected_outcome, challenge.tags, challenge.points, challenge.penalty_points,
          challenge.deadline, challenge.attachments, challenge.created_by
        ]
      });
    }

    console.log(`✅ Synced ${challenges.length} challenges from MSSQL to SQLite`);
  } catch (error) {
    console.error('❌ Error syncing from MSSQL:', error);
    throw error;
  }
};

// Export for use in other files
export { sequelize, sqliteSequelize };
export default sequelize;
