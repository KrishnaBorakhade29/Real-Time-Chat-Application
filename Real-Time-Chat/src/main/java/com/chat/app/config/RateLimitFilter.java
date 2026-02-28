package com.chat.app.config;

import io.github.bucket4j.*;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    @Value("${app.rate-limit.register.capacity:10}")
    private int registerCapacity;
    @Value("${app.rate-limit.register.refill-per-minute:5}")
    private int registerRefill;
    @Value("${app.rate-limit.login.capacity:20}")
    private int loginCapacity;
    @Value("${app.rate-limit.login.refill-per-minute:10}")
    private int loginRefill;

    private final Map<String, Bucket> loginBuckets    = new ConcurrentHashMap<>();
    private final Map<String, Bucket> registerBuckets = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String path   = request.getRequestURI();
        String method = request.getMethod();

        if ("POST".equalsIgnoreCase(method) && (path.equals("/login") || path.equals("/register"))) {
            String ip = getClientIp(request);
            Bucket bucket = path.equals("/login")
                    ? loginBuckets.computeIfAbsent(ip, k -> buildBucket(loginCapacity, loginRefill))
                    : registerBuckets.computeIfAbsent(ip, k -> buildBucket(registerCapacity, registerRefill));

            if (!bucket.tryConsume(1)) {
                log.warn("Rate limit exceeded for IP {} on {}", ip, path);
                response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.getWriter().write("{\"message\": \"Too many requests. Please wait before trying again.\"}");
                return;
            }
        }
        chain.doFilter(request, response);
    }

    private Bucket buildBucket(int capacity, int refillPerMinute) {
        Bandwidth limit = Bandwidth.builder()
                .capacity(capacity)
                .refillGreedy(refillPerMinute, Duration.ofMinutes(1))
                .build();
        return Bucket.builder().addLimit(limit).build();
    }

    private String getClientIp(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) return xff.split(",")[0].trim();
        return request.getRemoteAddr();
    }
}