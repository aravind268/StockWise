package com.stockwise.service;

import java.util.Locale;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.stockwise.dto.UserResponse;
import com.stockwise.dto.auth.AuthResponse;
import com.stockwise.dto.auth.LoginRequest;
import com.stockwise.entity.User;
import com.stockwise.repository.UserRepository;
import com.stockwise.security.JwtService;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {

        String email = request.getEmail()
                .trim()
                .toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() ->
                    new BadCredentialsException("Invalid email or password"));

        if (!Boolean.TRUE.equals(user.getActive())
                || !passwordEncoder.matches(
                        request.getPassword(), user.getPassword())) {

            throw new BadCredentialsException(
                    "Invalid email or password");
        }

        UserResponse userResponse = new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole().getName(),
                user.getActive(),
                user.getCreatedAt()
        );

        String token = jwtService.generateToken(user);

        return new AuthResponse(token, userResponse);
    }
}