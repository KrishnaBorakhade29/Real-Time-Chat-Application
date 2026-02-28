package com.chat.app.controller;

import com.chat.app.dto.Dtos;
import com.chat.app.model.User;
import com.chat.app.service.FileStorageService;
import com.chat.app.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.security.Principal;
import java.util.List;

@Controller
@RequiredArgsConstructor
public class PageController {

    private final UserService userService;
    private final FileStorageService fileStorageService;

    @GetMapping("/chat")
    public String chatPage(Model model, Principal principal) {
        model.addAttribute("username", principal.getName());
        return "chat";
    }

    @GetMapping("/api/users/online")
    @ResponseBody
    public List<Dtos.UserInfo> getOnlineUsers(Principal principal) {
        return userService.toUserInfoList(
                userService.getOnlineUsers().stream()
                        .filter(u -> !u.getUsername().equals(principal.getName())).toList());
    }

    @GetMapping("/api/users/all")
    @ResponseBody
    public List<Dtos.UserInfo> getAllUsers(Principal principal) {
        return userService.toUserInfoList(userService.getAllUsersExcept(principal.getName()));
    }

    @PostMapping("/api/profile")
    @ResponseBody
    public Dtos.UserInfo updateProfile(
            @RequestParam(required = false) String avatarEmoji,
            @RequestParam(required = false) String statusMessage,
            Principal principal) {
        User updated = userService.updateProfile(principal.getName(), avatarEmoji, statusMessage);
        return userService.toUserInfo(updated);
    }

    @PostMapping("/api/upload")
    @ResponseBody
    public Dtos.FileUploadResponse uploadFile(
            @RequestParam("file") MultipartFile file, Principal principal) {
        return fileStorageService.store(file, principal.getName());
    }
}