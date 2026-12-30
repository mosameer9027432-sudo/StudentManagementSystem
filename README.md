# Student Management System

A RESTful API built using Node.js, Express.js and PostgreSQL to manage student records.

## Features

- Create a new student
- Get all students
- Get student by ID
- Update student details
- Delete student
- Search students by name or course
- Pagination
- Input validation
- Centralized error handling
- Health check endpoint
- Rate limiting
- Security headers

## Technologies Used

- Node.js
- Express.js
- PostgreSQL
- Neon Database
- JavaScript
- Git and GitHub

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | / | Welcome message |
| GET | /health | Database health check |
| GET | /students | Get students |
| GET | /students/:id | Get student by ID |
| POST | /students | Add student |
| PUT | /students/:id | Update student |
| DELETE | /students/:id | Delete student |

## Installation

1. Clone the repository.
2. Install dependencies:

   npm install

3. Create a `.env` file and add your database connection string:

   DATABASE_URL=your_database_url

4. Start the development server:

   npm run dev

## Author

Mohammad Sameer

## Search and Pagination

Example: GET /students?page=1&limit=5&search=BCA

- page: Page number
- limit: Number of students per page
- search: Search by name or course

## Error Handling

- 400: Bad Request
- 404: Not Found
- 409: Conflict
- 500: Internal Server Error

## Project Structure

- server.js: Express server and API routes
- db.js: PostgreSQL database connection
- test-db.js: Database testing
- .env: Environment configuration
- .gitignore: Git ignored files
- README.md: Project documentation

