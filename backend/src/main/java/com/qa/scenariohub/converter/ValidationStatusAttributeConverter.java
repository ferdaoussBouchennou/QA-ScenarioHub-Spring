package com.qa.scenariohub.converter;

import com.qa.scenariohub.enums.ValidationStatus;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/** Valeurs Laravel : pending, validated, rejected */
@Converter
public class ValidationStatusAttributeConverter implements AttributeConverter<ValidationStatus, String> {

    @Override
    public String convertToDatabaseColumn(ValidationStatus status) {
        if (status == null) {
            return null;
        }
        return status.name().toLowerCase();
    }

    @Override
    public ValidationStatus convertToEntityAttribute(String dbValue) {
        if (dbValue == null || dbValue.isBlank()) {
            return ValidationStatus.PENDING;
        }
        return switch (dbValue.trim().toLowerCase()) {
            case "pending" -> ValidationStatus.PENDING;
            case "validated" -> ValidationStatus.VALIDATED;
            case "rejected" -> ValidationStatus.REJECTED;
            default -> ValidationStatus.valueOf(dbValue.trim().toUpperCase());
        };
    }
}
