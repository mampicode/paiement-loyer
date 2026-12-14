package com.gestionloyer.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

/** Toutes les erreurs repondent {"message": "..."}, format attendu par le frontend. */
@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, String>> acces(AccessDeniedException e) {
        return reponse(HttpStatus.FORBIDDEN.value(), e.getMessage());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> integrite(DataIntegrityViolationException e) {
        log.warn("Contrainte de base de données : {}", e.getMostSpecificCause().getMessage());
        return reponse(409, "Opération impossible : donnée obligatoire manquante, en double ou encore utilisée.");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> general(Exception e) {
        // Erreurs HTTP standard de Spring (404, 405, 400...) : on conserve leur statut.
        if (e instanceof ErrorResponse er) return reponse(er.getStatusCode().value(), "Requête invalide");
        if (e instanceof org.springframework.http.converter.HttpMessageNotReadableException
                || e instanceof org.springframework.web.method.annotation.MethodArgumentTypeMismatchException) {
            return reponse(400, "Requête invalide");
        }
        // Les RuntimeException "brutes" sont les regles metier des services.
        if (e.getClass() == RuntimeException.class) {
            String m = e.getMessage() == null ? "Erreur" : e.getMessage();
            return reponse(m.contains("introuvable") ? 404 : 400, m);
        }
        log.error("Erreur interne", e);
        return reponse(500, "Erreur interne du serveur");
    }

    private ResponseEntity<Map<String, String>> reponse(int statut, String message) {
        return ResponseEntity.status(statut).body(Map.of("message", message));
    }
}
