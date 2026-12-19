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

import io.jsonwebtoken.JwtException;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class AuthService {

    static final String SESSION_EXPIRED_MESSAGE = "Session expired. Please sign in again.";

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    public AuthResponse register(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email is already registered");
        }

        User user = new User(
                request.getName().trim(),
                email,
                passwordEncoder.encode(request.getPassword())
        );

        user.setRole("CUSTOMER");

        User savedUser = userRepository.save(user);

        return issueTokenPair(savedUser);
    }

    public AuthResponse login(LoginRequest request) {
        String email = request.getEmail().trim().toLowerCase();

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        email,
                        request.getPassword()
                )
        );

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        return issueTokenPair(user);
    }

    public AuthResponse refresh(String refreshTokenValue) {
        RefreshToken stored = resolveRefreshToken(refreshTokenValue);

        if (stored.getRevokedAt() != null) {
            revokeAllSessions(stored.getUserId());
            throw new InvalidTokenException(SESSION_EXPIRED_MESSAGE);
        }

        if (stored.getExpiresAt() == null
                || stored.getExpiresAt().isBefore(Instant.now())
                || !jwtService.isRefreshTokenValid(refreshTokenValue)) {
            revokeSession(stored);
            throw new InvalidTokenException(SESSION_EXPIRED_MESSAGE);
        }

        User user = userRepository.findById(stored.getUserId())
                .orElseThrow(() -> new InvalidTokenException(SESSION_EXPIRED_MESSAGE));

        String newJti = UUID.randomUUID().toString();
        String newRefreshToken = jwtService.generateRefreshToken(user, newJti);
        RefreshToken replacement = persistRefreshToken(user, newJti, newRefreshToken);

        stored.setRevokedAt(Instant.now());
        stored.setReplacedByJti(replacement.getJti());
        refreshTokenRepository.save(stored);

        return toAuthResponse(user, jwtService.generateAccessToken(user), newRefreshToken);
    }

    public void logout(String refreshTokenValue) {
        if (refreshTokenValue == null || refreshTokenValue.isBlank()) {
            return;
        }

        try {
            RefreshToken stored = resolveRefreshToken(refreshTokenValue);
            if (stored.getRevokedAt() == null) {
                revokeSession(stored);
            }
        } catch (InvalidTokenException ignored) {
            // Logout is idempotent: an unknown token is already unusable.
        }
    }

    public void revokeAllSessions(String userId) {
        List<RefreshToken> active =
                refreshTokenRepository.findByUserIdAndRevokedAtIsNull(userId);
        Instant now = Instant.now();

        for (RefreshToken token : active) {
            token.setRevokedAt(now);
        }

        if (!active.isEmpty()) {
            refreshTokenRepository.saveAll(active);
        }
    }

    AuthResponse issueTokenPair(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String jti = UUID.randomUUID().toString();
        String refreshToken = jwtService.generateRefreshToken(user, jti);
        persistRefreshToken(user, jti, refreshToken);
        return toAuthResponse(user, accessToken, refreshToken);
    }

    private RefreshToken persistRefreshToken(User user, String jti, String refreshToken) {
        RefreshToken stored = new RefreshToken();
        stored.setJti(jti);
        stored.setUserId(user.getId());
        stored.setTokenHash(TokenHasher.sha256(refreshToken));
        stored.setExpiresAt(Instant.now().plusMillis(jwtService.getRefreshExpirationMillis()));
        stored.setCreatedAt(Instant.now());
        return refreshTokenRepository.save(stored);
    }

    private RefreshToken resolveRefreshToken(String refreshTokenValue) {
        if (refreshTokenValue == null || refreshTokenValue.isBlank()) {
            throw new InvalidTokenException(SESSION_EXPIRED_MESSAGE);
        }

        String jti = null;

        try {
            if (jwtService.isRefreshTokenValid(refreshTokenValue)
                    || JwtService.TYPE_REFRESH.equals(jwtService.extractTokenType(refreshTokenValue))) {
                jti = jwtService.extractJti(refreshTokenValue);
            }
        } catch (JwtException | IllegalArgumentException ignored) {
            // Fall through to hash lookup / generic failure.
        }

        if (jti != null) {
            RefreshToken byJti = refreshTokenRepository.findByJti(jti).orElse(null);
            if (byJti != null) {
                String presentedHash = TokenHasher.sha256(refreshTokenValue);
                if (!presentedHash.equals(byJti.getTokenHash())) {
                    throw new InvalidTokenException(SESSION_EXPIRED_MESSAGE);
                }
                return byJti;
            }
        }

        return refreshTokenRepository
                .findByTokenHash(TokenHasher.sha256(refreshTokenValue))
                .orElseThrow(() -> new InvalidTokenException(SESSION_EXPIRED_MESSAGE));
    }

    private void revokeSession(RefreshToken stored) {
        stored.setRevokedAt(Instant.now());
        refreshTokenRepository.save(stored);
    }

    private AuthResponse toAuthResponse(User user, String accessToken, String refreshToken) {
        return new AuthResponse(
                accessToken,
                refreshToken,
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole()
        );
    }
}
