package com.gestionloyer.config;

import com.gestionloyer.repository.UtilisateurRepository;
import com.gestionloyer.security.TokenAuthFilter;
import com.gestionloyer.security.TokenService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, TokenService tokens,
                                           UtilisateurRepository utilisateurs) throws Exception {
        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.disable()) // jeton dans l'en-tete, pas de cookie
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/error").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/forgot-password",
                                "/api/auth/reset-password").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/paiements/verifier/*").permitAll()
                        // Locataire ou admin ; la propriete est verifiee dans les controleurs
                        .requestMatchers("/api/chat", "/api/chat/**").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/contrats/locataire/*").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/paiements/contrat/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/paiements/contrat/*").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/impayes/en-cours").authenticated()
                        .requestMatchers("/api/reclamations/locataire/*").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/documents/utilisateur/*",
                                "/api/documents/paiement/*", "/api/documents/*/fichier").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/documents/utilisateur/*",
                                "/api/documents/paiement-utilisateur/*").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/notifications/utilisateur/*").authenticated()
                        .requestMatchers(HttpMethod.PATCH, "/api/notifications/*/lu").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/api/auth/profil/*").authenticated()
                        // Tout le reste : administrateur
                        .anyRequest().hasRole("ADMIN"))
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> ecrire(res, 401, "Session absente ou expirée. Reconnectez-vous."))
                        .accessDeniedHandler((req, res, ex) -> ecrire(res, 403, "Accès refusé")))
                .addFilterBefore(new TokenAuthFilter(tokens, utilisateurs), UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    private static void ecrire(jakarta.servlet.http.HttpServletResponse res, int statut, String message)
            throws java.io.IOException {
        res.setStatus(statut);
        res.setContentType("application/json;charset=UTF-8");
        res.getWriter().write("{\"message\":\"" + message + "\"}");
    }

    /** Desactive le compte "user" genere par defaut par Spring Boot. */
    @Bean
    public UserDetailsService userDetailsService() {
        return username -> { throw new UsernameNotFoundException(username); };
    }
}
