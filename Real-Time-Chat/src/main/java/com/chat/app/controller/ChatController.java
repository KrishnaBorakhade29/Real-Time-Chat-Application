package com.chat.app.controller;

import com.chat.app.dto.Dtos;
import com.chat.app.model.ChatMessage;
import com.chat.app.service.ChatService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.List;

@Slf4j
@Controller
@RequiredArgsConstructor
public class ChatController {

    private final SimpMessagingTemplate broker;
    private final ChatService chatService;

    @MessageMapping("/sendMessage")
    @SendTo("/topic/public")
    public ChatMessage sendPublicMessage(ChatMessage message, Principal principal) {
        message.setSender(principal.getName());
        message.setReceiver(null);
        return chatService.saveMessage(message);
    }

    @MessageMapping("/private-message")
    public void sendPrivateMessage(ChatMessage message, Principal principal) {
        message.setSender(principal.getName());
        if (message.getReceiver() == null || message.getReceiver().isBlank()) return;
        ChatMessage saved = chatService.saveMessage(message);
        broker.convertAndSendToUser(message.getReceiver(), "/queue/private", saved);
        broker.convertAndSendToUser(principal.getName(), "/queue/private", saved);
    }

    @MessageMapping("/typing")
    public void handleTyping(Dtos.TypingEvent event, Principal principal) {
        Dtos.TypingEvent enriched = new Dtos.TypingEvent(
                principal.getName(), event.receiver(), event.typing());
        if (event.receiver() != null && !event.receiver().isBlank())
            broker.convertAndSendToUser(event.receiver(), "/queue/typing", enriched);
        else
            broker.convertAndSend("/topic/typing", enriched);
    }

    @MessageMapping("/read")
    public void handleReadReceipt(Dtos.ReadReceiptEvent event, Principal principal) {
        chatService.markRead(event.messageId(), principal.getName());
        broker.convertAndSendToUser(event.sender(), "/queue/read",
                new Dtos.ReadReceiptEvent(event.messageId(), principal.getName(), event.sender()));
    }

    @MessageMapping("/delete-message")
    public void handleDeleteMessage(DeleteRequest req, Principal principal) {
        chatService.deleteMessage(req.messageId(), principal.getName());
        DeletedEvent evt = new DeletedEvent(req.messageId(), principal.getName());
        if (req.receiver() != null && !req.receiver().isBlank()) {
            broker.convertAndSendToUser(req.receiver(), "/queue/deleted", evt);
            broker.convertAndSendToUser(principal.getName(), "/queue/deleted", evt);
        } else {
            broker.convertAndSend("/topic/deleted", evt);
        }
    }

    @GetMapping("/api/messages/public")
    @ResponseBody
    public List<ChatMessage> getPublicHistory() {
        return chatService.getPublicHistory();
    }

    @GetMapping("/api/messages/private/{other}")
    @ResponseBody
    public List<ChatMessage> getPrivateHistory(@PathVariable String other, Principal principal) {
        return chatService.getPrivateHistory(principal.getName(), other);
    }

    record DeleteRequest(String messageId, String receiver) {}
    record DeletedEvent(String messageId, String deletedBy) {}
}