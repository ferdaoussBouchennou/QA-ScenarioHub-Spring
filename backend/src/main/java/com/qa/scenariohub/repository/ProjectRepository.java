package com.qa.scenariohub.repository;

import com.qa.scenariohub.entity.Project;
import com.qa.scenariohub.enums.ProjectStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {

    List<Project> findByCreatedBy(Long userId);

    List<Project> findByStatus(ProjectStatus status);

    long countByStatus(ProjectStatus status);

    @Query("SELECT p FROM Project p JOIN p.projectUsers pu WHERE pu.userId = :userId")
    List<Project> findByTesterId(@Param("userId") Long userId);

    @Query("SELECT p FROM Project p WHERE p.createdBy = :userId OR :userId IN (SELECT pu.userId FROM p.projectUsers pu)")
    List<Project> findAccessibleByUser(@Param("userId") Long userId);

    @Query("SELECT DISTINCT p FROM Project p LEFT JOIN FETCH p.creator LEFT JOIN FETCH p.projectUsers pu LEFT JOIN FETCH pu.user LEFT JOIN FETCH p.testScenarios")
    List<Project> findAllWithTesters();

    @Query("SELECT DISTINCT p FROM Project p LEFT JOIN FETCH p.creator LEFT JOIN FETCH p.projectUsers pu LEFT JOIN FETCH pu.user LEFT JOIN FETCH p.testScenarios WHERE p.id = :id")
    java.util.Optional<Project> findByIdWithTesters(@Param("id") Long id);

    @Query("SELECT DISTINCT p FROM Project p LEFT JOIN FETCH p.creator LEFT JOIN FETCH p.projectUsers pu LEFT JOIN FETCH pu.user LEFT JOIN FETCH p.testScenarios WHERE p.createdBy = :userId OR :userId IN (SELECT pu2.userId FROM p.projectUsers pu2)")
    List<Project> findAccessibleByUserWithTesters(@Param("userId") Long userId);

    @Query("SELECT COUNT(p) FROM Project p WHERE p.createdBy = :userId")
    long countByCreatedBy(@Param("userId") Long userId);
}
