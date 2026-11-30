package com.stockwise.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.stockwise.entity.User;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
}