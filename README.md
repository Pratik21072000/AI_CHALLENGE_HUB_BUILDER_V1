# Challenge Hub - MSSQL Edition

A modern challenge management platform built with React, Express, and Microsoft SQL Server. This application provides a comprehensive system for managing coding challenges, submissions, and user achievements.

## 🚀 Features

- **MSSQL Database**: Uses Microsoft SQL Server with raw SQL queries for optimal performance
- **Secure Authentication**: JWT-based authentication with role-based access control
- **Challenge Management**: Create, accept, and track coding challenges
- **Submission System**: Submit and review solutions with detailed feedback
- **Points System**: Track user achievements and maintain leaderboards
- **Real-time Updates**: Live updates for challenge status and submissions
- **Responsive Design**: Modern UI that works on all devices
- **Error Handling**: Comprehensive error handling with user-friendly messages
- **Loading States**: Smooth loading states for better user experience

## 🛠️ Tech Stack

### Frontend
- **React 18** with Hooks and Context API
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **Radix UI** for accessible components
- **React Router** for navigation
- **React Query** for data fetching

### Backend
- **Node.js** with Express
- **Sequelize ORM** with raw SQL queries
- **Microsoft SQL Server** database
- **JWT** for authentication
- **CORS** enabled for cross-origin requests

### Database
- **Microsoft SQL Server** (2019 or later)
- **Raw SQL queries** for optimal performance
- **Parameterized queries** to prevent SQL injection
- **Proper indexing** for fast queries

## 📋 Prerequisites

- Node.js 18+ 
- Microsoft SQL Server 2019+
- SQL Server Management Studio (optional, for database management)

## 🔧 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd AI_CHALLENGE_HUB_BUILDER_V1
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure MSSQL Database**
   - Install Microsoft SQL Server
   - Create a new database named `challenge_hub`
   - Create a SQL Server login with appropriate permissions

4. **Configure Environment Variables**
   Create a `.env` file in the root directory:
   ```env
   # Server Configuration
   PORT=3001
   NODE_ENV=development
   
   # MSSQL Database Configuration
   DB_SERVER=localhost
   DB_NAME=challenge_hub
   DB_USER=sa
   DB_PASSWORD=YourPassword123!
   DB_ENCRYPT=false
   DB_TRUST_CERT=true
   
   # Optional: Custom ping message
   PING_MESSAGE=ping
   ```

5. **Start the application**
   ```bash
   npm run dev
   ```

## 🗄️ Database Schema

The application uses the following MSSQL tables:

### Users Table
```sql
CREATE TABLE users (
  id INT IDENTITY(1,1) PRIMARY KEY,
  username NVARCHAR(255) UNIQUE NOT NULL,
  display_name NVARCHAR(255) NOT NULL,
  role NVARCHAR(50) NOT NULL DEFAULT 'Employee',
  department NVARCHAR(255),
  points INT DEFAULT 0,
  created_at DATETIME2 DEFAULT GETDATE(),
  updated_at DATETIME2 DEFAULT GETDATE()
);
```

### Challenges Table
```sql
CREATE TABLE challenges (
  id INT IDENTITY(1,1) PRIMARY KEY,
  title NVARCHAR(500) NOT NULL,
  description NVARCHAR(MAX),
  full_description NVARCHAR(MAX),
  expected_outcome NVARCHAR(MAX),
  tags NVARCHAR(MAX),
  points INT DEFAULT 500,
  penalty_points INT DEFAULT 75,
  deadline DATETIME2,
  attachments NVARCHAR(MAX),
  created_by NVARCHAR(255),
  created_at DATETIME2 DEFAULT GETDATE(),
  updated_at DATETIME2 DEFAULT GETDATE()
);
```

### Challenge Acceptances Table
```sql
CREATE TABLE challenge_acceptances (
  id INT IDENTITY(1,1) PRIMARY KEY,
  challenge_id INT NOT NULL,
  username NVARCHAR(255) NOT NULL,
  status NVARCHAR(50) DEFAULT 'Accepted',
  committed_date DATETIME2,
  accepted_at DATETIME2 DEFAULT GETDATE(),
  updated_at DATETIME2 DEFAULT GETDATE(),
  FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE
);
```

### Submissions Table
```sql
CREATE TABLE submissions (
  id INT IDENTITY(1,1) PRIMARY KEY,
  challenge_id INT NOT NULL,
  username NVARCHAR(255) NOT NULL,
  short_description NVARCHAR(500),
  description NVARCHAR(MAX),
  technologies NVARCHAR(MAX),
  source_code_url NVARCHAR(500),
  hosted_app_url NVARCHAR(500),
  submitted BIT DEFAULT 0,
  status NVARCHAR(50) DEFAULT 'Submitted',
  submitted_at DATETIME2 DEFAULT GETDATE(),
  updated_at DATETIME2 DEFAULT GETDATE(),
  FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE
);
```

