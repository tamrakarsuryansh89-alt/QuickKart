package com.quickkart.security;

import com.quickkart.model.User;
import com.quickkart.repository.UserRepository;
import com.quickkart.service.CustomUserDetailsService;

import io.jsonwebtoken.JwtException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            CustomUserDetailsService userDetailsService,
            UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
        this.userRepository = userRepository;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();

        return path.equals("/api/v1/auth/register")
                || path.equals("/api/v1/auth/login");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        final String authHeader = request.getHeader("Authorization");

        System.out.println("===== QUICKKART JWT DEBUG =====");
        System.out.println("Request Path: " + request.getServletPath());
        System.out.println("Authorization Present: " + (authHeader != null));
        System.out.println("Bearer Format: "
                + (authHeader != null && authHeader.startsWith("Bearer ")));
        System.out.println("================================");

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);

        try {
            String email = jwtService.extractUsername(token);

            System.out.println("JWT Email Extracted: " + (email != null));

            if (email != null &&
                    SecurityContextHolder.getContext().getAuthentication() == null) {

                UserDetails userDetails =
                        userDetailsService.loadUserByUsername(email);

                User user = userRepository.findByEmail(email)
                        .orElse(null);

                System.out.println("JWT User Found: " + (user != null));

                boolean valid = user != null
                        && jwtService.isTokenValid(token, user);

                System.out.println("JWT Token Valid: " + valid);

                if (valid) {

                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(
                                    userDetails,
                                    null,
                                    userDetails.getAuthorities()
                            );

                    authentication.setDetails(
                            new WebAuthenticationDetailsSource()
                                    .buildDetails(request)
                    );

                    SecurityContextHolder.getContext()
                            .setAuthentication(authentication);

                    System.out.println("JWT Authentication Set: true");
                }
            }

        } catch (JwtException | IllegalArgumentException |
                 UsernameNotFoundException exception) {

            System.err.println("===== JWT AUTHENTICATION ERROR =====");
            System.err.println("Error Type: " + exception.getClass().getSimpleName());
            System.err.println("Error Message: " + exception.getMessage());
            System.err.println("====================================");

            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }
}