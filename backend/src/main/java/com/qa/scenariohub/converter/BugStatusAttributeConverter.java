package com.qa.scenariohub.converter;

import com.qa.scenariohub.enums.BugStatus;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class BugStatusAttributeConverter implements AttributeConverter<BugStatus, String> {

    @Override
    public String convertToDatabaseColumn(BugStatus status) {
        if (status == null) {
            return null;
        }
        return switch (status) {
            case OPEN -> "open";
            case IN_PROGRESS -> "in_progress";
            case RESOLVED -> "resolved";
            case CLOSED -> "closed";
            case REJECTED -> "rejected";
        };
    }

    @Override
    public BugStatus convertToEntityAttribute(String dbValue) {
        if (dbValue == null || dbValue.isBlank()) {
            return BugStatus.OPEN;
        }
        return switch (dbValue.trim().toLowerCase()) {
            case "open" -> BugStatus.OPEN;
            case "in_progress" -> BugStatus.IN_PROGRESS;
            case "resolved" -> BugStatus.RESOLVED;
            case "closed" -> BugStatus.CLOSED;
            case "rejected" -> BugStatus.REJECTED;
            default -> BugStatus.valueOf(dbValue.trim().toUpperCase());
        };
    }
}
