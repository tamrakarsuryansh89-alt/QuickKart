package com.quickkart.service;

import com.quickkart.dto.ForgotPasswordRequest;
import com.quickkart.dto.ResetPasswordRequest;
import com.quickkart.model.PasswordResetToken;
import com.quickkart.model.User;
import com.quickkart.repository.PasswordResetTokenRepository;
import com.quickkart.repository.UserRepository;
import com.quickkart.security.TokenHasher;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;

@Service
public class PasswordResetService {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);
    private static final String GENERIC_FORGOT_MESSAGE =
            "If an account exists for that email, a reset link is on its way.";
    private static final String INVALID_RESET_MESSAGE =
            "This reset link is invalid or has expired.";

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final AuthService authService;
    private final PasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;
    private final SecureRandom secureRandom = new SecureRandom();

    private final long resetExpirationMillis;
    private final String publicUrl;
    private final String mailFrom;

    public PasswordResetService(
            UserRepository userRepository,
            PasswordResetTokenRepository passwordResetTokenRepository,
            AuthService authService,
            PasswordEncoder passwordEncoder,
            JavaMailSender mailSender,
            @Value("${app.password-reset-expiration}") long resetExpirationMillis,
            @Value("${app.public-url}") String publicUrl,
            @Value("${app.mail.from}") String mailFrom) {
        this.userRepository = userRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.authService = authService;
        this.passwordEncoder = passwordEncoder;
        this.mailSender = mailSender;
        this.resetExpirationMillis = resetExpirationMillis;
        this.publicUrl = publicUrl;
        this.mailFrom = mailFrom;
    }

    public String forgotPassword(ForgotPasswordRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        Optional<User> user = userRepository.findByEmail(email);

        if (user.isPresent()) {
            String rawToken = generateRawToken();
            PasswordResetToken stored = new PasswordResetToken();
            stored.setUserId(user.get().getId());
            stored.setTokenHash(TokenHasher.sha256(rawToken));
            stored.setExpiresAt(Instant.now().plusMillis(resetExpirationMillis));
            stored.setCreatedAt(Instant.now());
            passwordResetTokenRepository.save(stored);

            sendResetEmail(email, rawToken);
        }

        return GENERIC_FORGOT_MESSAGE;
    }

    public void resetPassword(ResetPasswordRequest request) {
        String tokenHash = TokenHasher.sha256(request.getToken().trim());

        PasswordResetToken stored = passwordResetTokenRepository
                .findByTokenHash(tokenHash)
                .orElseThrow(() -> new IllegalArgumentException(INVALID_RESET_MESSAGE));

        if (stored.getUsedAt() != null
                || stored.getExpiresAt() == null
                || stored.getExpiresAt().isBefore(Instant.now())) {
            throw new IllegalArgumentException(INVALID_RESET_MESSAGE);
        }

        User user = userRepository.findById(stored.getUserId())
                .orElseThrow(() -> new IllegalArgumentException(INVALID_RESET_MESSAGE));

        user.setPassword(passwordEncoder.encode(request.getPassword()));
        userRepository.save(user);

        stored.setUsedAt(Instant.now());
        passwordResetTokenRepository.save(stored);

        authService.revokeAllSessions(user.getId());
    }

    private String generateRawToken() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private void sendResetEmail(String email, String rawToken) {
        String base = publicUrl.endsWith("/")
                ? publicUrl.substring(0, publicUrl.length() - 1)
                : publicUrl;
        String link = base + "/reset-password?token=" + rawToken;

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(mailFrom);
            message.setTo(email);
            message.setSubject("Reset your QuickKart password");
            long minutes = Math.max(1, resetExpirationMillis / 60_000);
            message.setText(
                    "Use this link to choose a new password. It expires in "
                            + minutes
                            + " minutes.\n\n"
                            + link
                            + "\n\nIf you did not request this, you can ignore this email."
            );
            mailSender.send(message);
        } catch (MailException exception) {
            log.warn("Could not send password reset email to {}: {}", email, exception.getMessage());
        }
    }
}
