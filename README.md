# LifeSync

**A Full-Stack Personal Management Application**

LifeSync is a full-stack application designed to provide a centralized platform for managing personal information and coordinating activities between users. It combines a mobile frontend with a Python backend and a PostgreSQL database to provide a structured, secure, and maintainable application architecture.

The project focuses on building an end-to-end application, covering frontend development, REST API design, authentication, database management, containerization, and deployment.

---

## Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Application Components](#application-components)
- [Authentication and Security](#authentication-and-security)
- [Database](#database)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Deployment](#deployment)
- [Future Improvements](#future-improvements)

---

## Overview

LifeSync is built as a client-server application with three primary components:

1. **Frontend:** A React Native application that provides the user interface and communicates with the backend.
2. **Backend:** A FastAPI application responsible for business logic, API endpoints, authentication, and data processing.
3. **Database:** PostgreSQL for persistent and relational data storage.

The application uses a modular architecture to keep the frontend, backend, and database responsibilities separate.

### Key Engineering Objectives

- Build a complete full-stack application from frontend to database.
- Implement RESTful APIs using FastAPI.
- Manage persistent relational data using PostgreSQL.
- Implement user authentication using JWT and secure password hashing.
- Use UUIDs for entity identification.
- Containerize the database environment using Docker Compose.
- Maintain a separation of concerns between application layers.

---

## Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React Native | Mobile application interface |
| Backend | Python | Backend application logic |
| API Framework | FastAPI | REST API development |
| Database | PostgreSQL | Persistent data storage |
| Authentication | JWT | Token-based authentication |
| Password Security | PBKDF2 | Password hashing |
| Identifiers | UUID | Unique entity identification |
| Containerization | Docker | Development environment |
| Orchestration | Docker Compose | Database container management |
| Additional Integration | Firebase | Application integration |

---

## Architecture

LifeSync follows a client-server architecture with a dedicated backend and relational database.

### High-Level Architecture

```mermaid
flowchart TD
    U[Application User]

    subgraph Client["Frontend Layer"]
        RN[React Native Application]
    end

    subgraph Backend["Backend Layer"]
        API[FastAPI REST API]
        AUTH[Authentication and Authorization]
        BL[Business Logic]
    end

    subgraph Data["Data Layer"]
        DB[(PostgreSQL Database)]
    end

    subgraph Infrastructure["Infrastructure"]
        DOCKER[Docker Compose]
        PG[PostgreSQL Container]
    end

    U --> RN
    RN <-->|HTTP Requests / JSON Responses| API
    API --> AUTH
    API --> BL
    AUTH --> DB
    BL --> DB
    DOCKER --> PG
    PG --- DB
```

### Request Flow

A typical application request follows this sequence:

1. A user interacts with the React Native frontend.
2. The frontend sends an HTTP request to the FastAPI backend.
3. The backend validates the request and processes authentication where required.
4. The appropriate application logic executes.
5. PostgreSQL is queried or updated when persistent data is involved.
6. The backend returns an appropriate HTTP response.
7. The frontend processes the response and updates the interface.

This separation allows the frontend and backend to evolve independently.

---

## Project Structure

The repository is organized into separate frontend and backend components.

```text
LifeSync/
│
├── backend/
│   └── # FastAPI backend application
│
├── frontend/
│   └── # React Native frontend application
│
├── docker-compose.yml
│   # Local PostgreSQL container configuration
│
├── .gitignore
│
└── README.md
    # Project documentation
```

The backend and frontend directories maintain their respective application code and dependencies.

---

## Application Components

### 1. Frontend

The frontend is developed using React Native.

Its responsibilities include:

- Providing the mobile user interface.
- Handling user interactions.
- Communicating with backend REST APIs.
- Managing application state.
- Displaying information returned by the backend.

### 2. Backend

The backend is developed using Python and FastAPI.

Its responsibilities include:

- Exposing RESTful API endpoints.
- Handling incoming HTTP requests.
- Validating request data.
- Managing authentication.
- Executing application business logic.
- Interacting with PostgreSQL.
- Returning structured API responses.

### 3. Database

PostgreSQL is used as the primary relational database.

It provides:

- Persistent data storage.
- Structured relational data management.
- Data integrity through database constraints.
- Support for querying and updating application records.

---

## Authentication and Security

LifeSync incorporates authentication-related technologies to support secure application access.

### JWT Authentication

JSON Web Tokens (JWT) are used for token-based authentication.

The general authentication flow consists of:

1. User authentication credentials are submitted to the backend.
2. The backend validates the credentials.
3. A JWT is issued following successful authentication.
4. The client uses the token when accessing protected endpoints.
5. The backend validates the token before processing protected requests.

### Password Hashing

PBKDF2 is used for password hashing rather than storing plaintext passwords.

This helps protect user credentials if database contents are exposed.

### UUID Identifiers

UUIDs provide unique identifiers for application entities, avoiding dependence on sequential integer identifiers.

**Security considerations:**

- Keep secret keys and database credentials in environment variables.
- Never commit production credentials to version control.
- Use HTTPS in production.
- Apply appropriate JWT expiration and validation policies.
- Use secure password-hashing parameters.
- Validate and authorize requests on the backend rather than relying exclusively on frontend checks.

---

## Database and Local Development

LifeSync uses PostgreSQL 17 for its database environment.

Docker Compose provides a convenient way to run PostgreSQL locally without requiring a separate manual database installation.

### Docker Compose Configuration

The root `docker-compose.yml` defines a PostgreSQL service with:

- PostgreSQL 17 image.
- A dedicated database named `lifesync`.
- A dedicated database user.
- Port mapping for local database access.
- A named Docker volume for persistent database storage.
- Automatic container restart configuration.

The named volume ensures that database files persist when the container is stopped or recreated.

### Start the Database

From the repository root:

```bash
docker compose up -d
```

### Check Container Status

```bash
docker compose ps
```

### View Database Logs

```bash
docker compose logs -f postgres
```

### Stop the Database

```bash
docker compose down
```

To remove the database volume as well:

```bash
docker compose down -v
```

**Warning:** Removing the volume permanently deletes the locally persisted database data.

---

## Getting Started

### Prerequisites

Make sure the following tools are installed:

- Git
- Python
- Node.js and npm
- Docker Desktop or Docker Engine
- Docker Compose

### 1. Clone the Repository

```bash
git clone https://github.com/ShubhamShah123/LifeSync.git

cd LifeSync
```

### 2. Start PostgreSQL

```bash
docker compose up -d
```

Verify that the PostgreSQL container is running:

```bash
docker compose ps
```

### 3. Configure the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a Python virtual environment.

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

Install the backend dependencies using the dependency file provided by the project.

```bash
pip install -r requirements.txt
```

Configure the required backend environment variables before starting the application.

### 4. Configure the Frontend

Navigate to the frontend directory:

```bash
cd frontend
```

Install the frontend dependencies:

```bash
npm install
```

Configure the backend API URL according to the frontend's environment configuration.

### 5. Start the Applications

Start the backend using the entry point and startup command defined in the backend project.

Start the React Native application using the scripts defined in the frontend's `package.json`.

The frontend and backend should be configured to communicate with the same accessible API endpoint.

---

## Environment Configuration

Application credentials and environment-specific configuration should be maintained outside source code.

Typical configuration values include:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET_KEY` | Secret used for JWT signing |
| `JWT_ALGORITHM` | JWT signing algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access-token expiration |
| `FIREBASE_CREDENTIALS` | Firebase integration credentials, if required |

The actual environment variable names should match those expected by the application source code.

Do not commit `.env` files containing real credentials.

---

## Deployment

The application uses a separated frontend/backend architecture, allowing the components to be deployed independently.

The backend can be deployed to a suitable Python application hosting platform, while the frontend can be configured to communicate with the deployed API.

The project has also used Railway as part of its deployment setup.

For production deployment, ensure:

- Database credentials are managed securely.
- Environment variables are configured on the hosting platform.
- Database connectivity is restricted appropriately.
- HTTPS is enabled.
- The frontend points to the production API URL.
- Database migrations are applied before application startup.

---

## Author

**Shubham Shah**

Software Engineer | Full-Stack Development | Backend Engineering

- GitHub: [@ShubhamShah123](https://github.com/ShubhamShah123)
- Project Repository: [LifeSync](https://github.com/ShubhamShah123/LifeSync)

---

*LifeSync is a personal software engineering project focused on full-stack application development, backend engineering, database management, and application architecture.*