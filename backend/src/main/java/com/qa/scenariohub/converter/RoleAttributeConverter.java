package com.qa.scenariohub.converter;

import com.qa.scenariohub.enums.Role;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * Aligne les rôles Laravel (admin, manager, testeur_junior) avec l'enum Java.
 */
@Converter(autoApply = false)
public class RoleAttributeConverter implements AttributeConverter<Role, String> {

    @Override
    public String convertToDatabaseColumn(Role role) {
        if (role == null) {
            return null;
        }
        return switch (role) {
            case ADMIN -> "admin";
            case MANAGER -> "manager";
            case TESTEUR_JUNIOR -> "testeur_junior";
        };
    }

    @Override
    public Role convertToEntityAttribute(String dbValue) {
        if (dbValue == null || dbValue.isBlank()) {
            return Role.TESTEUR_JUNIOR;
        }
        return switch (dbValue.trim().toLowerCase()) {
            case "admin" -> Role.ADMIN;
            case "manager" -> Role.MANAGER;
            case "testeur_junior", "testeur" -> Role.TESTEUR_JUNIOR;
            default -> Role.valueOf(dbValue.trim().toUpperCase());
        };
    }
}
