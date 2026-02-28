package com.chat.app.config;

import com.chat.app.dto.Dtos;
import com.chat.app.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.*;
import java.security.Principal;
import java.time.Instant;

@Slf4j
@Component
@RequiredArgsConstructor
public class WebSocketEventListener {

    private final SimpMessagingTemplate broker;
    private final UserService userService;

    @Async
    @EventListener
    public void handleConnect(SessionConnectedEvent event) {
        String username = extractUsername(StompHeaderAccessor.wrap(event.getMessage()));
        if (username == null) return;
        userService.setOnlineStatus(username, true);
        broker.convertAndSend("/topic/presence", new Dtos.PresenceEvent(username, true, null));
        log.info("User connected: {}", username);
    }

    @Async
    @EventListener
    public void handleDisconnect(SessionDisconnectEvent event) {
        String username = extractUsername(StompHeaderAccessor.wrap(event.getMessage()));
        if (username == null) return;
        userService.setOnlineStatus(username, false);
        broker.convertAndSend("/topic/presence",
                new Dtos.PresenceEvent(username, false, Instant.now().toString()));
        log.info("User disconnected: {}", username);
    }

    private String extractUsername(StompHeaderAccessor accessor) {
        Principal p = accessor.getUser();
        return p != null ? p.getName() : null;
    }
}