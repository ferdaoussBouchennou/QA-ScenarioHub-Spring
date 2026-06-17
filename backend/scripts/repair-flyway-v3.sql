-- Option manuelle si le démarrage échoue encore (phpMyAdmin / MySQL Workbench)
USE qa_scenariohub;

-- Supprime les entrées d'échec Flyway (success = 0)
DELETE FROM flyway_schema_history WHERE success = 0;

-- Ou uniquement la version 3 :
-- DELETE FROM flyway_schema_history WHERE version = '3';
