# Real-Time Chat Application

A full-stack real-time chat application built with **Spring Boot 3.3.5** and **React 18**.

---

## Features

- Public and private messaging
- Typing indicators and read receipts
- File/image sharing
- User online presence tracking
- Message soft-deletion
- Chat history (last 50 messages)
- Mobile-responsive UI
- Dark mode interface

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Backend | Java 21, Spring Boot 3.3.5 |
| Security | Spring Security 6, BCrypt, Bucket4j |
| Database | PostgreSQL 15 (H2 for dev/testing) |
| Messaging | WebSocket, STOMP.js, SockJS |
| Frontend | React 18 |

---

## Prerequisites

- Java 21
- Maven 3.9+
- PostgreSQL 15

---

## Getting Started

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

### 4. Set environment variables

```bash
export DB_URL=jdbc:postgresql://localhost:5432/chatnowdb
export DB_USER=chatnow_user
export DB_PASS=chatnow123
export UPLOAD_DIR=./uploads
```

### 5. Run

```bash
./mvnw spring-boot:run
```

Open `http://localhost:8080` in your browser.

---

## Project Structure

```
Real-Time-Chat/
├── src/main/java/com/chat/app/
│   ├── config/        # Security, WebSocket, Rate Limiting
│   ├── controller/    # REST and WebSocket controllers
│   ├── dto/           # Data Transfer Objects
│   ├── model/         # JPA Entities
│   ├── repository/    # Spring Data Repositories
│   ├── service/       # Business logic
│   └── exception/     # Exception handling
├── src/main/resources/
│   ├── templates/     # HTML pages (login, register, chat)
│   ├── static/js/     # React frontend
│   └── application.properties
└── pom.xml
```

---

## Configuration

Edit `src/main/resources/application.properties`:

```properties
spring.datasource.url=${DB_URL:jdbc:postgresql://localhost:5432/chatnowdb}
spring.datasource.username=${DB_USER:chatnow_user}
spring.datasource.password=${DB_PASS:chatnow123}
app.upload.dir=${UPLOAD_DIR:./uploads}
server.servlet.session.timeout=24h
```

---

## Deployment (Nginx)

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

## License

MIT License
