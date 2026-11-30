package com.stockwise.security;

import java.io.IOException;
import java.util.List;
import java.util.Locale;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.stockwise.service.JwtUserLookupService;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final JwtUserLookupService jwtUserLookupService;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            JwtUserLookupService jwtUserLookupService) {

        this.jwtService = jwtService;
        this.jwtUserLookupService = jwtUserLookupService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String header = request.getHeader("Authorization");

        if (header != null && header.startsWith("Bearer ")) {

            String token = header.substring(7);

            try {
                Claims claims = jwtService.extractClaims(token);
                String email = claims.getSubject();

                if (email != null &&
                    SecurityContextHolder.getContext().getAuthentication() == null) {

                    jwtUserLookupService.findActiveRoleByEmail(email)
                            .ifPresent(role -> {

                        UsernamePasswordAuthenticationToken authentication =
                                new UsernamePasswordAuthenticationToken(
                                        email,
                                        null,
                                        List.of(new SimpleGrantedAuthority(
                                                "ROLE_" + role.toUpperCase(Locale.ROOT)))
                                );

                        SecurityContextHolder.getContext()
                                .setAuthentication(authentication);
                    });
                }

            } catch (JwtException | IllegalArgumentException exception) {
                SecurityContextHolder.clearContext();
            }
        }

        filterChain.doFilter(request, response);
    }
}