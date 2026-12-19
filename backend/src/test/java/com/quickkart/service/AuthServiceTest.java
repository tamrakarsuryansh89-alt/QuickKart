package com.quickkart.service;

import com.quickkart.dto.AuthResponse;
import com.quickkart.dto.LoginRequest;
import com.quickkart.dto.RegisterRequest;
import com.quickkart.exception.InvalidTokenException;
import com.quickkart.model.RefreshToken;
import com.quickkart.model.User;
import com.quickkart.repository.RefreshTokenRepository;
import com.quickkart.repository.UserRepository;
import com.quickkart.security.JwtService;
import com.quickkart.security.TokenHasher;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private JwtService jwtService;

    private AuthService authService;
    private User user;

    @BeforeEach
    void setUp() {
        authService = new AuthService(
                userRepository,
                refreshTokenRepository,
                passwordEncoder,
                authenticationManager,
                jwtService
        );

        user = new User("Ada", "ada@quickkart.test", "hashed");
        user.setId("user-1");
        user.setRole("CUSTOMER");
    }

    @Test
    void registerIssuesAccessAndRefreshTokens() {
        RegisterRequest request = new RegisterRequest("Ada", "ada@quickkart.test", "password1");

        when(userRepository.existsByEmail("ada@quickkart.test")).thenReturn(false);
        when(passwordEncoder.encode("password1")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId("user-1");
            return saved;
        });
        stubTokenIssue("access-1", "jti-1", "refresh-1");

        AuthResponse response = authService.register(request);

        assertEquals("access-1", response.getToken());
        assertEquals("refresh-1", response.getRefreshToken());
        assertEquals("ada@quickkart.test", response.getEmail());
        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    void loginIssuesTokenPair() {
        LoginRequest request = new LoginRequest("ada@quickkart.test", "password1");

        when(userRepository.findByEmail("ada@quickkart.test")).thenReturn(Optional.of(user));
        stubTokenIssue("access-2", "jti-2", "refresh-2");

        AuthResponse response = authService.login(request);

        assertEquals("access-2", response.getToken());
        assertEquals("refresh-2", response.getRefreshToken());
        verify(authenticationManager).authenticate(any());
    }

    @Test
    void refreshRotatesRefreshTokenAndRevokesTheOldOne() {
        String presented = "refresh-old";
        RefreshToken stored = activeRefresh("jti-old", presented);

        when(jwtService.isRefreshTokenValid(presented)).thenReturn(true);
        when(jwtService.extractJti(presented)).thenReturn("jti-old");
        when(refreshTokenRepository.findByJti("jti-old")).thenReturn(Optional.of(stored));
        when(userRepository.findById("user-1")).thenReturn(Optional.of(user));
        stubTokenIssue("access-new", "jti-new", "refresh-new");

        AuthResponse response = authService.refresh(presented);

        assertEquals("access-new", response.getToken());
        assertEquals("refresh-new", response.getRefreshToken());

        ArgumentCaptor<RefreshToken> captor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository, times(2)).save(captor.capture());
        RefreshToken revoked = captor.getAllValues().stream()
                .filter(token -> "jti-old".equals(token.getJti()))
                .findFirst()
                .orElseThrow();
        assertNotNull(revoked.getRevokedAt());
        assertNotNull(revoked.getReplacedByJti());
    }

    @Test
    void reuseOfRevokedRefreshTokenRevokesAllSessions() {
        String presented = "refresh-old";
        RefreshToken stored = activeRefresh("jti-old", presented);
        stored.setRevokedAt(Instant.now());

        RefreshToken other = activeRefresh("jti-other", "refresh-other");
        other.setUserId("user-1");

        when(jwtService.isRefreshTokenValid(presented)).thenReturn(true);
        when(jwtService.extractJti(presented)).thenReturn("jti-old");
        when(refreshTokenRepository.findByJti("jti-old")).thenReturn(Optional.of(stored));
        when(refreshTokenRepository.findByUserIdAndRevokedAtIsNull("user-1"))
                .thenReturn(List.of(other));

        assertThrows(InvalidTokenException.class, () -> authService.refresh(presented));

        verify(refreshTokenRepository).saveAll(List.of(other));
        assertNotNull(other.getRevokedAt());
        verify(jwtService, never()).generateAccessToken(any());
    }

    @Test
    void logoutRevokesThePresentedRefreshToken() {
        String presented = "refresh-live";
        RefreshToken stored = activeRefresh("jti-live", presented);

        when(jwtService.isRefreshTokenValid(presented)).thenReturn(true);
        when(jwtService.extractJti(presented)).thenReturn("jti-live");
        when(refreshTokenRepository.findByJti("jti-live")).thenReturn(Optional.of(stored));

        authService.logout(presented);

        assertNotNull(stored.getRevokedAt());
        verify(refreshTokenRepository).save(stored);
    }

    @Test
    void logoutOfUnknownTokenDoesNotFail() {
        when(jwtService.isRefreshTokenValid("missing")).thenReturn(false);
        when(jwtService.extractTokenType("missing")).thenThrow(new IllegalArgumentException("bad token"));
        when(refreshTokenRepository.findByTokenHash(anyString())).thenReturn(Optional.empty());

        authService.logout("missing");

        verify(refreshTokenRepository, never()).save(any());
    }

    private void stubTokenIssue(String access, String jti, String refresh) {
        when(jwtService.generateAccessToken(any(User.class))).thenReturn(access);
        when(jwtService.generateRefreshToken(any(User.class), anyString())).thenReturn(refresh);
        when(jwtService.getRefreshExpirationMillis()).thenReturn(60_000L);
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(invocation -> {
            RefreshToken token = invocation.getArgument(0);
            if (token.getJti() == null) {
                token.setJti(jti);
            }
            return token;
        });
    }

    private RefreshToken activeRefresh(String jti, String rawToken) {
        RefreshToken stored = new RefreshToken();
        stored.setJti(jti);
        stored.setUserId("user-1");
        stored.setTokenHash(TokenHasher.sha256(rawToken));
        stored.setExpiresAt(Instant.now().plusSeconds(3600));
        stored.setCreatedAt(Instant.now());
        return stored;
    }
}
