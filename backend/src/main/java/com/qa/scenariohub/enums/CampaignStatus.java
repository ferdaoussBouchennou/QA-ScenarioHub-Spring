package com.qa.scenariohub.enums;

public enum CampaignStatus {
    PLANNED,
    IN_PROGRESS,
    COMPLETED,
    CANCELLED;

    public String getDisplayName() {
        return switch (this) {
            case PLANNED -> "Planifiée";
            case IN_PROGRESS -> "En cours";
            case COMPLETED -> "Terminée";
            case CANCELLED -> "Annulée";
        };
    }
}
