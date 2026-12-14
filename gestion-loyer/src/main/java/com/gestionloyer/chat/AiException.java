package com.gestionloyer.chat;

/** Echec du fournisseur IA ; le message est affichable a l'utilisateur. */
public class AiException extends Exception {
    public AiException(String message) { super(message); }
}
