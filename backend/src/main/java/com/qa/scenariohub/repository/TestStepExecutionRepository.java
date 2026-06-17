package com.qa.scenariohub.repository;

import com.qa.scenariohub.entity.TestStepExecution;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TestStepExecutionRepository extends JpaRepository<TestStepExecution, Long> {

    List<TestStepExecution> findByTestExecutionIdOrderByStepNumberAsc(Long executionId);

    long countByTestExecutionId(Long executionId);

    void deleteByTestExecutionId(Long executionId);
}
