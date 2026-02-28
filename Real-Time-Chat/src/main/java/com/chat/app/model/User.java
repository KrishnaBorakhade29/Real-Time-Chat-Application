package com.chat.app.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.Instant;

@Entity
@Table(name = "users", indexes = {
        @Index(name = "idx_user_username", columnList = "username", unique = true)
})
@Data
@NoArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false, length = 30)
    private String username;

    @Column(nullable = false)
    private String password;

    @Column(length = 10)
    private String avatarEmoji = "👤";

    @Column(nullable = false)
    private boolean online = false;

    private Instant lastSeen;

    @Column(length = 100)
    private String statusMessage = "Hey there! I am using ChatNow.";

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();
}