package com.qa.scenariohub.repository;

import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.enums.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findByRole(Role role);

    List<User> findByIsActiveTrue();

    List<User> findByIsActiveFalse();

    List<User> findByRoleAndIsActiveTrue(Role role);

    @Query("SELECT u FROM User u WHERE u.role = com.qa.scenariohub.enums.Role.MANAGER")
    List<User> findAllManagers();

    @Query("SELECT u FROM User u WHERE u.role = com.qa.scenariohub.enums.Role.TESTEUR_JUNIOR")
    List<User> findAllTesters();

    @Query("SELECT u FROM User u WHERE u.role = com.qa.scenariohub.enums.Role.ADMIN")
    List<User> findAllAdmins();

    @Query("SELECT u FROM User u JOIN u.projects p WHERE p.id = :projectId")
    List<User> findByProjectId(@Param("projectId") Long projectId);

    @Query("SELECT COUNT(u) FROM User u WHERE u.role = :role")
    long countByRole(@Param("role") Role role);
}
