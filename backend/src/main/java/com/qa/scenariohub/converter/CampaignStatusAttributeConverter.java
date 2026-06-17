package com.qa.scenariohub.converter;

import com.qa.scenariohub.enums.CampaignStatus;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/** Valeurs Laravel : planned, in_progress, completed */
@Converter
public class CampaignStatusAttributeConverter implements AttributeConverter<CampaignStatus, String> {

    @Override
    public String convertToDatabaseColumn(CampaignStatus status) {
        if (status == null) {
            return null;
        }
        return switch (status) {
            case PLANNED -> "planned";
            case IN_PROGRESS -> "in_progress";
            case COMPLETED -> "completed";
            case CANCELLED -> "cancelled";
        };
    }

    @Override
    public CampaignStatus convertToEntityAttribute(String dbValue) {
        if (dbValue == null || dbValue.isBlank()) {
            return CampaignStatus.PLANNED;
        }
        return switch (dbValue.trim().toLowerCase()) {
            case "planned" -> CampaignStatus.PLANNED;
            case "in_progress" -> CampaignStatus.IN_PROGRESS;
            case "completed" -> CampaignStatus.COMPLETED;
            case "cancelled" -> CampaignStatus.CANCELLED;
            default -> CampaignStatus.valueOf(dbValue.trim().toUpperCase());
        };
    }
}
