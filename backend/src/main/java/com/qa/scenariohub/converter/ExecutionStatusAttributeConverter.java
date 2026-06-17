package com.qa.scenariohub.converter;

import com.qa.scenariohub.enums.ExecutionStatus;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/** Valeurs Laravel : passed, failed, blocked, skipped */
@Converter
public class ExecutionStatusAttributeConverter implements AttributeConverter<ExecutionStatus, String> {

    @Override
    public String convertToDatabaseColumn(ExecutionStatus status) {
        if (status == null) {
            return null;
        }
        return status.name().toLowerCase();
    }

    @Override
    public ExecutionStatus convertToEntityAttribute(String dbValue) {
        if (dbValue == null || dbValue.isBlank()) {
            return ExecutionStatus.SKIPPED;
        }
        return switch (dbValue.trim().toLowerCase()) {
            case "passed" -> ExecutionStatus.PASSED;
            case "failed" -> ExecutionStatus.FAILED;
            case "blocked" -> ExecutionStatus.BLOCKED;
            case "skipped" -> ExecutionStatus.SKIPPED;
            default -> ExecutionStatus.valueOf(dbValue.trim().toUpperCase());
        };
    }
}
