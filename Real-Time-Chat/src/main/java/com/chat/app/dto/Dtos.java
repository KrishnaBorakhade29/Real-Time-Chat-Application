package com.chat.app.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class Dtos {

    private Dtos() {}

    public record RegisterRequest(
            @NotBlank(message = "Username is required")
            @Size(min = 3, max = 30, message = "Username must be 3–30 characters")
            @Pattern(regexp = "^[a-zA-Z0-9_]+$", message = "Username may only contain letters, numbers, and underscores")
            String username,

            @NotBlank(message = "Password is required")
            @Size(min = 6, max = 72, message = "Password must be 6–72 characters")
            String password
    ) {}

    public record TypingEvent(String sender, String receiver, boolean typing) {}

    public record PresenceEvent(String username, boolean online, String lastSeen) {}

    public record ReadReceiptEvent(String messageId, String reader, String sender) {}

    public record UserInfo(
            Long id, String username, String avatarEmoji,
            boolean online, String lastSeen, String statusMessage
    ) {}

    public record ErrorResponse(String message) {}

    public record FileUploadResponse(
            String fileId, String fileName, String fileUrl, String mimeType, long sizeBytes
    ) {}
}