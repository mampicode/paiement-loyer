package com.gestionloyer.dto;

import java.util.List;

/**
 * @param source "IA" ou "LOCAL" (reponse composee par le backend sans le fournisseur IA)
 * @param indicateurs chiffres calcules par le backend (jamais par le modele)
 */
public record ChatResponse(String answer, String source, String avertissement,
                           List<Indicateur> indicateurs, Serie serie) {
    public record Indicateur(String label, String valeur) {}
    public record Point(String label, double valeur) {}
    public record Serie(String titre, List<Point> points) {}
}
