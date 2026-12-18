# LifeSync – Frontend

**React Native Mobile Application**

The LifeSync frontend is the mobile application layer of the LifeSync full-stack platform. It provides the user interface through which users interact with the application and communicates with the backend through REST APIs.

Built using React Native, the frontend is designed to provide a consistent mobile experience while keeping application presentation, user interactions, and backend communication separate.

---

## Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Frontend Architecture](#frontend-architecture)
- [Application Responsibilities](#application-responsibilities)
- [Backend Integration](#backend-integration)
- [Authentication Flow](#authentication-flow)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Development Guidelines](#development-guidelines)

---

## Overview

The frontend is responsible for delivering the user-facing experience of LifeSync.

It acts as the client layer in the application's client-server architecture.

Its primary responsibilities include:

- Rendering the mobile user interface.
- Managing user interactions.
- Handling application navigation.
- Communicating with backend REST APIs.
- Managing authentication-related state.
- Displaying data received from the backend.
- Handling loading states and API errors.
- Integrating with supported external services.

The frontend does not directly access the PostgreSQL database. All application data operations are handled through the backend API.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React Native | Cross-platform mobile application development |
| JavaScript / TypeScript | Frontend application development |
| REST APIs | Backend communication |
| JSON | API request and response format |
| Firebase | Additional application integration |

---

## Frontend Architecture

The frontend follows a client-side architecture in which the presentation layer communicates with the backend through HTTP requests.

### High-Level Architecture

```mermaid
flowchart TD
    USER[User]

    subgraph FRONTEND["React Native Frontend"]
        UI[User Interface]
        NAV[Application Navigation]
        STATE[Application State]
        AUTH[Authentication Handling]
        API[API Communication Layer]
    end

    subgraph BACKEND["FastAPI Backend"]
        REST[REST API Endpoints]
        LOGIC[Business Logic]
        DB[(PostgreSQL)]
    end

    USER --> UI
    UI --> NAV
    UI --> STATE
    STATE --> AUTH
    STATE --> API
    AUTH --> API
    API <-->|HTTP / JSON| REST
    REST --> LOGIC
    LOGIC --> DB
```

### Architectural Responsibilities

**1. Presentation Layer -** Responsible for rendering application screens, components, and user interactions.

**2. Navigation Layer -** Manages movement between application screens and different application flows.

**3. State Management -** Maintains the client-side state required to render application data and respond to user interactions.

**4. Authentication Layer -** Handles authentication-related interactions and the client-side management of authentication tokens.

**5. API Communication Layer -** Centralizes communication with the backend, including HTTP requests, response handling, and error management.

---

## Backend Integration

The frontend communicates with the LifeSync backend using REST APIs built with FastAPI.

### Communication Flow

1. A user performs an action within the mobile application.
2. The frontend prepares the appropriate API request.
3. The request is sent to the configured backend API URL.
4. The backend validates and processes the request.
5. The backend communicates with the database when necessary.
6. The API returns a JSON response.
7. The frontend processes the response and updates the relevant application state.

### API Integration Considerations

- Maintain a centralized API base URL.
- Keep API communication separate from UI components.
- Handle unsuccessful HTTP responses.
- Handle network connectivity issues.
- Include authentication credentials when accessing protected endpoints.
- Avoid exposing backend secrets or database credentials in the mobile application.

---

## Authentication Flow

LifeSync uses JWT-based authentication through its backend.

The frontend participates in the authentication process by collecting user credentials, communicating with the backend, and managing the resulting authentication state.

### Authentication Sequence

```mermaid
sequenceDiagram
    actor User
    participant App as React Native App
    participant API as FastAPI Backend

    User->>App: Submit credentials
    App->>API: Authentication request
    API->>API: Validate credentials
    API-->>App: Authentication response and JWT
    App->>App: Handle authentication state
    User->>App: Access protected functionality
    App->>API: Request with JWT
    API->>API: Validate JWT
    API-->>App: Protected resource response
    App-->>User: Display application data
```

The backend remains responsible for validating tokens and enforcing authorization rules.

---

## Project Structure

The frontend resides in the `frontend/` directory of the LifeSync repository.

```text
frontend/
│
├── # Application source code
├── # UI components
├── # Screens
├── # Navigation
├── # API integration
├── # Assets
├── package.json
└── README.md
```

The structure above is conceptual. The actual directory organization should be documented based on the current source tree.

---

## Getting Started

### Prerequisites

Install the following development tools:

- Node.js
- npm
- Git
- React Native development dependencies
- Android Studio and/or Xcode, depending on the target platform

For React Native development, follow the official environment setup instructions:

https://reactnative.dev/docs/set-up-your-environment

### 1. Clone the Repository

```bash
git clone https://github.com/ShubhamShah123/LifeSync.git

cd LifeSync/frontend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure the Backend URL

Configure the frontend to point to the running LifeSync backend.

For local development, make sure the API URL is reachable from the device or emulator.

Important:

- Android emulators generally use `10.0.2.2` to access the host machine's localhost.
- iOS simulators can generally access the host machine through `localhost`.
- Physical devices should use the development machine's reachable local network IP address.

### 4. Start the Development Server

Use the development command configured in `package.json`.

For a React Native CLI project, the typical command is:

```bash
npm start
```

### 5. Run the Mobile Application

For Android:

```bash
npm run android
```

For iOS:

```bash
npm run ios
```

These commands assume the corresponding scripts are configured in `package.json`.

---

## Environment Configuration

The frontend may require environment-specific configuration for backend connectivity and external integrations.

Typical configuration values include:

| Configuration | Description |
|---|---|
| API Base URL | Backend REST API endpoint |
| Firebase Configuration | Required Firebase client configuration, if applicable |
| Environment | Development or production configuration |

Do not include private backend secrets, JWT signing keys, or database credentials in frontend environment files.

Remember that values bundled into a mobile application should be treated as potentially accessible to users.

---

## Development Guidelines

When extending the frontend, consider the following practices:

1. Keep reusable UI components separate from screen-specific logic.
2. Centralize API communication.
3. Handle loading, success, and error states consistently.
4. Keep authentication state management separate from presentation logic.
5. Avoid duplicating API request logic across screens.
6. Use environment-specific API configuration.
7. Test important user flows on both emulators and physical devices.
8. Keep dependencies and development tooling updated.

---

## Related Documentation

- [LifeSync – Root Repository](https://github.com/ShubhamShah123/LifeSync)
- [React Native Documentation](https://reactnative.dev/docs/getting-started)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

## Author

**Shubham Shah**

- GitHub: [@ShubhamShah123](https://github.com/ShubhamShah123)
- Project: [LifeSync](https://github.com/ShubhamShah123/LifeSync)

---

*Part of the LifeSync full-stack application.*