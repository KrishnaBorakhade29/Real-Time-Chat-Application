package com.chat.app.service;

import com.chat.app.dto.Dtos;
import com.chat.app.exception.AppException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.*;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
public class FileStorageService {

    @Value("${app.upload.dir:./uploads}")
    private String uploadDir;

    @Value("${app.upload.max-size-bytes:10485760}")
    private long maxSizeBytes;

    private static final List<String> ALLOWED_TYPES = Arrays.asList(
            "image/jpeg", "image/png", "image/gif", "image/webp",
            "application/pdf", "text/plain",
            "audio/mpeg", "audio/ogg", "audio/webm", "audio/wav"
    );

    public Dtos.FileUploadResponse store(MultipartFile file, String uploaderUsername) {
        if (file == null || file.isEmpty()) throw new AppException("No file provided");
        if (file.getSize() > maxSizeBytes)
            throw new AppException("File exceeds maximum allowed size of 10 MB", HttpStatus.PAYLOAD_TOO_LARGE);

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType))
            throw new AppException("File type not allowed: " + contentType);

        String originalName = StringUtils.cleanPath(
                file.getOriginalFilename() != null ? file.getOriginalFilename() : "file");
        if (originalName.contains("..")) throw new AppException("Invalid filename");

        String extension = "";
        int dotIdx = originalName.lastIndexOf('.');
        if (dotIdx > 0) extension = originalName.substring(dotIdx);

        String storedName = UUID.randomUUID().toString() + extension;
        Path targetPath = Paths.get(uploadDir).toAbsolutePath().resolve(storedName);

        try {
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
            log.info("Stored file '{}' as '{}' for user {}", originalName, storedName, uploaderUsername);
        } catch (IOException e) {
            throw new AppException("Failed to store file. Please try again.", e);
        }

        return new Dtos.FileUploadResponse(
                storedName, originalName, "/uploads/" + storedName, contentType, file.getSize());
    }
}
