# Connectly --- Mini Social Media Platform

<p align="center">
  <strong>Connect. Share. Grow.</strong><br/>
  A full-stack social platform for sharing posts, stories, conversations, and everyday moments.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19"/>
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?logo=nodedotjs&logoColor=white" alt="Node.js"/>
  <img src="https://img.shields.io/badge/Express-API-000000?logo=express&logoColor=white" alt="Express"/>
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white" alt="MongoDB"/>
  <img src="https://img.shields.io/badge/Socket.IO-Realtime-010101?logo=socketdotio&logoColor=white" alt="Socket.IO"/>
  <img src="https://img.shields.io/badge/Cloudinary-Media-3448C5?logo=cloudinary&logoColor=white" alt="Cloudinary"/>
</p>

## Overview

## Desktop 
<img width="919" height="445" alt="image" src="https://github.com/user-attachments/assets/b4b2f556-98f0-4a3b-b64d-7faed9f87c19" />

## Mobile 
<img width="1920" height="827" alt="image" src="https://github.com/user-attachments/assets/ffc8c878-5ba2-4bea-9a36-d80bd92f92c3" />



**Connectly** is a full-stack mini social media application built to bring common social interactions into one responsive experience. Authenticated users can create and manage posts, share temporary stories, discover people, follow other users, react to content, save posts, receive notifications, and communicate through real-time messaging.

The application uses a React frontend, a Node.js and Express REST API, MongoDB with Mongoose for persistence, Cloudinary for media storage, JWT-based authentication, and Socket.IO for real-time communication.

> **Project status:** The core application features described below have been implemented and tested during development. Before publishing this README, verify the deployment URLs, environment variable names, screenshots, and any feature that may have changed since the latest development checkpoint.

## Contents

- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Requirements](#requirements)
- [Application Architecture](#application-architecture)
- [Functional Requirements](#functional-requirements)
- [Non-Functional Requirements](#non-functional-requirements)
- [User Roles and Access](#user-roles-and-access)
- [Application Flows](#application-flows)
- [Flowcharts](#flowcharts)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [API Overview](#api-overview)
- [Data Model Overview](#data-model-overview)
- [Security and Validation](#security-and-validation)
- [Testing Checklist](#testing-checklist)
- [Future Improvements](#future-improvements)
- [Contributing](#contributing)
- [License](#license)

## Key Features

### Authentication and accounts

- User registration and login.
- JWT-protected API routes.
- Authenticated-user profile retrieval.
- Protected frontend routes and logout handling.

### Posts and feed

- Create posts with text, images, or both.
- View posts in the feed.
- Edit and delete owned posts.
- Like and unlike posts.
- Comment on posts.
- Save and unsave posts.

### Stories

- Publish image-based stories with optional captions.
- View active stories grouped by author.
- Record story views.
- Like and unlike stories.
- Delete owned stories.
- Open a specific story from a story-related notification.
- Stories are time-limited and are only available while active.

### Profiles and discovery

- View user profiles.
- Edit profile information.
- Upload a profile avatar.
- Search for users and explore accounts.
- Follow and unfollow users.
- View follower and following information.

### Notifications

- Receive notifications for supported social activities.
- Mark an individual notification as read.
- Mark all notifications as read.
- View unread notification counts.
- Receive story-like notifications in real time through Socket.IO.
- Navigate from a story-like notification to the related story when it is still available.

### Messaging and interface

- Real-time messaging capabilities using Socket.IO.
- Responsive application layout for desktop and smaller screens.
- Light and dark theme support.
- Shared navigation components and a back-to-top control.

> Feature availability can depend on the current implementation and account permissions. Keep this list aligned with the final code before release.

## Technology Stack

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| Frontend | React 19 | Component-based user interface |
| Build tool | Vite | Development server and production builds |
| Styling | Tailwind CSS v4 | Responsive styling and design system |
| Routing | React Router | Client-side navigation and protected pages |
| HTTP client | Axios | Frontend-to-backend API requests |
| Icons | Lucide React | Interface icons |
| Backend | Node.js | JavaScript runtime |
| API | Express.js | REST API and middleware |
| Database | MongoDB Atlas / MongoDB | Persistent application data |
| ODM | Mongoose | Schemas, models, and database operations |
| Authentication | JSON Web Tokens (JWT) | Authenticated API access |
| Real-time | Socket.IO | Live events and messaging |
| Media storage | Cloudinary | Uploaded image storage and delivery |

## Requirements

### Software requirements

- Node.js **18 or later** (use a currently supported LTS release).
- npm (included with Node.js).
- MongoDB Atlas account or a reachable MongoDB instance.
- Cloudinary account for image uploads.
- Git.
- A modern browser such as Chrome, Edge, Firefox, or Safari.
- Code editor such as Visual Studio Code.

### Development prerequisites

Before running the application, ensure that:

1. MongoDB is reachable and the database user has the required permissions.
2. Cloudinary credentials are configured in the backend environment.
3. The frontend API base URL points to the running backend.
4. The backend CORS configuration permits the frontend origin.
5. The frontend and backend dependencies are installed.

## Application Architecture

Connectly follows a client-server architecture. The React client communicates with the Express API over HTTP. The API validates requests, applies authentication and authorization middleware, interacts with MongoDB through Mongoose, and uses Cloudinary for media operations. Socket.IO provides a separate real-time communication channel.

```mermaid
flowchart TB
    U[User / Browser]
    FE[React + Vite Frontend]
    API[Express REST API]
    AUTH[JWT Authentication Middleware]
    CTRL[Controllers and Services]
    DB[(MongoDB)]
    CLOUD[Cloudinary Media Storage]
    SOCKET[Socket.IO Server]

    U --> FE
    FE -->|HTTP / Axios| API
    API --> AUTH
    AUTH --> CTRL
    CTRL -->|Read / Write| DB
    CTRL -->|Upload / Deliver media| CLOUD
    FE <-->|Authenticated real-time connection| SOCKET
    CTRL -->|Emit live events| SOCKET

