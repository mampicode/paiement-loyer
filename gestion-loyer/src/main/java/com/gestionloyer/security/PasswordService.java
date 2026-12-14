package com.gestionloyer.security;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;

/** BCrypt, avec acceptation des anciens mots de passe en clair (rehaches a la connexion). */
@Service
public class PasswordService {
    private final BCryptPasswordEncoder bcrypt = new BCryptPasswordEncoder();

    public String hacher(String motDePasse) { return bcrypt.encode(motDePasse); }

    public boolean estHache(String stocke) { return stocke != null && stocke.matches("^\\$2[aby]\\$.{56}$"); }

    public boolean correspond(String saisi, String stocke) {
        if (saisi == null || stocke == null) return false;
        return estHache(stocke) ? bcrypt.matches(saisi, stocke) : stocke.equals(saisi);
    }

    public String motDePasseTemporaire() {
        String alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
        SecureRandom r = new SecureRandom();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 10; i++) sb.append(alphabet.charAt(r.nextInt(alphabet.length())));
        return sb.toString();
    }
}