### Submission Reviews Table
```sql
CREATE TABLE submission_reviews (
  id INT IDENTITY(1,1) PRIMARY KEY,
  submission_id INT NOT NULL,
  reviewed_by NVARCHAR(255) NOT NULL,
  status NVARCHAR(50) NOT NULL,
  review_comment NVARCHAR(MAX),
  points_awarded INT DEFAULT 0,
  reviewed_at DATETIME2 DEFAULT GETDATE(),
  FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE
);
```

## 🔐 Security Features

### SQL Injection Prevention
- All queries use parameterized statements with named parameters
- Input validation and sanitization
- Proper error handling without exposing database details

### Authentication Security
- JWT tokens for session management
- Role-based access control
- Secure password handling (mock implementation)
- Session timeout and cleanup

### Data Protection
- Only essential user info stored in localStorage
- Sensitive data never exposed to client
- Proper CORS configuration
- Input validation on both client and server

## 📱 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout

### Challenges
- `GET /api/challenges` - Get all challenges
- `GET /api/challenges/:id` - Get challenge by ID
- `POST /api/challenges` - Create new challenge
- `PUT /api/challenges/:id` - Update challenge
- `DELETE /api/challenges/:id` - Delete challenge

### Challenge Acceptances
- `POST /api/challenges/accept` - Accept a challenge
- `GET /api/challenges/acceptances/:username` - Get user acceptances
- `GET /api/challenges/:id/acceptances` - Get challenge acceptances
- `DELETE /api/challenges/accept/:id` - Withdraw acceptance

### Submissions
- `GET /api/submissions` - Get all submissions
- `GET /api/submissions/:id` - Get submission by ID
- `POST /api/submissions` - Submit solution
- `PATCH /api/submissions/:id/review` - Review submission
- `GET /api/submissions/reviews` - Get all reviews

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:username` - Get user by username
- `POST /api/users` - Create new user
- `PATCH /api/users/:username/points` - Update user points
- `GET /api/users/leaderboard` - Get leaderboard

### Demo Data
- `POST /api/demo/init` - Initialize demo data
- `DELETE /api/demo/clear` - Clear all data

## 🎯 Usage

### Demo Credentials
Use these credentials to test the application:

- **Employee 01**: `employee01` / `pass123`
- **Employee 02**: `employee02` / `pass234`
- **Employee 03**: `employee03` / `pass345`
- **Manager**: `manager01` / `admin456`

### Key Features

1. **Challenge Management**
   - Create challenges with detailed descriptions
   - Set points, deadlines, and requirements
   - Track challenge status and submissions

2. **User Workflow**
   - Accept challenges with commitment dates
   - Submit solutions with code links and descriptions
   - Track progress and receive feedback

3. **Review System**
   - Review submissions with detailed feedback
   - Award points based on quality
   - Request rework if needed

4. **Leaderboard**
   - Real-time points tracking
   - User rankings and achievements
   - Department-based statistics

## 🚀 Development

### Running in Development Mode
```bash
npm run dev
```

### Building for Production
```bash
npm run build
```

### Database Setup
The application automatically creates tables on first run. For manual setup:

```bash
npm run setup-db
```

### API Testing
Use the built-in demo data endpoints to test functionality:

```bash
# Initialize demo data
curl -X POST http://localhost:3001/api/demo/init

# Clear all data
curl -X DELETE http://localhost:3001/api/demo/clear
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3001` |
| `NODE_ENV` | Environment mode | `development` |
| `DB_SERVER` | MSSQL server address | `localhost` |
| `DB_NAME` | Database name | `challenge_hub` |
| `DB_USER` | Database username | `sa` |
| `DB_PASSWORD` | Database password | `YourPassword123!` |
| `DB_ENCRYPT` | Enable encryption | `false` |
| `DB_TRUST_CERT` | Trust server certificate | `true` |

### MSSQL Configuration

For Azure SQL Database:
```env
DB_ENCRYPT=true
DB_TRUST_CERT=false
```

For local development:
```env
DB_ENCRYPT=false
DB_TRUST_CERT=true
```

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Verify MSSQL server is running
   - Check connection credentials
   - Ensure database exists

2. **Port Already in Use**
   - Change PORT in .env file
   - Kill existing processes on port 3001

3. **Authentication Issues**
   - Clear browser localStorage
   - Check user credentials
   - Verify JWT configuration

### Debug Mode
Enable debug logging by setting:
```env
NODE_ENV=development
```

## 📄 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check the troubleshooting section
- Review the API documentation

---

**Note**: This application uses mock authentication for demonstration purposes. In production, implement proper authentication with secure password hashing and JWT token management.
