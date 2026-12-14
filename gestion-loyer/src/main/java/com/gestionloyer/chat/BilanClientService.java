package com.gestionloyer.chat;

import com.gestionloyer.dto.ChatResponse.Indicateur;
import com.gestionloyer.model.ContratLocation;
import com.gestionloyer.model.Lot;
import com.gestionloyer.model.Paiement;
import com.gestionloyer.service.*;
import com.gestionloyer.util.Periodes;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;

import static com.gestionloyer.chat.Contexte.*;

/** Situation d'UN locataire : uniquement ses contrats, paiements et reclamations. */
@Service
public class BilanClientService {
    private final ContratService contrats;
    private final PaiementService paiements;
    private final ReclamationService reclamations;
    private final EcheancierService echeancier;

    public BilanClientService(ContratService contrats, PaiementService paiements,
                              ReclamationService reclamations, EcheancierService echeancier) {
        this.contrats = contrats;
        this.paiements = paiements;
        this.reclamations = reclamations;
        this.echeancier = echeancier;
    }

    public Contexte construire(Long idLocataire) {
        LocalDate aujourdhui = LocalDate.now();
        Map<String, String> sections = nouvellesSections();
        StringBuilder detailContrats = new StringBuilder();
        List<EcheancierService.Echeance> echeances = new ArrayList<>();
        List<Paiement> tous = new ArrayList<>();
        double loyerMensuel = 0;

        for (ContratLocation c : contrats.listerParLocataire(idLocataire)) {
            List<Paiement> duContrat = paiements.listerParContrat(c.getIdContrat());
            tous.addAll(duContrat);
            echeances.addAll(echeancier.calculer(c, duContrat, aujourdhui));
            if ("EN_COURS".equalsIgnoreCase(c.getStatut())) loyerMensuel += nz(c.getMontantLoyer());
            Lot lot = c.getLot();
            detailContrats.append("- Contrat CTR-").append(String.format("%06d", c.getIdContrat()))
                    .append(" (").append(texte(c.getStatut())).append(") : ")
                    .append(lot == null || lot.getFoyer() == null ? "-" : texte(lot.getFoyer().getNom()))
                    .append(", lot ").append(lot == null ? "-" : texte(lot.getNumero()))
                    .append(" ; loyer ").append(ar(nz(c.getMontantLoyer())))
                    .append(" ; caution ").append(ar(nz(c.getCaution())))
                    .append(" ; du ").append(jour(Periodes.date(c.getDateDebut())))
                    .append(" au ").append(jour(Periodes.date(c.getDateFin()))).append('\n');
        }
        sections.put("Mes contrats", detailContrats.isEmpty()
                ? "Aucun contrat n'est associé à ce compte." : detailContrats.toString().trim());

        double paye = total(tous, "VALIDE");
        double attente = total(tous, "EN_ATTENTE");

        List<EcheancierService.Echeance> retards = echeances.stream()
                .filter(e -> e.enRetard(aujourdhui))
                .sorted(Comparator.comparing(EcheancierService.Echeance::dateEcheance)).toList();
        double arrieres = retards.stream().mapToDouble(EcheancierService.Echeance::reste).sum();
        sections.put("Retards de paiement (loyer exigible le 5 de chaque mois)", retards.isEmpty()
                ? "Aucun retard à ce jour." : tableau("Reste dû", retards, 12));

        List<EcheancierService.Echeance> prochaines = echeances.stream()
                .filter(e -> e.reste() > 0 && !e.enRetard(aujourdhui))
                .sorted(Comparator.comparing(EcheancierService.Echeance::dateEcheance)).limit(3).toList();
        sections.put("Prochaines échéances", prochaines.isEmpty()
                ? "Aucune échéance à venir d'ici le mois prochain." : tableau("Reste à payer", prochaines, 3));

        StringBuilder historique = new StringBuilder("| Période | Date | Montant | Mode | Statut |\n|---|---|---|---|---|\n");
        tous.stream()
                .sorted(Comparator.comparing((Paiement p) -> Optional.ofNullable(Periodes.date(p.getDatePaiement()))
                        .orElse(LocalDate.MIN)).reversed())
                .limit(10)
                .forEach(p -> historique.append("| ").append(texte(p.getPeriode()))
                        .append(" | ").append(jour(Periodes.date(p.getDatePaiement())))
                        .append(" | ").append(ar(nz(p.getMontant())))
                        .append(" | ").append(texte(p.getModePaiement()))
                        .append(" | ").append(texte(p.getStatut())).append(" |\n"));
        sections.put("Historique des paiements (" + tous.size() + " au total, 10 affichés au plus)",
                tous.isEmpty() ? "Aucun paiement enregistré." : historique.toString().trim());

        StringBuilder rec = new StringBuilder();
        reclamations.parLocataire(idLocataire).stream().limit(8).forEach(r -> rec.append("- ")
                .append(texte(r.getTitre())).append(" : ").append(texte(r.getStatut())).append('\n'));
        sections.put("Mes réclamations", rec.isEmpty() ? "Aucune réclamation." : rec.toString().trim());

        sections.put("Situation financière globale", "- Situation : " + (arrieres > 0 ? "En retard de " + ar(arrieres) : "À jour")
                + "\n- Loyer mensuel en cours : " + ar(loyerMensuel)
                + "\n- Total payé (validé) : " + ar(paye)
                + "\n- En attente de validation : " + ar(attente));

        return new Contexte(sections, List.of(
                new Indicateur("Loyer mensuel", ar(loyerMensuel)),
                new Indicateur("Total payé", ar(paye)),
                new Indicateur("En attente", ar(attente)),
                new Indicateur("Arriérés", ar(arrieres))), null, Map.of());
    }

    private static String tableau(String colonne, List<EcheancierService.Echeance> lignes, int max) {
        StringBuilder sb = new StringBuilder("| Mois | Échéance | " + colonne + " | Déclaré en attente |\n|---|---|---|---|\n");
        lignes.stream().limit(max).forEach(e -> sb.append("| ").append(Periodes.libelle(e.mois()))
                .append(" | ").append(jour(e.dateEcheance()))
                .append(" | ").append(ar(e.reste()))
                .append(" | ").append(e.enAttente() > 0 ? ar(e.enAttente()) : "-").append(" |\n"));
        if (lignes.size() > max) sb.append("(").append(lignes.size() - max).append(" autres mois non listés)\n");
        return sb.toString().trim();
    }

    private static double total(List<Paiement> paiements, String statut) {
        return paiements.stream().filter(p -> statut.equalsIgnoreCase(p.getStatut()))
                .mapToDouble(p -> nz(p.getMontant())).sum();
    }

    private static double nz(Double d) { return d == null ? 0 : d; }
}
