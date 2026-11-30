package com.stockwise.service;

import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.stockwise.dto.UserRequest;
import com.stockwise.dto.UserResponse;
import com.stockwise.dto.UserUpdateRequest;
import com.stockwise.dto.UserStatusRequest;
import com.stockwise.dto.UserPasswordRequest;
import com.stockwise.entity.Role;
import com.stockwise.entity.User;
import com.stockwise.exception.DuplicateResourceException;
import com.stockwise.exception.ResourceNotFoundException;
import com.stockwise.repository.RoleRepository;
import com.stockwise.repository.UserRepository;

@Service
public class UserService {

    private static final Set<String> ALLOWED_ROLES = Set.of(
        "ADMIN",
        "INVENTORY_MANAGER",
        "PROCUREMENT_OFFICER",
        "SALES_OFFICER"
    );

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder(12);

    public UserService(UserRepository userRepository,
                       RoleRepository roleRepository) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
    }

    // Initial bootstrap - retained for compatibility, endpoint is disabled
    @Transactional
    public UserResponse bootstrapInventoryManager(UserRequest request) {
        if (userRepository.count() > 0) {
            throw new IllegalStateException(
                    "Initial user setup has already been completed");
        }

        String email = normalizeEmail(request.getEmail());

        if (userRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new DuplicateResourceException("Email is already registered");
        }

        Role role = roleRepository.findByNameIgnoreCase("INVENTORY_MANAGER")
                .orElseThrow(() -> new ResourceNotFoundException(
                        "INVENTORY_MANAGER role was not found"));

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(role);
        user.setActive(true);

        return toResponse(userRepository.save(user));
    }

    // List all users
    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll()
                .stream()
                .sorted((a, b) -> a.getId().compareTo(b.getId()))
                .map(this::toResponse)
                .toList();
    }

    // Get one user
    @Transactional(readOnly = true)
    public UserResponse getUserById(Long id) {
        return toResponse(findUser(id));
    }

    // Create a user
    @Transactional
    public UserResponse createUser(UserRequest request) {
        String email = normalizeEmail(request.getEmail());

        if (userRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new DuplicateResourceException(
                    "Email is already registered");
        }

        Role role = findRole(request.getRole());

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(role);
        user.setActive(true);

        return toResponse(userRepository.save(user));
    }

    // Update name, email and role
    @Transactional
    public UserResponse updateUser(Long id, UserUpdateRequest request) {
        User user = findUser(id);
        String email = normalizeEmail(request.getEmail());

        userRepository.findByEmailIgnoreCase(email)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException(
                            "Email is already registered");
                });

        Role newRole = findRole(request.getRole());

        if (isActiveAdmin(user) &&
            !newRole.getName().equalsIgnoreCase("ADMIN")) {
            ensureAnotherActiveAdminExists(user);
        }

        user.setName(request.getName().trim());
        user.setEmail(email);
        user.setRole(newRole);

        return toResponse(userRepository.save(user));
    }

    // Activate or deactivate account
    @Transactional
    public UserResponse updateUserStatus(
            Long id, UserStatusRequest request) {

        User user = findUser(id);
        boolean newStatus = request.getActive();

        if (!newStatus && isCurrentUser(user)) {
            throw new IllegalStateException(
                    "You cannot deactivate your own account");
        }

        if (!newStatus && isActiveAdmin(user)) {
            ensureAnotherActiveAdminExists(user);
        }

        user.setActive(newStatus);
        return toResponse(userRepository.save(user));
    }

    // Admin password reset
    @Transactional
    public void resetUserPassword(
            Long id, UserPasswordRequest request) {

        User user = findUser(id);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        userRepository.save(user);
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with ID: " + id));
    }

    private Role findRole(String roleName) {
        String normalizedRole = roleName.trim()
                .toUpperCase(Locale.ROOT);

        if (!ALLOWED_ROLES.contains(normalizedRole)) {
            throw new IllegalArgumentException(
                    "Invalid role. Allowed roles: " + ALLOWED_ROLES);
        }

        return roleRepository.findByNameIgnoreCase(normalizedRole)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Role not found: " + normalizedRole));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private boolean isActiveAdmin(User user) {
        return Boolean.TRUE.equals(user.getActive()) &&
               "ADMIN".equalsIgnoreCase(user.getRole().getName());
    }

    private boolean isCurrentUser(User user) {
        String currentEmail = SecurityContextHolder.getContext()
                .getAuthentication().getName();

        return currentEmail != null &&
               currentEmail.equalsIgnoreCase(user.getEmail());
    }

    private void ensureAnotherActiveAdminExists(User target) {
        long activeAdmins = userRepository.findAll()
                .stream()
                .filter(this::isActiveAdmin)
                .count();

        if (activeAdmins <= 1) {
            throw new IllegalStateException(
                    "The last active Admin cannot be demoted or deactivated");
        }
    }

    private UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole().getName(),
                user.getActive(),
                user.getCreatedAt()
        );
    }
}