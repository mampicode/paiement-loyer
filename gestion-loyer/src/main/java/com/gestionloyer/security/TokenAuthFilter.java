package com.gestionloyer.security;

import com.gestionloyer.repository.UtilisateurRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Locale;

/** Le role est relu en base a chaque requete : rien n'est cru sur parole depuis le client. */
public class TokenAuthFilter extends OncePerRequestFilter {
    private final TokenService tokens;
    private final UtilisateurRepository utilisateurs;

    public TokenAuthFilter(TokenService tokens, UtilisateurRepository utilisateurs) {
        this.tokens = tokens;
        this.utilisateurs = utilisateurs;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            Long id = tokens.verifier(header.substring(7));
            if (id != null) {
                utilisateurs.findById(id)
                        .filter(u -> "ACTIF".equalsIgnoreCase(u.getStatut()) && u.getRole() != null)
                        .ifPresent(u -> {
                            String role = u.getRole().getLibelle().toUpperCase(Locale.ROOT);
                            role = role.contains("ADMIN") ? "ADMIN" : role.contains("LOC") ? "LOCATAIRE" : role;
                            SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                                    new UtilisateurConnecte(id, role), null,
                                    List.of(new SimpleGrantedAuthority("ROLE_" + role))));
                        });
            }
        }
        chain.doFilter(request, response);
    }
}
