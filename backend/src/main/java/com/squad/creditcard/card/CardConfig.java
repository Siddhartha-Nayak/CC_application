package com.squad.creditcard.card;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
class CardConfig {

    @Bean
    PasswordEncoder pinEncoder() {
        return new BCryptPasswordEncoder();
    }
}
