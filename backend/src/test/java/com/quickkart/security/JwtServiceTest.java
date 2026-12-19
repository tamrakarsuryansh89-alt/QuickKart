package com.quickkart.security;

import com.quickkart.model.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtServiceTest {

    private JwtService jwtService;
    private User user;

    @BeforeEach
    void setUp() {
        String secret = Base64.getEncoder().encodeToString(
                "thisisaverylongsecretkey32bytes!".getBytes(StandardCharsets.UTF_8)
        );
        jwtService = new JwtService(secret, 60_000L, 120_000L);
        user = new User("Ada", "ada@quickkart.test", "hashed");
        user.setId("user-1");
        user.setRole("CUSTOMER");
    }

    @Test
    void accessTokenIsValidForTheUserAndRejectedAsRefresh() {
        String access = jwtService.generateAccessToken(user);

        assertTrue(jwtService.isAccessTokenValid(access, user));
        assertFalse(jwtService.isRefreshTokenValid(access));
        assertEquals("ada@quickkart.test", jwtService.extractUsername(access));
        assertEquals(JwtService.TYPE_ACCESS, jwtService.extractTokenType(access));
    }

    @Test
    void refreshTokenIsNotAcceptedAsAccess() {
        String refresh = jwtService.generateRefreshToken(user, "jti-1");

        assertTrue(jwtService.isRefreshTokenValid(refresh));
        assertFalse(jwtService.isAccessTokenValid(refresh, user));
        assertEquals("jti-1", jwtService.extractJti(refresh));
        assertEquals(JwtService.TYPE_REFRESH, jwtService.extractTokenType(refresh));
    }
}
