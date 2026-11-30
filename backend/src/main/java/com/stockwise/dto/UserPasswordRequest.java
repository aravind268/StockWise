package com.stockwise.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class UserPasswordRequest {

    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 100,
          message = "Password must contain at least 8 characters")
    private String password;

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}