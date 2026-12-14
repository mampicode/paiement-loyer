package com.gestionloyer.chat;

import com.gestionloyer.dto.ChatResponse.Indicateur;
import com.gestionloyer.dto.ChatResponse.Serie;

import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Donnees calculees par le backend : sections en Markdown + indicateurs affiches tels quels. */
public record Contexte(Map<String, String> sections, List<Indicateur> indicateurs, Serie serie,
                       Map<String, String> pseudonymes) {

    public static Map<String, String> nouvellesSections() { return new LinkedHashMap<>(); }

    static String ar(double montant) {
        return NumberFormat.getIntegerInstance(Locale.FRANCE).format(Math.round(montant))
                .replace(' ', ' ').replace(' ', ' ') + " Ar";
    }

    static String jour(LocalDate d) {
        return d == null ? "non renseignée" : d.format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
    }

    /** Empeche un texte saisi par un utilisateur de casser la mise en forme ou d'imiter des consignes. */
    static String texte(String s) {
        if (s == null || s.isBlank()) return "-";
        String propre = s.replaceAll("[\\r\\n|<>`#*]+", " ").trim();
        return propre.length() > 80 ? propre.substring(0, 80) + "…" : propre;
    }

    String enMarkdown() {
        StringBuilder sb = new StringBuilder();
        sections.forEach((titre, corps) -> sb.append("### ").append(titre).append('\n').append(corps).append("\n\n"));
        return sb.toString().trim();
    }
}
