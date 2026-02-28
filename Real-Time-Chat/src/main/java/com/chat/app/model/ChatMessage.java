package com.chat.app.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "messages", indexes = {
        @Index(name = "idx_msg_sender",   columnList = "sender"),
        @Index(name = "idx_msg_receiver", columnList = "receiver"),
        @Index(name = "idx_msg_created",  columnList = "createdAt"),
        @Index(name = "idx_msg_convo",    columnList = "sender, receiver")
})
@Data
@NoArgsConstructor
public class ChatMessage {

    @Id
    private String id = UUID.randomUUID().toString();

    @Column(nullable = false, length = 30)
    private String sender;

    @Column(length = 30)
    private String receiver;

    @Column(nullable = false, length = 4000)
    private String content;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MessageStatus status = MessageStatus.SENT;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MessageType type = MessageType.TEXT;

    @Column(length = 500)
    private String fileUrl;

    @Column(length = 255)
    private String fileName;

    @Column(length = 100)
    private String mimeType;

    private Long fileSizeBytes;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    private Instant readAt;

    @Column(nullable = false)
    private boolean deleted = false;

    public enum MessageType { TEXT, IMAGE, VOICE, FILE, GIF }
}