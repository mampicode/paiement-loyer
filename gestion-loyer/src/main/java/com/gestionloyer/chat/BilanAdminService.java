package com.gestionloyer.chat;

import com.gestionloyer.dto.ChatResponse.Indicateur;
import com.gestionloyer.dto.ChatResponse.Point;
import com.gestionloyer.dto.ChatResponse.Serie;
import com.gestionloyer.model.ContratLocation;
import com.gestionloyer.model.Paiement;
import com.gestionloyer.service.*;
import com.gestionloyer.util.Periodes;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

import static com.gestionloyer.chat.Contexte.*;

/** Indicateurs globaux. Les noms de locataires sont remplaces par des pseudonymes avant l'envoi a l'IA. */
@Service
public class BilanAdminService {
    private final FoyerService foyers;
    private final LotService lots;
    private final ContratService contrats;
    private final PaiementService paiements;
    private final ImpayeService impayes;
    private final ReclamationService reclamations;
    private final UtilisateurService utilisateurs;
    private final EcheancierService echeancier;

    public BilanAdminService(FoyerService foyers, LotService lots, ContratService contrats, PaiementService paiements,
                             ImpayeService impayes, ReclamationService reclamations,
                             UtilisateurService utilisateurs, EcheancierService echeancier) {
        this.foyers = foyers;
        this.lots = lots;
        this.contrats = contrats;
        this.paiements = paiements;
        this.impayes = impayes;
        this.reclamations = reclamations;
        this.utilisateurs = utilisateurs;
        this.echeancier = echeancier;
    }

    private record Retard(String pseudo, String logement, int mois, double montant, LocalDate depuis) {}

