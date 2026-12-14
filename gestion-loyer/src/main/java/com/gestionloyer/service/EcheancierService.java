package com.gestionloyer.service;

import com.gestionloyer.model.ContratLocation;
import com.gestionloyer.model.Paiement;
import com.gestionloyer.util.Periodes;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;

/**
 * Echeancier d'un contrat : un loyer par mois, exigible le 5 (regle affichee dans l'espace locataire).
 * Seuls les paiements VALIDE soldent un mois ; EN_ATTENTE est indique a part.
 */
@Service
public class EcheancierService {
    public static final int JOUR_ECHEANCE = 5;

    public record Echeance(Long idContrat, YearMonth mois, LocalDate dateEcheance,
                           double loyer, double paye, double enAttente) {
        public double reste() { return Math.max(0, Math.round((loyer - paye) * 100) / 100.0); }
        public boolean enRetard(LocalDate aujourdhui) { return reste() > 0 && dateEcheance.isBefore(aujourdhui); }
    }

    /** Echeances depuis le debut du contrat jusqu'au mois prochain (ou la fin du contrat). */
    public List<Echeance> calculer(ContratLocation contrat, List<Paiement> paiements, LocalDate aujourdhui) {
        List<Echeance> resultat = new ArrayList<>();
        LocalDate debut = Periodes.date(contrat.getDateDebut());
        if (debut == null || contrat.getMontantLoyer() == null) return resultat;

        YearMonth dernier = YearMonth.from(aujourdhui).plusMonths(1);
        LocalDate fin = Periodes.date(contrat.getDateFin());
        if (fin != null && YearMonth.from(fin).isBefore(dernier)) dernier = YearMonth.from(fin);
        // Un contrat resilie n'a pas de date de resiliation : on ne genere pas d'arrieres pour lui.
        if ("RESILIE".equalsIgnoreCase(contrat.getStatut())) return resultat;

        for (YearMonth m = YearMonth.from(debut); !m.isAfter(dernier); m = m.plusMonths(1)) {
            YearMonth mois = m;
            double paye = somme(paiements, mois, "VALIDE");
            double attente = somme(paiements, mois, "EN_ATTENTE");
            LocalDate echeance = mois.atDay(JOUR_ECHEANCE);
            if (echeance.isBefore(debut)) echeance = debut;
            resultat.add(new Echeance(contrat.getIdContrat(), mois, echeance,
                    contrat.getMontantLoyer(), paye, attente));
        }
        return resultat;
    }

    private double somme(List<Paiement> paiements, YearMonth mois, String statut) {
        return paiements.stream()
                .filter(p -> p.getMontant() != null && statut.equalsIgnoreCase(p.getStatut()))
                .filter(p -> mois.equals(Periodes.mois(p)))
                .mapToDouble(Paiement::getMontant).sum();
    }
}
