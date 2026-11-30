package com.stockwise.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CustomerRequest(

    @NotBlank(message = "Customer name is required")
    @Size(max = 150, message = "Name cannot exceed 150 characters")
    String name,

    @Email(message = "Enter a valid email address")
    @Size(max = 150, message = "Email cannot exceed 150 characters")
    String email,

    @Size(max = 20, message = "Phone cannot exceed 20 characters")
    String phone,

    String address

) {
}