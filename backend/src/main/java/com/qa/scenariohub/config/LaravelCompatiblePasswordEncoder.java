package com.qa.scenariohub.config;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Accepte les hash bcrypt Laravel ($2y$) en plus du format Spring ($2a$).
 */
public class LaravelCompatiblePasswordEncoder implements PasswordEncoder {

    private final BCryptPasswordEncoder delegate = new BCryptPasswordEncoder();

    @Override
    public String encode(CharSequence rawPassword) {
        return delegate.encode(rawPassword);
    }

    @Override
    public boolean matches(CharSequence rawPassword, String encodedPassword) {
        if (encodedPassword == null || encodedPassword.isEmpty()) {
            return false;
        }
        String normalized = encodedPassword;
        if (normalized.startsWith("$2y$")) {
            normalized = "$2a$" + normalized.substring(4);
        }
        return delegate.matches(rawPassword, normalized);
    }
}
