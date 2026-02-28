package com.chat.app.service;

import com.chat.app.exception.AppException;
import com.chat.app.model.ChatMessage;
import com.chat.app.model.MessageStatus;
import com.chat.app.repository.ChatMessageRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import java.time.Instant;
import java.util.Collections;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatService {

    private final ChatMessageRepository messageRepository;
    private static final int PAGE_SIZE = 50;

    @Transactional
    public ChatMessage saveMessage(ChatMessage message) {
        if (!StringUtils.hasText(message.getContent()) &&
                (message.getFileUrl() == null || message.getFileUrl().isBlank()))
            throw new AppException("Message must have content or a file attachment");
        if (message.getContent() != null && message.getContent().length() > 4000)
            throw new AppException("Message content exceeds 4000 character limit");
        message.setStatus(MessageStatus.SENT);
        return messageRepository.save(message);
    }

    @Transactional
    public void markRead(String messageId, String reader) {
        messageRepository.findById(messageId).ifPresent(msg -> {
            if (reader.equals(msg.getReceiver())) {
                msg.setStatus(MessageStatus.READ);
                msg.setReadAt(Instant.now());
                messageRepository.save(msg);
            }
        });
    }

    @Transactional(readOnly = true)
    public List<ChatMessage> getPublicHistory() {
        List<ChatMessage> msgs = messageRepository
                .findPublicMessages(PageRequest.of(0, PAGE_SIZE));
        Collections.reverse(msgs);
        return msgs;
    }

    @Transactional(readOnly = true)
    public List<ChatMessage> getPrivateHistory(String userA, String userB) {
        List<ChatMessage> msgs = messageRepository
                .findConversation(userA, userB, PageRequest.of(0, PAGE_SIZE));
        Collections.reverse(msgs);
        return msgs;
    }

    @Transactional
    public void deleteMessage(String messageId, String requestingUser) {
        int updated = messageRepository.softDelete(messageId, requestingUser);
        if (updated == 0)
            throw new AppException("Message not found or you are not the sender", HttpStatus.FORBIDDEN);
    }
}