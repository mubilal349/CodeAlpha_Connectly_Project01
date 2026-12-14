<img width="1920" height="10342" alt="image" src="https://github.com/user-attachments/assets/46d8f797-a287-4e4a-ae20-83deaf94d1e3" />

<img width="1920" height="827" alt="image" src="https://github.com/user-attachments/assets/41b7ba94-7502-432c-8228-1c482c9f31b1" />


# Connectly --- Mini Social Media Platform

```{=html}
<p align="center">
```
`<strong>`{=html}Connect. Share. Grow.`</strong>`{=html}`<br/>`{=html} A
full-stack social platform for sharing posts, stories, conversations,
and everyday moments.
```{=html}
</p>
```
```{=html}
<p align="center">
```
`<img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19"/>`{=html}
`<img src="https://img.shields.io/badge/Node.js-Backend-339933?logo=nodedotjs&logoColor=white" alt="Node.js"/>`{=html}
`<img src="https://img.shields.io/badge/Express-API-000000?logo=express&logoColor=white" alt="Express"/>`{=html}
`<img src="https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white" alt="MongoDB"/>`{=html}
`<img src="https://img.shields.io/badge/Socket.IO-Realtime-010101?logo=socketdotio&logoColor=white" alt="Socket.IO"/>`{=html}
`<img src="https://img.shields.io/badge/Cloudinary-Media-3448C5?logo=cloudinary&logoColor=white" alt="Cloudinary"/>`{=html}
```{=html}
</p>
```
## Overview

**Connectly** is a full-stack mini social media application built to
bring common social interactions into one responsive experience.
Authenticated users can create and manage posts, share temporary
stories, discover people, follow other users, react to content, save
posts, receive notifications, and communicate through real-time
messaging.

The application uses a React frontend, a Node.js and Express REST API,
MongoDB with Mongoose for persistence, Cloudinary for media storage,
JWT-based authentication, and Socket.IO for real-time communication.

> **Project status:** The core application features described below have
> been implemented and tested during development. Before publishing this
> README, verify the deployment URLs, environment variable names,
> screenshots, and any feature that may have changed since the latest
> development checkpoint.

## Contents

