package com.qa.scenariohub;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication
@EnableJpaAuditing
public class QaScenariohubApplication {

    public static void main(String[] args) {
        SpringApplication.run(QaScenariohubApplication.class, args);
    }
}
