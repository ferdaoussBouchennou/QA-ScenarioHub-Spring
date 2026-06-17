package com.qa.scenariohub.enums;

/**
 * Aligné sur la colonne ENUM Laravel : active, inactive, archived
 */
public enum ProjectStatus {
    active,
    inactive,
    archived;

    public String getDisplayName() {
        return switch (this) {
            case active -> "Actif";
            case inactive -> "Inactif";
            case archived -> "Archivé";
        };
    }
}
