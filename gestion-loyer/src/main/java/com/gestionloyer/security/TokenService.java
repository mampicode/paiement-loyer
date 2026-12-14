package com.gestionloyer.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/** Jetons signes HMAC-SHA256 : idUtilisateur.expiration.signature */
@Service
public class TokenService {
    private final byte[] secret;
    private final long dureeSecondes;

    public TokenService(@Value("${app.auth.secret:}") String secret,
                        @Value("${app.auth.duree-heures:12}") long heures) {
        if (secret == null || secret.length() < 32) {
            this.secret = new byte[32];
            new SecureRandom().nextBytes(this.secret);
        } else {
            this.secret = secret.getBytes(StandardCharsets.UTF_8);
        }
        this.dureeSecondes = heures * 3600;
    }

    public String creer(Long idUtilisateur) {
        String contenu = idUtilisateur + "." + (System.currentTimeMillis() / 1000 + dureeSecondes);
        return contenu + "." + signer(contenu);
    }

    /** @return l'identifiant utilisateur, ou null si le jeton est absent, falsifie ou expire. */
    public Long verifier(String jeton) {
        if (jeton == null) return null;
        String[] parts = jeton.split("\\.");
        if (parts.length != 3) return null;
        String attendu = signer(parts[0] + "." + parts[1]);
        if (!MessageDigest.isEqual(attendu.getBytes(StandardCharsets.UTF_8), parts[2].getBytes(StandardCharsets.UTF_8))) {
            return null;
        }
        try {
            if (Long.parseLong(parts[1]) < System.currentTimeMillis() / 1000) return null;
            return Long.valueOf(parts[0]);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private String signer(String contenu) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding()
                    .encodeToString(mac.doFinal(contenu.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
