package com.stockwise.security;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.stockwise.security.JwtAuthenticationFilter;

@Configuration
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> {})
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(exceptions -> exceptions
                .authenticationEntryPoint(
                    new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))
                .accessDeniedHandler((request, response, exception) ->
                    response.sendError(HttpStatus.FORBIDDEN.value()))
            )
            .authorizeHttpRequests(auth -> auth

                // Public endpoints
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/api/health", "/error").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()

                // Bootstrap is permanently disabled after initial setup
                .requestMatchers("/api/users/bootstrap",
                                 "/api/users/bootstrap/**").denyAll()
                .requestMatchers("/api/users/**").hasRole("ADMIN")

                // Products: everyone can read; only admin/inventory can modify
                .requestMatchers(HttpMethod.GET, "/api/products/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER",
                                "PROCUREMENT_OFFICER", "SALES_OFFICER")
                .requestMatchers("/api/products/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER")

                // Categories
                .requestMatchers(HttpMethod.GET, "/api/categories/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER",
                                "PROCUREMENT_OFFICER", "SALES_OFFICER")
                .requestMatchers("/api/categories/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER")

                // Warehouses
                .requestMatchers(HttpMethod.GET, "/api/warehouses/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER",
                                "PROCUREMENT_OFFICER", "SALES_OFFICER")
                .requestMatchers("/api/warehouses/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER")

                // Inventory
                .requestMatchers(HttpMethod.GET, "/api/inventory/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER",
                                "PROCUREMENT_OFFICER", "SALES_OFFICER")
                .requestMatchers("/api/inventory/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER")

                // Stock movement history
                .requestMatchers(HttpMethod.GET, "/api/stock-movements/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER",
                                "PROCUREMENT_OFFICER", "SALES_OFFICER")

                // Stock IN: procurement or inventory team
                .requestMatchers(HttpMethod.POST, "/api/stock-movements/in")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER",
                                "PROCUREMENT_OFFICER")

                // Stock OUT: sales or inventory team
                .requestMatchers(HttpMethod.POST, "/api/stock-movements/out")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER",
                                "SALES_OFFICER")

                // Stock transfers: inventory team only
                .requestMatchers(HttpMethod.POST, "/api/stock-movements/transfer")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER")

                // Suppliers
                .requestMatchers(HttpMethod.GET, "/api/suppliers/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER",
                                "PROCUREMENT_OFFICER", "SALES_OFFICER")
                .requestMatchers("/api/suppliers/**")
                    .hasAnyRole("ADMIN", "PROCUREMENT_OFFICER")

                // Customers
                .requestMatchers(HttpMethod.GET, "/api/customers/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER",
                                "PROCUREMENT_OFFICER", "SALES_OFFICER")
                .requestMatchers("/api/customers/**")
                    .hasAnyRole("ADMIN", "SALES_OFFICER")

                // Purchase orders
                .requestMatchers("/api/purchase-orders/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER",
                                "PROCUREMENT_OFFICER")

                // Goods receipts
                .requestMatchers("/api/goods-receipts/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER",
                                "PROCUREMENT_OFFICER")

                // Sales orders
                .requestMatchers("/api/sales-orders/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER",
                                "SALES_OFFICER")

                // Dashboard and reports: all business roles can view
                .requestMatchers("/api/dashboard", "/api/dashboard/**",
                                 "/api/reports", "/api/reports/**")
                    .hasAnyRole("ADMIN", "INVENTORY_MANAGER",
                                "PROCUREMENT_OFFICER", "SALES_OFFICER")

                // Unlisted endpoints are not accessible
                .anyRequest().denyAll()
            )
            .addFilterBefore(jwtAuthenticationFilter,
                             UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();

        config.setAllowedOriginPatterns(List.of(
            "http://localhost:5173", "http://127.0.0.1:5173",
            "http://localhost:5174", "http://127.0.0.1:5174"
        ));

        config.setAllowedMethods(List.of(
            "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"
        ));

        config.setAllowedHeaders(List.of(
            "Authorization", "Content-Type", "Accept"
        ));

        config.setExposedHeaders(List.of("Authorization"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", config);
        return source;
    }
}