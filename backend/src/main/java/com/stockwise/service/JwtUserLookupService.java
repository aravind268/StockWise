package com.stockwise.service;

import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.stockwise.repository.UserRepository;

@Service
public class JwtUserLookupService {

    private final UserRepository userRepository;

    public JwtUserLookupService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public Optional<String> findActiveRoleByEmail(String email) {

        return userRepository.findByEmailIgnoreCase(email)
                .filter(user -> Boolean.TRUE.equals(user.getActive()))
                .map(user -> user.getRole().getName());
    }
}