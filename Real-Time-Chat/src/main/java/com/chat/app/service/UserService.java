package com.chat.app.service;

import com.chat.app.dto.Dtos;
import com.chat.app.exception.AppException;
import com.chat.app.model.User;
import com.chat.app.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public User registerUser(Dtos.RegisterRequest req) {
        String username = req.username().trim();
        if (userRepository.existsByUsername(username))
            throw new AppException("Username '" + username + "' is already taken");
        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(req.password()));
        User saved = userRepository.save(user);
        log.info("Registered new user: {}", saved.getUsername());
        return saved;
    }

    @Transactional
    public void setOnlineStatus(String username, boolean online) {
        userRepository.findByUsername(username).ifPresent(user -> {
            user.setOnline(online);
            if (!online) user.setLastSeen(Instant.now());
            userRepository.save(user);
        });
    }

    @Transactional(readOnly = true)
    public List<User> getOnlineUsers() {
        return userRepository.findByOnlineTrueOrderByUsername();
    }

    @Transactional(readOnly = true)
    public List<User> getAllUsersExcept(String username) {
        return userRepository.findByUsernameNotOrderByUsername(username);
    }

    @Transactional(readOnly = true)
    public User findByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new AppException("User not found: " + username, HttpStatus.NOT_FOUND));
    }

    public Dtos.UserInfo toUserInfo(User user) {
        return new Dtos.UserInfo(
                user.getId(), user.getUsername(), user.getAvatarEmoji(),
                user.isOnline(),
                user.getLastSeen() != null ? user.getLastSeen().toString() : null,
                user.getStatusMessage()
        );
    }

    public List<Dtos.UserInfo> toUserInfoList(List<User> users) {
        return users.stream().map(this::toUserInfo).collect(Collectors.toList());
    }

    @Transactional
    public User updateProfile(String username, String avatarEmoji, String statusMessage) {
        User user = findByUsername(username);
        if (avatarEmoji != null && !avatarEmoji.isBlank())
            user.setAvatarEmoji(avatarEmoji.trim());
        if (statusMessage != null) {
            if (statusMessage.length() > 100)
                throw new AppException("Status message must be 100 characters or less");
            user.setStatusMessage(statusMessage.trim());
        }
        return userRepository.save(user);
    }
}