# Challenge Hub - Converted Application

A comprehensive challenge management system converted from TypeScript/MSSQL/Supabase to JavaScript/Node.js/Express/SQLite.

## 🚀 Features

- **Challenge Management**: Create, view, edit, and delete challenges
- **Challenge Acceptance**: Users can accept and withdraw from challenges
- **Solution Submission**: Submit solutions with detailed information
- **Review System**: Management can review and approve/reject submissions
- **Points System**: Track user points and leaderboard
- **User Authentication**: Mock authentication system with role-based access
- **Real-time Updates**: Live data synchronization between frontend and backend

## 🛠️ Tech Stack

### Frontend
- **React 18** (JavaScript, no TypeScript)
- **React Router** for navigation
- **Tailwind CSS** for styling
- **Radix UI** for accessible components
- **React Query** for data fetching
- **React Hook Form** for form handling

### Backend
- **Node.js** with **Express.js** framework
- **Sequelize ORM** with **raw SQL queries**
- **SQLite** database
- **CORS** for cross-origin requests
- **dotenv** for environment variables

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn package manager

## 🚀 Quick Start

### 1. Clone and Install Dependencies

```bash
# Install all dependencies (frontend + backend)
npm install
```

### 2. Environment Setup

Create a `.env` file in the root directory:

```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Optional: Custom ping message
PING_MESSAGE=ping
```

### 3. Database Setup

```bash
# Initialize the SQLite database and create tables
npm run setup-db
```

### 4. Initialize Demo Data (Optional)

```bash
# Start the backend server
npm run dev:backend

# In another terminal, initialize demo data
curl -X POST http://localhost:3001/api/demo/init
```

### 5. Run the Application

```bash
# Run both frontend and backend concurrently
npm run dev
```

The application will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001/api

## 🔐 Authentication

The application uses a mock authentication system with the following test users:

| Username | Password | Role | Department |
|----------|----------|------|------------|
| employee01 | pass123 | Employee | Engineering |
| employee02 | pass234 | Employee | Design |
| employee03 | pass345 | Employee | Product |
| manager01 | admin456 | Management | Management |

## 📊 API Endpoints

### Challenges
- `GET /api/challenges` - Get all challenges
- `GET /api/challenges/:id` - Get challenge by ID
- `POST /api/challenges` - Create new challenge
- `PUT /api/challenges/:id` - Update challenge
- `DELETE /api/challenges/:id` - Delete challenge
- `POST /api/challenges/accept` - Accept challenge
- `DELETE /api/challenges/accept/:id` - Withdraw challenge
- `GET /api/challenges/acceptances` - Get all acceptances
- `GET /api/challenges/acceptances/:username` - Get user acceptances
- `GET /api/challenges/:id/acceptances` - Get challenge acceptances
- `GET /api/challenges/:id/acceptance-status` - Get acceptance status

### Submissions
- `GET /api/submissions` - Get all submissions
- `GET /api/submissions/:id` - Get submission by ID
- `POST /api/submissions` - Submit solution
- `PATCH /api/submissions/:id/review` - Review submission
- `GET /api/submissions/user/:username` - Get user submissions
- `GET /api/submissions/challenge/:challengeId` - Get challenge submissions
- `GET /api/submissions/reviews` - Get all reviews
- `GET /api/submissions/audit/:challengeId` - Get audit log

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:username` - Get user by username
- `POST /api/users` - Create user
- `PATCH /api/users/:username/points` - Update user points
- `GET /api/users/leaderboard` - Get leaderboard

### Demo
- `POST /api/demo/init` - Initialize demo data
- `DELETE /api/demo/clear` - Clear demo data

### Health Check
- `GET /api/ping` - Health check endpoint

## 📁 Project Structure

```
├── client/                 # Frontend React application
│   ├── components/        # React components
│   ├── contexts/          # React contexts for state management
│   ├── hooks/             # Custom React hooks
│   ├── pages/             # Page components
│   ├── services/          # API service layer
│   └── ui/                # UI components (Radix UI)
├── backend/               # Node.js Express backend
│   ├── config/            # Database configuration
│   ├── models/            # Sequelize models
│   ├── routes/            # API routes
│   └── server.js          # Main server file
├── database/              # SQLite database files
├── scripts/               # Utility scripts
└── README.md              # This file
```

## 🔧 Development

### Available Scripts

```bash
# Development
npm run dev              # Run both frontend and backend
npm run dev:frontend     # Run frontend only
npm run dev:backend      # Run backend only

# Build
npm run build            # Build frontend for production

# Database
npm run setup-db         # Initialize database

# Testing
npm run test             # Run tests
npm run lint             # Lint code
```

### Database Management

The application uses SQLite for simplicity. The database file is created at `./database/challenge_hub.db`.

```bash
# Initialize database (creates tables)
npm run setup-db

# View database (requires SQLite CLI)
sqlite3 database/challenge_hub.db

# Backup database
cp database/challenge_hub.db database/backup_$(date +%Y%m%d_%H%M%S).db
```

## 🔄 Conversion Notes

### What Was Converted

1. **Frontend Conversion**:
   - Converted all TypeScript files to JavaScript
   - Removed TypeScript-specific dependencies and configurations
   - Updated all import/export statements to use `.js` extensions
   - Converted functional components to use modern React patterns
   - Implemented proper error handling and loading states

2. **Backend Conversion**:
   - Created new Node.js/Express backend structure
   - Implemented Sequelize ORM with raw SQL queries
   - Migrated from MSSQL to SQLite database
   - Created comprehensive API endpoints
   - Implemented proper error handling and validation

3. **Data Persistence**:
   - Removed all localStorage usage except for user authentication
   - Implemented API-driven data flow
   - Created centralized API service layer
   - Ensured data consistency across frontend and backend

4. **Authentication**:
   - Maintained mock authentication system
   - Integrated user creation with backend API
   - Preserved role-based access control

### Key Changes Made

- **Package.json**: Updated scripts and dependencies
- **Database**: Switched from MSSQL to SQLite with Sequelize
- **API Layer**: Created comprehensive REST API
- **State Management**: Converted contexts to use API service
- **Error Handling**: Implemented proper error handling throughout
- **Loading States**: Added loading indicators for better UX

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Error**:
   ```bash
   # Ensure database directory exists
   mkdir -p database
   npm run setup-db
   ```

2. **Port Already in Use**:
   ```bash
   # Change port in .env file
   PORT=3002
   ```

3. **CORS Issues**:
   - Ensure backend is running on correct port
   - Check CORS configuration in backend/server.js

4. **API Endpoints Not Found**:
   - Verify backend server is running
   - Check API base URL in client/services/api.js

### Debug Mode

Enable debug logging by setting environment variables:

```env
NODE_ENV=development
SEQUELIZE_LOGGING=true
```

## 📝 License

This project is for educational and demonstration purposes.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

**Note**: This is a converted application from a TypeScript/MSSQL/Supabase stack to JavaScript/Node.js/Express/SQLite. All functionality has been preserved while modernizing the tech stack and improving the architecture.