    public Contexte construire() {
        LocalDate aujourdhui = LocalDate.now();
        YearMonth courant = YearMonth.from(aujourdhui);
        Map<String, String> sections = nouvellesSections();
        Map<String, String> pseudonymes = new LinkedHashMap<>();

        var listeLots = lots.lister();
        var listeContrats = contrats.lister();
        var listePaiements = paiements.lister();
        int nbLocataires = utilisateurs.listerLocataires().size();
        List<ContratLocation> actifs = listeContrats.stream().filter(c -> "EN_COURS".equalsIgnoreCase(c.getStatut())).toList();
        long occupes = listeLots.stream().filter(l -> "OCCUPE".equalsIgnoreCase(l.getStatut())).count();
        long disponibles = lots.listerLibres().size();
        long lotsActifs = listeLots.stream().filter(l -> !"INACTIF".equalsIgnoreCase(l.getStatut())).count();
        double attendu = actifs.stream().mapToDouble(c -> nz(c.getMontantLoyer())).sum();

        sections.put("Parc et locations (contrats)", "- Foyers (biens) : " + foyers.lister().size()
                + "\n- Lots : " + lotsActifs + " (occupés " + occupes + ", disponibles " + disponibles + ")"
                + "\n- Taux d'occupation : " + (lotsActifs == 0 ? 0 : Math.round(occupes * 100.0 / lotsActifs)) + " %"
                + "\n- Locataires : " + nbLocataires
                + "\n- Contrats : " + listeContrats.size() + " (en cours " + actifs.size() + ", résiliés "
                + listeContrats.stream().filter(c -> "RESILIE".equalsIgnoreCase(c.getStatut())).count() + ")"
                + "\n- Loyers mensuels des contrats en cours : " + ar(attendu)
                + "\n- L'application ne gère pas de catégorie « propriétaire ».");

        // Encaissements par date de paiement, 6 derniers mois
        List<Point> points = new ArrayList<>();
        StringBuilder revenus = new StringBuilder("| Mois | Encaissé | Paiements | Évolution |\n|---|---|---|---|\n");
        double precedent = -1;
        for (int i = 5; i >= 0; i--) {
            YearMonth m = courant.minusMonths(i);
            List<Paiement> duMois = listePaiements.stream()
                    .filter(p -> "VALIDE".equalsIgnoreCase(p.getStatut()) && p.getDatePaiement() != null)
                    .filter(p -> m.equals(YearMonth.from(Periodes.date(p.getDatePaiement())))).toList();
            double total = duMois.stream().mapToDouble(p -> nz(p.getMontant())).sum();
            String evolution = precedent > 0 ? String.format(Locale.FRANCE, "%+.0f %%", (total - precedent) * 100 / precedent) : "-";
            revenus.append("| ").append(Periodes.libelle(m)).append(" | ").append(ar(total)).append(" | ")
                    .append(duMois.size()).append(" | ").append(evolution).append(" |\n");
            points.add(new Point(Periodes.libelle(m), total));
            precedent = total;
        }
        sections.put("Revenus encaissés des 6 derniers mois", revenus.toString().trim());

        List<Paiement> enAttente = listePaiements.stream().filter(p -> "EN_ATTENTE".equalsIgnoreCase(p.getStatut())).toList();
        double totalAttente = enAttente.stream().mapToDouble(p -> nz(p.getMontant())).sum();
        sections.put("Paiements en attente de validation",
                enAttente.size() + " paiement(s), total " + ar(totalAttente));

        Map<Long, List<Paiement>> parContrat = listePaiements.stream()
                .filter(p -> p.getContrat() != null)
                .collect(Collectors.groupingBy(p -> p.getContrat().getIdContrat()));
        List<Retard> retards = new ArrayList<>();
        double payePeriodeCourante = 0;
        for (ContratLocation c : actifs) {
            var echeances = echeancier.calculer(c, parContrat.getOrDefault(c.getIdContrat(), List.of()), aujourdhui);
            payePeriodeCourante += echeances.stream().filter(e -> e.mois().equals(courant))
                    .mapToDouble(EcheancierService.Echeance::paye).sum();
            var enRetard = echeances.stream().filter(e -> e.enRetard(aujourdhui)).toList();
            if (enRetard.isEmpty() || c.getLocataire() == null) continue;
            var u = c.getLocataire().getUtilisateur();
            String pseudo = "LOC-" + c.getLocataire().getIdUtilisateur();
            pseudonymes.put(pseudo, u == null ? pseudo : texte(u.getPrenom() + " " + u.getNom()));
            var lot = c.getLot();
            retards.add(new Retard(pseudo,
                    lot == null ? "-" : texte((lot.getFoyer() == null ? "" : lot.getFoyer().getNom() + " / ") + lot.getNumero()),
                    enRetard.size(),
                    enRetard.stream().mapToDouble(EcheancierService.Echeance::reste).sum(),
                    enRetard.get(0).dateEcheance()));
        }
        retards.sort(Comparator.comparingDouble(Retard::montant).reversed());
        double totalRetards = retards.stream().mapToDouble(Retard::montant).sum();
        StringBuilder tableau = new StringBuilder("Total : " + ar(totalRetards) + " sur " + retards.size() + " contrat(s).");
        if (!retards.isEmpty()) {
            tableau.append("\n\n| Locataire | Logement | Mois dus | Montant | Depuis |\n|---|---|---|---|---|\n");
            retards.stream().limit(15).forEach(r -> tableau.append("| ").append(r.pseudo()).append(" | ")
                    .append(r.logement()).append(" | ").append(r.mois()).append(" | ").append(ar(r.montant()))
                    .append(" | ").append(jour(r.depuis())).append(" |\n"));
            if (retards.size() > 15) tableau.append("(").append(retards.size() - 15).append(" autres contrats)");
        }
        sections.put("Retards calculés (loyer exigible le 5, contrats en cours)", tableau.toString().trim());

        var fiches = impayes.listerEnCours();
        sections.put("Fiches d'impayés saisies (page Impayés)", fiches.size() + " fiche(s) en cours, montant restant "
                + ar(fiches.stream().mapToDouble(i -> nz(i.getMontantRestant() != null ? i.getMontantRestant() : i.getMontantDu())).sum()));

        var statuts = reclamations.lister().stream().collect(Collectors.groupingBy(
                r -> String.valueOf(r.getStatut()), TreeMap::new, Collectors.counting()));
        sections.put("Réclamations par statut", statuts.isEmpty() ? "Aucune réclamation."
                : statuts.entrySet().stream().map(e -> "- " + texte(e.getKey()) + " : " + e.getValue())
                .collect(Collectors.joining("\n")));

        double recouvrement = attendu == 0 ? 0 : payePeriodeCourante * 100 / attendu;
        sections.put("Synthèse financière de " + Periodes.libelle(courant),
                "- Loyers attendus : " + ar(attendu)
                + "\n- Payés au titre de ce mois : " + ar(payePeriodeCourante)
                + "\n- Taux de recouvrement : " + Math.round(recouvrement) + " %"
                + "\n- Encaissements du mois (toutes périodes) : " + ar(points.get(points.size() - 1).valeur()));

        return new Contexte(sections, List.of(
                new Indicateur("Locataires", String.valueOf(nbLocataires)),
                new Indicateur("Lots occupés", occupes + " / " + lotsActifs),
                new Indicateur("Encaissé ce mois", ar(points.get(points.size() - 1).valeur())),
                new Indicateur("En attente", ar(totalAttente)),
                new Indicateur("Retards", ar(totalRetards))),
                new Serie("Encaissements mensuels", points), pseudonymes);
    }

    private static double nz(Double d) { return d == null ? 0 : d; }
}