-   [Key Features](#key-features)
-   [Technology Stack](#technology-stack)
-   [Requirements](#requirements)
-   [Application Architecture](#application-architecture)
-   [Functional Requirements](#functional-requirements)
-   [Non-Functional Requirements](#non-functional-requirements)
-   [User Roles and Access](#user-roles-and-access)
-   [Application Flows](#application-flows)
-   [Flowcharts](#flowcharts)
-   [Project Structure](#project-structure)
-   [Getting Started](#getting-started)
-   [Environment Configuration](#environment-configuration)
-   [API Overview](#api-overview)
-   [Data Model Overview](#data-model-overview)
-   [Security and Validation](#security-and-validation)
-   [Testing Checklist](#testing-checklist)
-   [Future Improvements](#future-improvements)
-   [Contributing](#contributing)
-   [License](#license)

## Key Features

### Authentication and accounts

-   User registration and login.
-   JWT-protected API routes.
-   Authenticated-user profile retrieval.
-   Protected frontend routes and logout handling.

### Posts and feed

-   Create posts with text, images, or both.
-   View posts in the feed.
-   Edit and delete owned posts.
-   Like and unlike posts.
-   Comment on posts.
-   Save and unsave posts.

### Stories

-   Publish image-based stories with optional captions.
-   View active stories grouped by author.
-   Record story views.
-   Like and unlike stories.
-   Delete owned stories.
-   Open a specific story from a story-related notification.
-   Stories are time-limited and are only available while active.

### Profiles and discovery

-   View user profiles.
-   Edit profile information.
-   Upload a profile avatar.
-   Search for users and explore accounts.
-   Follow and unfollow users.
-   View follower and following information.

### Notifications

-   Receive notifications for supported social activities.
-   Mark an individual notification as read.
-   Mark all notifications as read.
-   View unread notification counts.
-   Receive story-like notifications in real time through Socket.IO.
-   Navigate from a story-like notification to the related story when it
    is still available.

### Messaging and interface

-   Real-time messaging capabilities using Socket.IO.
-   Responsive application layout for desktop and smaller screens.
-   Light and dark theme support.
-   Shared navigation components and a back-to-top control.

> Feature availability can depend on the current implementation and
> account permissions. Keep this list aligned with the final code before
> release.

## Technology Stack

  Layer            Technology                Responsibility
  ---------------- ------------------------- --------------------------------------------
  Frontend         React 19                  Component-based user interface
  Build tool       Vite                      Development server and production builds
  Styling          Tailwind CSS v4           Responsive styling and design system
  Routing          React Router              Client-side navigation and protected pages
  HTTP client      Axios                     Frontend-to-backend API requests
  Icons            Lucide React              Interface icons
  Backend          Node.js                   JavaScript runtime
  API              Express.js                REST API and middleware
  Database         MongoDB Atlas / MongoDB   Persistent application data
  ODM              Mongoose                  Schemas, models, and database operations
  Authentication   JSON Web Tokens (JWT)     Authenticated API access
  Real-time        Socket.IO                 Live events and messaging
  Media storage    Cloudinary                Uploaded image storage and delivery

## Requirements

### Software requirements

-   Node.js **18 or later** (use a currently supported LTS release).
-   npm (included with Node.js).
-   MongoDB Atlas account or a reachable MongoDB instance.
-   Cloudinary account for image uploads.
-   Git.
-   A modern browser such as Chrome, Edge, Firefox, or Safari.
-   Code editor such as Visual Studio Code.

### Development prerequisites

Before running the application, ensure that:

1.  MongoDB is reachable and the database user has the required
    permissions.
2.  Cloudinary credentials are configured in the backend environment.
3.  The frontend API base URL points to the running backend.
4.  The backend CORS configuration permits the frontend origin.
5.  The frontend and backend dependencies are installed.

## Application Architecture

Connectly follows a client-server architecture. The React client
communicates with the Express API over HTTP. The API validates requests,
applies authentication and authorization middleware, interacts with
MongoDB through Mongoose, and uses Cloudinary for media operations.
Socket.IO provides a separate real-time communication channel.

``` mermaid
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
```

### Architecture responsibilities

-   **Frontend:** renders pages, manages UI state, validates user input,
    and calls API endpoints.
-   **REST API:** exposes application operations and applies middleware.
-   **Authentication middleware:** verifies JWTs and identifies the
    current user.
-   **Controllers:** implement business rules and coordinate persistence
    and integrations.
-   **MongoDB:** stores users, posts, stories, comments, notifications,
    and other application records.
-   **Cloudinary:** stores uploaded images and returns media URLs.
-   **Socket.IO:** delivers real-time events to connected authenticated
    users.

## Functional Requirements

  -----------------------------------------------------------------------
  ID                      Requirement             Expected result
  ----------------------- ----------------------- -----------------------
  FR-01                   Account registration    A user can create an
                                                  account with valid
                                                  details.

  FR-02                   Account login           A registered user can
                                                  authenticate and
                                                  receive an access
                                                  token.

  FR-03                   Protected access        Private API operations
                                                  require valid
                                                  authentication.

  FR-04                   Profile management      A user can view and
                                                  update their profile
                                                  and avatar.

  FR-05                   Post management         A user can create,
                                                  edit, and delete their
                                                  own posts.

  FR-06                   Feed                    A user can retrieve and
                                                  view available posts.

  FR-07                   Post reactions          A user can like and
                                                  unlike posts.

  FR-08                   Comments                A user can add comments
                                                  to posts.

  FR-09                   Saved posts             A user can save and
                                                  remove saved posts.

  FR-10                   Stories                 A user can publish,
                                                  view, like, and delete
                                                  their stories.

  FR-11                   Story views             Story views can be
                                                  recorded and displayed.

  FR-12                   User discovery          A user can search for
                                                  and explore other
                                                  accounts.

  FR-13                   Following               A user can follow and
                                                  unfollow other users.

  FR-14                   Notifications           A user can view and
                                                  manage notification
                                                  read status.

  FR-15                   Real-time events        Supported events can be
                                                  delivered to connected
                                                  users.

  FR-16                   Messaging               Users can exchange
                                                  messages through the
                                                  messaging feature.

  FR-17                   Responsive UI           Core screens adapt to
                                                  desktop, tablet, and
                                                  mobile widths.

  FR-18                   Theme preference        Users can switch
                                                  between supported light
                                                  and dark themes.
  -----------------------------------------------------------------------

## Non-Functional Requirements

-   **Security:** private operations must verify authentication and
    resource ownership.
-   **Privacy:** access to user content must respect the application's
    visibility and blocking rules where implemented.
-   **Performance:** API responses should avoid unnecessary database
    work and large unbounded result sets.
-   **Reliability:** errors should be handled without exposing secrets
    or internal stack traces to end users.
-   **Usability:** common actions should provide clear loading, success,
    and error feedback.
-   **Maintainability:** routes, controllers, models, services, and UI
    components should have clear responsibilities.
-   **Scalability:** database indexes, pagination, and stateless API
    authentication should support future growth.
-   **Compatibility:** the interface should work in current mainstream
    browsers.
-   **Accessibility:** controls should have understandable labels,
    keyboard focus states, and sufficient contrast.

## User Roles and Access

Connectly is designed around authenticated user accounts. A typical user
can act as both a content creator and a viewer.

  -----------------------------------------------------------------------
  Actor                               Main permissions
  ----------------------------------- -----------------------------------
  Guest                               Access public entry points such as
                                      login and registration.

  Authenticated user                  Manage their profile, publish
                                      content, interact with permitted
                                      content, follow users, and use
                                      messaging and notifications.

  Content owner                       Edit or delete their own posts and
                                      stories, subject to server-side
                                      ownership checks.

  Content viewer                      View and interact with content that
                                      is available to them under
                                      visibility rules.
  -----------------------------------------------------------------------

All permissions must be enforced by the backend. Hiding a button in the
frontend is not a security boundary.

## Application Flows

### 1. Registration and login

1.  A visitor opens the application.
2.  The visitor chooses registration or login.
3.  The frontend validates required fields.
4.  The frontend sends the request to the authentication API.
5.  The backend validates the request and checks account credentials.
6.  On successful authentication, the client stores the returned token
    using the project's authentication utility.
7.  The user is directed to the protected application area.

### 2. Creating a post

1.  An authenticated user opens the post composer.
2.  The user enters text and/or selects an image.
3.  The frontend submits the post data to the API.
4.  The backend validates the content and uploaded file.
5.  If an image is supplied, the backend uploads it to Cloudinary.
6.  The post is saved in MongoDB.
7.  The API returns the created post and the feed updates.

### 3. Story creation and viewing

1.  An authenticated user selects an image and optionally enters a
    caption.
2.  The backend validates the image and uploads it to Cloudinary.
3.  The story record is saved with its author and expiry information.
4.  Other permitted users retrieve active stories.
5.  The viewer records a view and can react to the story.
6.  Expired stories are no longer returned as active content.

### 4. Story-like notification

1.  User A publishes an active story.
2.  User B opens the story and likes it.
3.  The backend checks that the story is active and viewable, and that
    the action is not a self-like or duplicate like.
4.  The story's likes are updated.
5.  A `story_like` notification is created for User A.
6.  The backend emits a `notification:new` event to User A's private
    Socket.IO room.
7.  User A's frontend receives the event and updates the notification
    list and unread-count indicator.
8.  User A selects the notification.
9.  The frontend navigates to the feed with the story ID and attempts to
    open that story in the story viewer.
10. If the story has expired or is no longer accessible, it cannot be
    opened.

### 5. Messaging

1.  An authenticated user establishes a Socket.IO connection using the
    application's authentication mechanism.
2.  The server identifies the connected user and joins the appropriate
    private room.
3.  The sender submits a message through the messaging workflow.
4.  The backend validates the conversation and participant permissions.
5.  The message is persisted.
6.  The recipient receives the supported real-time message event when
    connected.

## Flowcharts

### Authentication flow

``` mermaid
flowchart TD
    A([Start]) --> B[Open Connectly]
    B --> C{Has an account?}
    C -->|No| D[Complete registration form]
    D --> E[Validate registration data]
    E --> F{Valid details?}
    F -->|No| D
    F -->|Yes| G[Create user account]
    G --> H[Submit login credentials]
    C -->|Yes| H
    H --> I[Backend verifies credentials]
    I --> J{Credentials valid?}
    J -->|No| K[Show authentication error]
    K --> H
    J -->|Yes| L[Issue JWT]
    L --> M[Store token through auth utility]
    M --> N[Open protected application]
    N --> O([End])
```

### Create post flow

``` mermaid
flowchart TD
    A([Start]) --> B[Authenticated user opens composer]
    B --> C[Enter text and optionally select image]
    C --> D[Submit post]
    D --> E[Verify JWT]
    E --> F{Authenticated?}
    F -->|No| G[Return unauthorized response]
    F -->|Yes| H[Validate content and file]
    H --> I{Valid post?}
    I -->|No| J[Return validation error]
    I -->|Yes| K{Image attached?}
    K -->|Yes| L[Upload image to Cloudinary]
    K -->|No| M[Save post record]
    L --> M
    M --> N[Return created post]
    N --> O[Update feed]
    O --> P([End])
```

### Story-like notification flow

``` mermaid
flowchart TD
    A([Start]) --> B[User A publishes a story]
    B --> C[User B opens the story]
    C --> D[User B selects Like]
    D --> E[Backend validates access and story expiry]
    E --> F{Can like this story?}
    F -->|No| G[Return appropriate error]
    F -->|Yes| H{Already liked or own story?}
    H -->|Yes| I[Do not create another notification]
    H -->|No| J[Add like to story]
    J --> K[Create story_like notification]
    K --> L[Emit notification:new to owner's room]
    L --> M[Owner's client receives event]
    M --> N[Update notification list and unread badge]
    N --> O[Owner clicks notification]
    O --> P[Navigate to feed with story ID]
    P --> Q{Story still available?}
    Q -->|Yes| R[Open StoryViewer]
    Q -->|No| S[Show unavailable state]
    I --> T([End])
    R --> T
    S --> T
    G --> T
```

### High-level request lifecycle

``` mermaid
sequenceDiagram
    actor User
    participant UI as React Frontend
    participant API as Express API
    participant Auth as JWT Middleware
    participant DB as MongoDB
    participant Media as Cloudinary

    User->>UI: Perform an action
    UI->>API: Send HTTP request
    API->>Auth: Verify access token
    Auth-->>API: Authenticated user context
    API->>API: Validate input and permissions
    opt Media upload requested
        API->>Media: Upload image
        Media-->>API: Return media URL
    end
    API->>DB: Read or write application data
    DB-->>API: Return database result
    API-->>UI: JSON response
    UI-->>User: Update interface and show feedback
```

## Project Structure

The project uses separate frontend and backend applications. The
structure below is a high-level guide; retain the actual filenames and
folders in your repository if they differ.

``` text
connectly/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layouts/
│   │   │   ├── notifications/
│   │   │   └── stories/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── utils/
│   │   └── server.js
│   └── package.json
│
└── README.md
```

## Getting Started

### 1. Clone the repository

``` bash
git clone <YOUR_REPOSITORY_URL>
cd connectly
```

Replace `<YOUR_REPOSITORY_URL>` with the actual Git repository URL.

### 2. Install backend dependencies

``` bash
cd backend
npm install
```

### 3. Configure backend environment

Create a `.env` file in the backend directory. Add the variables
required by the backend configuration. A typical setup needs:

``` env
PORT=5001
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
CLIENT_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

**Important:** These are conventional example variable names. Check the
actual configuration files in `backend/src/config` and the server entry
point. If the project uses different names (for example, a different
MongoDB, JWT, CORS, or Cloudinary variable), use the exact names read by
your code. Never commit a real `.env` file or expose API secrets.

### 4. Start the backend

``` bash
npm run dev
```

The development API is configured to run on port `5001` in the current
local setup. Confirm the terminal output and health endpoint used by
your implementation.

### 5. Install frontend dependencies

Open a second terminal:

``` bash
cd frontend
npm install
```

### 6. Configure the frontend API URL

The Axios API service currently uses:

``` text
http://127.0.0.1:5001/api
```

If your `frontend/src/services/api.js` reads an environment variable
instead, create the appropriate frontend `.env` file and use the exact
variable name expected by that file. Do not put backend secrets in
frontend environment variables.

### 7. Start the frontend

``` bash
npm run dev
```

Open the local URL printed by Vite, commonly:

``` text
http://localhost:5173
```

## Environment Configuration

  -------------------------------------------------------------------------
  Variable / setting        Application             Purpose
  ------------------------- ----------------------- -----------------------
  `PORT`                    Backend                 HTTP server port

  `MONGODB_URI`             Backend                 MongoDB connection
                                                    string

  `JWT_SECRET`              Backend                 Secret used to sign and
                                                    verify tokens

  `CLIENT_URL`              Backend                 Allowed frontend
                                                    origin, if used by CORS
                                                    configuration

  `CLOUDINARY_CLOUD_NAME`   Backend                 Cloudinary account
                                                    cloud name

  `CLOUDINARY_API_KEY`      Backend                 Cloudinary API key

  `CLOUDINARY_API_SECRET`   Backend                 Cloudinary API secret

  API base URL              Frontend                Backend REST API
                                                    address
  -------------------------------------------------------------------------

The table describes common configuration values, not a guarantee of the
exact variable names in every local version. Confirm the names against
the source code before deployment.

## API Overview

The API is organized by resource. The following is a conceptual route
map; check the Express route files for the exact HTTP methods, route
prefixes, request fields, and response formats.

  -----------------------------------------------------------------------
  Resource                            Typical responsibility
  ----------------------------------- -----------------------------------
  `/api/auth`                         Registration, login, and
                                      current-user authentication

  `/api/users`                        User profile, avatar, user lookup,
                                      and search

  `/api/posts`                        Post creation, retrieval, editing,
                                      deletion, and reactions

  `/api/comments`                     Post comments

  `/api/stories`                      Story creation, retrieval, views,
                                      likes, and deletion

  `/api/notifications`                Notification list, unread count,
                                      and read status

  Messaging routes                    Conversation and message operations
  -----------------------------------------------------------------------

Most private operations require a valid JWT, supplied using the
authentication format expected by the backend.

## Data Model Overview

The application uses Mongoose models to represent persistent resources.
The conceptual relationships include:

-   **User:** account identity, profile information, and relationships
    to content.
-   **Post:** author, text content, optional image, likes, and
    timestamps.
-   **Comment:** author, associated post, content, and timestamps.
-   **Story:** author, image, optional caption, expiry information,
    views, and likes.
-   **Notification:** recipient, sender, notification type, read status,
    and optional references to related content.
-   **Message / Conversation:** messaging participants and message
    history.
-   **Saved post relationship:** association between a user and posts
    they have saved.

Actual schema fields, indexes, and relationship cardinalities should be
read from the Mongoose model files.

## Security and Validation

The application should be operated with the following safeguards:

-   Keep JWT secrets, database credentials, and Cloudinary secrets on
    the backend.
-   Use authentication middleware for private endpoints.
-   Verify resource ownership before allowing edits or deletion.
-   Validate request bodies, identifiers, and uploaded files on the
    server.
-   Restrict accepted image MIME types and file sizes.
-   Apply CORS rules for known frontend origins.
-   Avoid returning sensitive user fields in API responses.
-   Use environment variables for deployment-specific configuration.
-   Do not trust client-supplied user IDs for authorization decisions.
-   Ensure Socket.IO connections authenticate users before joining
    private rooms.

## Testing Checklist

Use separate test accounts when verifying interactions between users.

-   [ ] Register a new account and log in.
-   [ ] Verify protected routes reject unauthenticated requests.
-   [ ] Update profile information and upload an avatar.
-   [ ] Create a text-only post and an image post.
-   [ ] Edit and delete an owned post.
-   [ ] Like and unlike a post.
-   [ ] Add a comment to a post.
-   [ ] Save and unsave a post.
-   [ ] Follow and unfollow another account.
-   [ ] Search for users and open their profiles.
-   [ ] Create a story and verify it appears for an allowed viewer.
-   [ ] Verify story views and story reactions.
-   [ ] Verify an expired story is no longer available.
-   [ ] Verify notification creation and read status.
-   [ ] Verify a story-like notification arrives without a page refresh.
-   [ ] Verify clicking a story-like notification opens the related
    active story.
-   [ ] Verify repeated likes do not create duplicate notifications for
    an already-liked story.
-   [ ] Verify messaging with two authenticated accounts.
-   [ ] Check responsive layouts and light/dark themes.
-   [ ] Confirm the application handles invalid input and server errors
    gracefully.

## Future Improvements

Potential next steps for a production-oriented release:

-   Automated unit, integration, and end-to-end test suites.
-   Centralized request validation and consistent API error responses.
-   Rate limiting and abuse prevention for authentication and
    interaction endpoints.
-   More comprehensive accessibility testing.
-   CI checks for linting, tests, and production builds.
-   Production deployment with HTTPS, secure cookie/token strategy, and
    managed secrets.
-   Observability, structured logs, and error monitoring.
-   Pagination and performance review for every large collection.
-   Image optimization and upload lifecycle management.
-   User-facing privacy controls and account management tools.

## Contributing

Contributions and suggestions are welcome.

1.  Fork the repository.
2.  Create a feature branch.
3.  Make a focused change.
4.  Run the relevant checks locally.
5.  Open a pull request with a clear description and testing notes.

## License

No license has been specified in this repository documentation. Add a
`LICENSE` file and update this section before permitting reuse or
redistribution. If the project is intended to remain proprietary, state
that clearly instead of implying an open-source license.

------------------------------------------------------------------------

```{=html}
<p align="center">
```
`<strong>`{=html}Connectly --- Connect. Share.
Grow.`</strong>`{=html}`<br/>`{=html} Built as a full-stack social
application.
```{=html}
</p>
```
