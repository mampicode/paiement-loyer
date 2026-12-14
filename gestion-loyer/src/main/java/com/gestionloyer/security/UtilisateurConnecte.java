package com.gestionloyer.security;

/** Identite verifiee cote serveur, deduite du jeton. */
public record UtilisateurConnecte(Long id, String role) {
    public boolean estAdmin() { return "ADMIN".equals(role); }
}
