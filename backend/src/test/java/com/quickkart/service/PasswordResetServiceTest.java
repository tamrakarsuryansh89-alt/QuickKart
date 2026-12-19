package com.quickkart.service;

import com.quickkart.dto.ForgotPasswordRequest;
import com.quickkart.dto.ResetPasswordRequest;
import com.quickkart.model.PasswordResetToken;
import com.quickkart.model.User;
import com.quickkart.repository.PasswordResetTokenRepository;
import com.quickkart.repository.UserRepository;
import com.quickkart.security.TokenHasher;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Mock
    private AuthService authService;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JavaMailSender mailSender;

    private PasswordResetService passwordResetService;
    private User user;

    @BeforeEach
    void setUp() {
        passwordResetService = new PasswordResetService(
                userRepository,
                passwordResetTokenRepository,
                authService,
                passwordEncoder,
                mailSender,
                1_800_000L,
                "http://localhost:5174",
                "noreply@quickkart.test"
        );

        user = new User("Ada", "ada@quickkart.test", "old-hash");
        user.setId("user-1");
    }

    @Test
    void forgotPasswordIsGenericWhenUserIsUnknown() {
        when(userRepository.findByEmail("missing@quickkart.test")).thenReturn(Optional.empty());

        String message = passwordResetService.forgotPassword(
                new ForgotPasswordRequest("missing@quickkart.test")
        );

        assertEquals("If an account exists for that email, a reset link is on its way.", message);
        verify(passwordResetTokenRepository, never()).save(any());
        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void forgotPasswordStoresHashedTokenAndEmailsLink() {
        when(userRepository.findByEmail("ada@quickkart.test")).thenReturn(Optional.of(user));
        when(passwordResetTokenRepository.save(any(PasswordResetToken.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        passwordResetService.forgotPassword(new ForgotPasswordRequest("ada@quickkart.test"));

        ArgumentCaptor<PasswordResetToken> tokenCaptor = ArgumentCaptor.forClass(PasswordResetToken.class);
        verify(passwordResetTokenRepository).save(tokenCaptor.capture());
        assertNotNull(tokenCaptor.getValue().getTokenHash());
        assertEquals("user-1", tokenCaptor.getValue().getUserId());

        ArgumentCaptor<SimpleMailMessage> mailCaptor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(mailCaptor.capture());
        assertEquals("ada@quickkart.test", mailCaptor.getValue().getTo()[0]);
        assertNotNull(mailCaptor.getValue().getText());
    }

    @Test
    void resetPasswordUpdatesHashAndRevokesSessions() {
        String rawToken = "reset-token";
        PasswordResetToken stored = new PasswordResetToken();
        stored.setUserId("user-1");
        stored.setTokenHash(TokenHasher.sha256(rawToken));
        stored.setExpiresAt(Instant.now().plusSeconds(600));

        when(passwordResetTokenRepository.findByTokenHash(TokenHasher.sha256(rawToken)))
                .thenReturn(Optional.of(stored));
        when(userRepository.findById("user-1")).thenReturn(Optional.of(user));
        when(passwordEncoder.encode("newpass12")).thenReturn("new-hash");

        passwordResetService.resetPassword(new ResetPasswordRequest(rawToken, "newpass12"));

        assertEquals("new-hash", user.getPassword());
        assertNotNull(stored.getUsedAt());
        verify(userRepository).save(user);
        verify(authService).revokeAllSessions("user-1");
    }

    @Test
    void resetPasswordRejectsExpiredToken() {
        String rawToken = "reset-token";
        PasswordResetToken stored = new PasswordResetToken();
        stored.setUserId("user-1");
        stored.setTokenHash(TokenHasher.sha256(rawToken));
        stored.setExpiresAt(Instant.now().minusSeconds(10));

        when(passwordResetTokenRepository.findByTokenHash(TokenHasher.sha256(rawToken)))
                .thenReturn(Optional.of(stored));

        assertThrows(
                IllegalArgumentException.class,
                () -> passwordResetService.resetPassword(new ResetPasswordRequest(rawToken, "newpass12"))
        );
        verify(authService, never()).revokeAllSessions(any());
    }
}
