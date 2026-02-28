package com.chat.app.repository;

import com.chat.app.model.ChatMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, String> {

    @Query("SELECT m FROM ChatMessage m WHERE m.receiver IS NULL AND m.deleted = false ORDER BY m.createdAt DESC")
    List<ChatMessage> findPublicMessages(Pageable pageable);

    @Query("""
        SELECT m FROM ChatMessage m
        WHERE m.deleted = false
          AND m.receiver IS NOT NULL
          AND ((m.sender = :a AND m.receiver = :b)
            OR (m.sender = :b AND m.receiver = :a))
        ORDER BY m.createdAt DESC
        """)
    List<ChatMessage> findConversation(
            @Param("a") String userA,
            @Param("b") String userB,
            Pageable pageable
    );

    @Modifying
    @Transactional
    @Query("UPDATE ChatMessage m SET m.deleted = true WHERE m.id = :id AND m.sender = :sender")
    int softDelete(@Param("id") String id, @Param("sender") String sender);
}