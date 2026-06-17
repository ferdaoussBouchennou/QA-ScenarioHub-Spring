package com.qa.scenariohub.converter;

import com.qa.scenariohub.enums.BugPriority;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class BugPriorityAttributeConverter implements AttributeConverter<BugPriority, String> {

    @Override
    public String convertToDatabaseColumn(BugPriority priority) {
        return priority == null ? null : priority.name().toLowerCase();
    }

    @Override
    public BugPriority convertToEntityAttribute(String dbValue) {
        if (dbValue == null || dbValue.isBlank()) {
            return BugPriority.MEDIUM;
        }
        return switch (dbValue.trim().toLowerCase()) {
            case "low" -> BugPriority.LOW;
            case "medium" -> BugPriority.MEDIUM;
            case "high" -> BugPriority.HIGH;
            case "urgent" -> BugPriority.URGENT;
            default -> BugPriority.valueOf(dbValue.trim().toUpperCase());
        };
    }
}
