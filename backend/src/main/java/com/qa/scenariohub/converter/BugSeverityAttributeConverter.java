package com.qa.scenariohub.converter;

import com.qa.scenariohub.enums.BugSeverity;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class BugSeverityAttributeConverter implements AttributeConverter<BugSeverity, String> {

    @Override
    public String convertToDatabaseColumn(BugSeverity severity) {
        return severity == null ? null : severity.name().toLowerCase();
    }

    @Override
    public BugSeverity convertToEntityAttribute(String dbValue) {
        if (dbValue == null || dbValue.isBlank()) {
            return BugSeverity.MEDIUM;
        }
        return switch (dbValue.trim().toLowerCase()) {
            case "low" -> BugSeverity.LOW;
            case "medium" -> BugSeverity.MEDIUM;
            case "high" -> BugSeverity.HIGH;
            case "critical" -> BugSeverity.CRITICAL;
            default -> BugSeverity.valueOf(dbValue.trim().toUpperCase());
        };
    }
}
