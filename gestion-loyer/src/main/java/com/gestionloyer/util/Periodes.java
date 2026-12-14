package com.gestionloyer.util;

import com.gestionloyer.model.Paiement;

import java.text.Normalizer;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.Date;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Conversion des periodes de loyer ("Mars 2026", "2026-03") et des dates. */
public final class Periodes {
    // "marseille" et "auguste" : libelles errones enregistres par une ancienne version de l'interface
    private static final Map<String, Integer> MOIS = Map.ofEntries(
            Map.entry("janvier", 1), Map.entry("fevrier", 2), Map.entry("mars", 3), Map.entry("marseille", 3),
            Map.entry("avril", 4), Map.entry("mai", 5), Map.entry("juin", 6), Map.entry("juillet", 7),
            Map.entry("aout", 8), Map.entry("auguste", 8), Map.entry("septembre", 9), Map.entry("octobre", 10),
            Map.entry("novembre", 11), Map.entry("decembre", 12));
    private static final Pattern NOM = Pattern.compile("([a-z]+)\\s+(\\d{4})");
    private static final Pattern ISO = Pattern.compile("(\\d{4})[-/](\\d{1,2})");
    private static final String[] NOMS = {"Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet",
            "Août", "Septembre", "Octobre", "Novembre", "Décembre"};

    private Periodes() {}

    public static LocalDate date(Date d) {
        return d == null ? null : Instant.ofEpochMilli(d.getTime()).atZone(ZoneId.systemDefault()).toLocalDate();
    }

    public static String libelle(YearMonth m) { return NOMS[m.getMonthValue() - 1] + " " + m.getYear(); }

    /** Mois couvert par un paiement : la periode saisie, sinon la date de paiement. */
    public static YearMonth mois(Paiement p) {
        if (p == null) return null;
        if (p.getPeriode() != null) {
            String n = Normalizer.normalize(p.getPeriode().trim().toLowerCase(Locale.FRENCH), Normalizer.Form.NFD)
                    .replaceAll("\\p{M}", "");
            Matcher nom = NOM.matcher(n);
            if (nom.find() && MOIS.containsKey(nom.group(1))) {
                return YearMonth.of(Integer.parseInt(nom.group(2)), MOIS.get(nom.group(1)));
            }
            Matcher iso = ISO.matcher(n);
            if (iso.find()) {
                int mois = Integer.parseInt(iso.group(2));
                if (mois >= 1 && mois <= 12) return YearMonth.of(Integer.parseInt(iso.group(1)), mois);
            }
        }
        LocalDate d = date(p.getDatePaiement());
        return d == null ? null : YearMonth.from(d);
    }
}
