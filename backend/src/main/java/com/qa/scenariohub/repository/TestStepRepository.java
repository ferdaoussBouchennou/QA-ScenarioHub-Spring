package com.qa.scenariohub.repository;

import com.qa.scenariohub.entity.TestStep;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TestStepRepository extends JpaRepository<TestStep, Long> {

    List<TestStep> findByTestCaseIdOrderByStepNumberAsc(Long testCaseId);

    long countByTestCaseId(Long testCaseId);

    void deleteByTestCaseId(Long testCaseId);
}
