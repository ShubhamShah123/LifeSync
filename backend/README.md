# LifeSync – Backend

**Python | FastAPI | PostgreSQL | JWT | Docker**

The LifeSync backend is the server-side component of the LifeSync full-stack application. It provides RESTful APIs, handles application business logic, manages authentication, and interacts with PostgreSQL for persistent data storage.

Built using Python and FastAPI, the backend follows a modular client-server architecture that separates application logic from the frontend and database layers.

---

## Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Core Responsibilities](#core-responsibilities)
- [API Layer](#api-layer)
- [Authentication and Security](#authentication-and-security)
- [Database Architecture](#database-architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Running the Backend](#running-the-backend)
- [API Documentation](#api-documentation)
- [Database Management](#database-management)
- [Error Handling and Validation](#error-handling-and-validation)
- [Security Considerations](#security-considerations)
- [Future Improvements](#future-improvements)

---

## Overview

The backend acts as the central processing layer of LifeSync.

It is responsible for receiving requests from the React Native frontend, validating incoming data, executing business logic, managing authentication, and interacting with the database.

### Key Responsibilities

- Expose RESTful APIs using FastAPI.
- Process and validate incoming HTTP requests.
- Implement user authentication using JWT.
- Secure user credentials using PBKDF2 password hashing.
- Use UUIDs for entity identification.
- Manage application data using PostgreSQL.
- Handle database operations and data persistence.
- Return structured JSON responses.
- Integrate with external services where required.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming language |
| FastAPI | REST API framework |
| PostgreSQL 17 | Relational database |
| JWT | Token-based authentication |
| PBKDF2 | Password hashing |
| UUID | Unique entity identifiers |
| Docker | Database containerization |
| Docker Compose | Local development environment |
| Firebase | Additional application integration |

---

## Architecture

The backend follows a layered architecture that separates API handling, business logic, authentication, and database interactions.

### High-Level Backend Architecture

```mermaid
flowchart TD
    CLIENT[React Native Client]

    subgraph API["API Layer"]
        ROUTES[API Routes]
        SCHEMAS[Request and Response Validation]
    end

    subgraph CORE["Application Layer"]
        AUTH[Authentication]
        SERVICES[Business Logic]
        SECURITY[Security Utilities]
    end

    subgraph DATA["Data Access Layer"]
        DB_ACCESS[Database Operations]
        MODELS[Database Models]
    end

    DATABASE[(PostgreSQL)]

    CLIENT --> ROUTES
    ROUTES --> SCHEMAS
    SCHEMAS --> AUTH
    SCHEMAS --> SERVICES
    AUTH --> SECURITY
    SERVICES --> DB_ACCESS
    AUTH --> DB_ACCESS
    DB_ACCESS --> MODELS
    MODELS --> DATABASE
```

### Layer Responsibilities

**1. API Layer**

Responsible for exposing HTTP endpoints, receiving requests, validating inputs, and returning responses.

**2. Application Layer**

Contains authentication logic, security-related operations, and application-specific business rules.

**3. Data Access Layer**

Responsible for database interactions, querying records, and persisting application changes.

**4. Database Layer**

PostgreSQL provides persistent relational storage for application data.

This separation helps keep API endpoints focused and makes application components easier to maintain and test.

---

## Core Responsibilities

### 1. REST API Development

FastAPI is used to expose HTTP endpoints that allow the frontend to interact with backend functionality.

The API layer handles:

- HTTP request processing.
- Request parameter validation.
- JSON serialization.
- Response generation.
- HTTP status codes.
- Authentication dependencies for protected operations.

### 2. Authentication

LifeSync uses JWT-based authentication.

The backend is responsible for authenticating users, issuing tokens, validating incoming tokens, and protecting restricted endpoints.

### 3. Password Security

PBKDF2 is used to derive secure password hashes rather than storing plaintext passwords.

Password verification is performed by comparing the submitted password against the stored password hash using the configured hashing parameters.

### 4. Database Operations

PostgreSQL is used to persist application data.

The backend manages database interactions and ensures that application operations are performed through the server rather than direct frontend database access.

### 5. External Integrations

The backend supports the application's additional integrations, including Firebase where required.

---

## API Layer

The backend exposes REST endpoints for frontend communication.

The API follows standard HTTP conventions:

| HTTP Method | Purpose |
|---|---|
| GET | Retrieve resources |
| POST | Create resources or execute operations |
| PUT | Replace existing resources |
| PATCH | Partially update resources |
| DELETE | Remove resources |

### Request and Response Flow

1. The frontend sends an HTTP request.
2. FastAPI receives the request through the appropriate route.
3. Request data is validated.
4. Authentication and authorization are checked where required.
5. Application logic executes.
6. Database operations are performed when necessary.
7. A structured response is returned to the frontend.

---

## Authentication and Security

Authentication is an important part of the backend architecture.

LifeSync uses JSON Web Tokens (JWT) to support stateless authentication.

### JWT Authentication Flow

```mermaid
sequenceDiagram
    actor User
    participant Client as React Native
    participant API as FastAPI
    participant DB as PostgreSQL

    User->>Client: Enter credentials
    Client->>API: Submit authentication request
    API->>DB: Retrieve user record
    DB-->>API: User information
    API->>API: Verify password hash
    API->>API: Generate JWT
    API-->>Client: Return authentication response
    Client->>API: Request protected resource with JWT
    API->>API: Validate JWT
    API->>DB: Perform authorized operation
    DB-->>API: Return requested data
    API-->>Client: JSON response
```

### JWT Responsibilities

- Authenticate incoming requests.
- Verify token signatures.
- Validate token expiration.
- Extract authenticated user identity.
- Restrict access to protected endpoints.

### PBKDF2 Password Hashing

PBKDF2 is used for password hashing.

It applies a configurable number of cryptographic iterations to derive a password hash, making brute-force password guessing more computationally expensive.

Password security depends on using appropriate iteration counts, salts, and secure verification practices.

### UUID Identifiers

UUIDs are used for entity identification.

Benefits include:

- Globally unique identifiers.
- Reduced dependence on sequential identifiers.
- Easier generation of identifiers across distributed components.

---

## Database Architecture

LifeSync uses PostgreSQL 17 as its relational database.

The backend is responsible for managing application data and interacting with PostgreSQL.

### Database Configuration

The root repository includes a Docker Compose configuration for the PostgreSQL development environment.

The database configuration includes:

- PostgreSQL 17.
- Database name: `lifesync`.
- Dedicated database user.
- Configured database port.
- Persistent Docker volume.
- Automatic container restart policy.

### Database Connection

The backend connects to PostgreSQL using its configured database connection string.

Example format:

```text
postgresql://<username>:<password>@<host>:5432/lifesync
```

The actual connection configuration should be supplied through environment variables.

### Data Management Considerations

- Use appropriate primary and foreign keys.
- Enforce database constraints.
- Validate data before persistence.
- Handle database transactions appropriately.
- Use indexes for frequently queried fields where beneficial.
- Avoid exposing database credentials to the frontend.

---

## Project Structure

The backend resides in the `backend/` directory of the LifeSync repository.

```text
backend/
│
├── # Application entry point
├── # API routes
├── # Authentication and security
├── # Database configuration
├── # Database models
├── # Request and response schemas
├── # Business logic
├── # Utility functions
├── requirements.txt
└── README.md
```

The exact structure depends on the current implementation. The directory tree should be expanded to reflect the actual modules.

---

## Getting Started

### Prerequisites

Install the following:

- Python 3.10 or later (verify against project requirements).
- pip.
- Docker Desktop or Docker Engine.
- Docker Compose.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/ShubhamShah123/LifeSync.git

cd LifeSync
```

### 2. Start PostgreSQL

From the repository root:

```bash
docker compose up -d
```

Verify the database container:

```bash
docker compose ps
```

### 3. Navigate to Backend

```bash
cd backend
```

### 4. Create a Virtual Environment

**Windows:**

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**Linux/macOS:**

```bash
python3 -m venv venv
source venv/bin/activate
```

### 5. Install Dependencies

```bash
pip install -r requirements.txt
```

### 6. Configure Environment Variables

Create a `.env` file using the configuration expected by the backend.

Example configuration:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/lifesync

JWT_SECRET_KEY=your-secret-key
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

The variable names above are illustrative and must match the application's actual configuration.

### 7. Start the Backend

Use the actual FastAPI application entry point.

A typical FastAPI development command looks like:

```bash
uvicorn main:app --reload
```

Replace `main:app` with the actual module and application object used in the project.

---

## API Documentation

FastAPI automatically generates interactive API documentation when its documentation endpoints are enabled.

Once the backend is running, the typical documentation URLs are:

**Swagger UI**

```text
http://localhost:8000/docs
```

**ReDoc**

```text
http://localhost:8000/redoc
```

These interfaces allow developers to:

- Explore available API endpoints.
- Inspect request and response schemas.
- Understand endpoint parameters.
- Test API operations.
- Examine HTTP response codes.

---

## Database Management

### View PostgreSQL Logs

From the repository root:

```bash
docker compose logs -f postgres
```

### Access PostgreSQL Container

```bash
docker compose exec postgres psql -U <username> -d lifesync
```

### Stop PostgreSQL

```bash
docker compose down
```

### Reset Local Database

```bash
docker compose down -v
docker compose up -d
```

**Warning:** Removing the Docker volume deletes the persisted local database data.

---

## Error Handling and Validation

The backend should provide consistent error handling across API endpoints.

Important considerations include:

- Validate request payloads before processing.
- Return meaningful HTTP status codes.
- Handle missing resources.
- Handle authentication failures.
- Handle authorization failures.
- Handle database connection errors.
- Avoid exposing sensitive internal exception details to clients.

FastAPI and its validation mechanisms provide a foundation for implementing structured request validation and error responses.

---

## Security Considerations

Security practices relevant to the backend include:

- Hash passwords rather than storing plaintext credentials.
- Validate JWT signatures and expiration.
- Keep signing keys outside source control.
- Protect endpoints through backend authorization.
- Validate and sanitize incoming data.
- Avoid exposing internal database errors.
- Use HTTPS in production.
- Restrict database access.
- Keep dependencies updated.
- Apply secure CORS policies.
- Configure appropriate password-hashing parameters.

---

## Related Documentation

- [LifeSync Root Repository](https://github.com/ShubhamShah123/LifeSync)
- [Frontend Documentation](../frontend/README.md)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Docker Documentation](https://docs.docker.com/)

---

## Author

**Shubham Shah**

- GitHub: [@ShubhamShah123](https://github.com/ShubhamShah123)
- Project: [LifeSync](https://github.com/ShubhamShah123/LifeSync)

---

*Part of the LifeSync full-stack application.*