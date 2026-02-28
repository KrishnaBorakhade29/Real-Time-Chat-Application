# Real-Time Chat Application

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)](#)
[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](#)
[![Java](https://img.shields.io/badge/java-21-orange.svg)](#)
[![Spring Boot](https://img.shields.io/badge/spring--boot-3.3.5-red.svg)](#)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](#)

A full-stack real-time chat application built with **Spring Boot 3.3.5** and **React 18**. This project features instant messaging, private conversations, file sharing, user presence tracking, and enterprise-grade security.

---

## 📌 Table of Contents

1.  [Features](#-features)
2.  [Architecture Overview](#-architecture-overview)
3.  [Tech Stack](#-tech-stack)
4.  [Prerequisites](#-prerequisites)
5.  [Project Structure](#-project-structure)
6.  [Getting Started](#-getting-started)
7.  [Database Setup](#-database-setup)
8.  [Configuration](#-configuration)
9.  [Security](#-security)
10. [WebSocket](#-websocket)
11. [API Reference](#-api-reference)
12. [Frontend](#-frontend)
13. [Running the Application](#-running-the-application)
14. [Testing](#-testing)
15. [Deployment](#-deployment)
16. [Troubleshooting](#-troubleshooting)
17. [Contributing](#-contributing)
18. [License](#-license)

---

## ✨ Features

### 💬 Real-time Messaging
- **Public Chat** – Broadcast messages to all connected users.
- **Private Messaging** – One-on-one conversations using Spring User Destinations.
- **Typing Indicators** – Live feedback when someone is typing, with auto-timeout.
- **Read Receipts** – Message lifecycle: `SENDING → SENT → DELIVERED → READ`.
- **Soft Deletion** – Delete your own messages; deletion syncs instantly to all recipients.
- **Chat History** – Loads the last 50 messages for both public and private chats.
- **Mobile-Adaptive UI** – Smart layout switching between sidebar and chat view on mobile.

### 🛡️ Security
- **Spring Security** with BCrypt password hashing (cost factor: 12).
- **Rate Limiting** via Bucket4j — IP-based throttling to prevent brute-force attacks.
- **CSRF Protection** — Tokens injected into React for all state-changing requests.
- **Content Security Policy** — Strict CSP headers to mitigate XSS.
- **Safe File Uploads** — MIME-type validation, 10MB size limit, and path-traversal protection.
- **Session Security** — 24-hour timeout with HttpOnly and SameSite cookie attributes.

### 🎨 UI/UX
- Fully responsive and mobile-friendly design.
- Built-in emoji picker with large emoji rendering for emoji-only messages.
- Image previews with full-screen lightbox.
- Toast notifications for system events and errors.
- Dark-mode interface.
- Real-time online badges and "Last seen" timestamps.

---

## 🏗️ Architecture Overview

```text
                          +-----------------------+
                          |     Load Balancer     |
                          |  (Nginx / SSL Term)   |
                          +-----------+-----------+
                                      |
                                      v
+------------------+    +-------------+-------------+    +------------------+
|     Browser      |<-->|      Spring Boot          |<-->|    PostgreSQL    |
| (React + STOMP)  |    |  (Web + WebSocket)        |    |  (Users + Msgs)  |
+------------------+    +-------------+-------------+    +------------------+
                                      |
                                      v
                          +-----------------------+
                          |      File System      |
                          |   (Uploaded Media)    |
                          +-----------------------+
```

### Data Flow

**Authentication:** Requests pass through `RateLimitFilter` → `UsernamePasswordAuthenticationFilter` → session cookie issued on success.

**Sending a Message:**
1. React dispatches optimistic UI update.
2. STOMP frame sent to `/app/private-message`.
3. `ChatController` enriches and passes to `ChatService`.
4. Saved to PostgreSQL, routed to `/user/{receiver}/queue/private`.

**File Upload:**
1. React uploads via `POST /api/upload`.
2. `FileStorageService` validates MIME type and file size.
3. File saved with UUID name; URL returned and sent as a WebSocket message.

---

## 💻 Tech Stack

| Layer | Technology | Version |
| :--- | :--- | :--- |
| Backend | Java | 21 |
| Backend | Spring Boot | 3.3.5 |
| Security | Spring Security | 6.3 |
| Database | PostgreSQL | 15 |
| Database | H2 (dev/test) | 2.2 |
| Persistence | Hibernate | 6.5 |
| Messaging | STOMP.js | 2.3.3 |
| Messaging | SockJS | 1.6 |
| Rate Limiting | Bucket4j | 8.7.0 |
| Frontend | React | 18.2 |

---

## 📋 Prerequisites

- **Java 21** (LTS)
- **Maven 3.9+**
- **PostgreSQL 15**
- Minimum 2GB RAM (4GB recommended for building)

---

## 📂 Project Structure

```
Real-Time-Chat/
├── src/
│   ├── main/
│   │   ├── java/com/chat/app/
│   │   │   ├── config/         # Security, WebSocket, Rate Limit config
│   │   │   ├── controller/     # REST and WebSocket controllers
│   │   │   ├── dto/            # Java Records for STOMP payloads
│   │   │   ├── model/          # JPA Entities
│   │   │   ├── repository/     # Spring Data JPA Repositories
│   │   │   ├── service/        # Business logic
│   │   │   └── exception/      # Global exception handling
│   │   └── resources/
│   │       ├── templates/      # Thymeleaf HTML (login, register, chat)
│   │       ├── static/js/      # React frontend (chat.js)
│   │       └── application.properties
│   └── test/
├── uploads/                    # Uploaded media files
└── pom.xml
```

---

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-username/Real-Time-Chat-Application.git
cd Real-Time-Chat-Application/Real-Time-Chat
```

### 2. Create upload directory

```bash
mkdir -p ./uploads
```

### 3. Set up the database

```bash
psql -U postgres
```

```sql
CREATE DATABASE chatnowdb;
CREATE USER chatnow_user WITH PASSWORD 'chatnow123';
GRANT ALL PRIVILEGES ON DATABASE chatnowdb TO chatnow_user;
\q
```

### 4. Configure environment variables

```bash
export DB_URL=jdbc:postgresql://localhost:5432/chatnowdb
export DB_USER=chatnow_user
export DB_PASS=chatnow123
export UPLOAD_DIR=./uploads
```

### 5. Run the application

```bash
./mvnw spring-boot:run
```

Visit `http://localhost:8080` in your browser.

---

## 🗄️ Database Setup

The application uses **PostgreSQL 15** in production and **H2** for local development/testing.

### Key Schema Details
- Message IDs use `UUID` for flexibility.
- Composite index `idx_msg_convo` on `(sender, receiver)` for fast private chat queries.
- `idx_msg_created` for chronological sorting.

### HikariCP Connection Pool
```properties
spring.datasource.hikari.maximum-pool-size=20
spring.datasource.hikari.minimum-idle=5
spring.datasource.hikari.idle-timeout=300000
```

---

## ⚙️ Configuration

Edit `src/main/resources/application.properties`:

```properties
# Database
spring.datasource.url=${DB_URL:jdbc:postgresql://localhost:5432/chatnowdb}
spring.datasource.username=${DB_USER:chatnow_user}
spring.datasource.password=${DB_PASS:chatnow123}

# File Storage
app.upload.dir=${UPLOAD_DIR:./uploads}

# Session
server.servlet.session.timeout=24h
```

---

## 🔐 Security

### BCrypt
Password hashing uses cost factor 12 (~250ms per hash), providing strong resistance against brute-force attacks.

### CSRF
The CSRF token is exposed to React via cookie/meta tag. All `POST` requests include the `X-CSRF-TOKEN` header.

### Rate Limiting
The `RateLimitFilter` maintains per-IP token buckets:
- **10 tokens** refilled every minute.
- **1 token** consumed per `/login` attempt.
- IP blocked for the remainder of the minute when exhausted.

---

## 📡 WebSocket

### Client Subscriptions (on connect)

| Destination | Purpose |
| :--- | :--- |
| `/topic/public` | Global chat messages |
| `/topic/presence` | Online/offline status updates |
| `/user/queue/private` | Direct messages |
| `/user/queue/typing` | Typing indicators |

### Heartbeat
Configured at 10-second intervals to prevent proxy timeouts during idle periods.

---

## 📖 API Reference

### REST Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/register` | Register a new user |
| `POST` | `/login` | Authenticate |
| `GET` | `/api/messages/private/{username}` | Fetch last 50 private messages |
| `POST` | `/api/upload` | Upload a file (max 10MB) |

### WebSocket Frames

**Send a private message:**
```json
DESTINATION: /app/private-message
{"receiver": "bob", "content": "Hey Bob!", "type": "TEXT"}
```

**Receive a typing event:**
```json
DESTINATION: /user/queue/typing
{"sender": "alice", "typing": true}
```

---

## 🎨 Frontend

The frontend is a single-file **React 18** app (`chat.js`) using `useReducer` for state management. It handles:
- WebSocket connection with auto-reconnect (exponential backoff).
- Optimistic UI updates for sent messages.
- Deduplication via a `Set` of message IDs.
- Mobile navigation state switching between sidebar and chat view.

---

## 💻 Running the Application

### IntelliJ IDEA
1. File → New → Project from Existing Sources → Select `pom.xml`.
2. Set Project SDK to Java 21.
3. Create a Spring Boot run configuration for `RealTimeChatApplication`.
4. Add `UPLOAD_DIR=./uploads` to environment variables.

### Access from Mobile (Local Network)
```bash
./mvnw spring-boot:run -Dspring-boot.run.arguments=--server.address=0.0.0.0
```
Then open `http://<YOUR_LOCAL_IP>:8080` on your phone.

---

## 🧪 Testing

### Manual Tests

| Step | Action | Expected |
| :--- | :--- | :--- |
| 1 | Register a new user | Redirect to login |
| 2 | Login | Redirect to `/chat` |
| 3 | Open Global Chat | See message history |
| 4 | Upload a 12MB file | Error: "File exceeds 10 MB" |
| 5 | Send a message | Bubble appears with tick |
| 6 | Open two tabs, send message | Both tabs receive it |

---

## 🚢 Deployment

### Production Checklist
- [ ] Set `spring.jpa.hibernate.ddl-auto=validate`
- [ ] Set `server.servlet.session.cookie.secure=true`
- [ ] Use a strong database password
- [ ] Point `app.upload.dir` to a persistent volume
- [ ] Enable GZIP for JS bundles

### Nginx Reverse Proxy

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

---

## 🛠️ Troubleshooting

| Error | Cause | Fix |
| :--- | :--- | :--- |
| `No TaskScheduler for heartbeat` | Config mismatch | Ensure `WebSocketConfig` has a `TaskScheduler` bean |
| `403 Forbidden on API call` | Missing CSRF token | Pass `X-CSRF-TOKEN` header in request |
| `H2 console not accessible` | Security filter blocking | Allow `/h2-console/**` in `SecurityConfig` |
| `Typing indicator stuck` | Network disconnect | Frontend has a 5s fallback timeout |
| `BCrypt slow on startup` | Entropy on Linux | Use `-Djava.security.egd=file:/dev/urandom` |

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository.
2. Create a new branch: `git checkout -b feature/your-feature`.
3. Make your changes and write tests.
4. Submit a pull request with a clear description.

---

## 📄 License

This project is licensed under the **MIT License** — feel free to use, modify, and distribute.
