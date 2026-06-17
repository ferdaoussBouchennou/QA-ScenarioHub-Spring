package com.qa.scenariohub.enums;

public enum BugStatus {
    OPEN,
    IN_PROGRESS,
    RESOLVED,
    CLOSED,
    REJECTED;

    public String getDisplayName() {
        return switch (this) {
            case OPEN -> "Ouvert";
            case IN_PROGRESS -> "En cours";
            case RESOLVED -> "Résolu";
            case CLOSED -> "Fermé";
            case REJECTED -> "Rejeté";
        };
    }
}
