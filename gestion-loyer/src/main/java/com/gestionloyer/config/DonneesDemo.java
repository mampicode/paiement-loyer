package com.gestionloyer.config;

import com.gestionloyer.model.*;
import com.gestionloyer.repository.*;
import com.gestionloyer.security.PasswordService;
import com.gestionloyer.util.Periodes;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.Date;

/** Jeu de donnees FICTIF pour la base SQLite locale vide. Jamais actif avec Oracle. */
@Component
@Profile("dev-sqlite & !prod-oracle")
public class DonneesDemo implements CommandLineRunner {
    private final RoleRepository roles;
    private final UtilisateurRepository utilisateurs;
    private final LocataireRepository locataires;
    private final FoyerRepository foyers;
    private final LotRepository lots;
    private final ContratLocationRepository contrats;
    private final PaiementRepository paiements;
    private final PasswordService mots;
    private final boolean actif;

    public DonneesDemo(RoleRepository roles, UtilisateurRepository utilisateurs, LocataireRepository locataires,
                       FoyerRepository foyers, LotRepository lots, ContratLocationRepository contrats,
                       PaiementRepository paiements, PasswordService mots,
                       @Value("${app.demo-data:false}") boolean actif) {
        this.roles = roles;
        this.utilisateurs = utilisateurs;
        this.locataires = locataires;
        this.foyers = foyers;
        this.lots = lots;
        this.contrats = contrats;
        this.paiements = paiements;
        this.mots = mots;
        this.actif = actif;
    }

    @Override
    public void run(String... args) {
        if (!actif || utilisateurs.count() > 0) return;
        Role admin = roles.save(new Role("ADMIN", "Administrateur"));
        Role locataire = roles.save(new Role("LOCATAIRE", "Locataire"));
        utilisateur("Demo", "Admin", "admin@demo.test", admin);

        Foyer foyer = new Foyer();
        foyer.setNom("Foyer Démo");
        foyer.setTypeFoyer("Immeuble");
        foyer.setAdresse("Lot 1 Andrainjato");
        foyer.setVille("Fianarantsoa");
        foyer = foyers.save(foyer);

        for (int i = 1; i <= 3; i++) {
            Lot lot = new Lot();
            lot.setNumero("A-00" + i);
            lot.setTypeLot("Appartement");
            lot.setLoyerBase(150000.0 + (i - 1) * 20000);
            lot.setStatut(i < 3 ? "OCCUPE" : "DISPONIBLE");
            lot.setFoyer(foyer);
            lot = lots.save(lot);
            if (i == 3) continue;

            Utilisateur u = utilisateur("Locataire" + i, "Test", "locataire" + i + "@demo.test", locataire);
            Locataire l = new Locataire();
            l.setUtilisateur(u);
            l = locataires.save(l);

            LocalDate debut = LocalDate.now().withDayOfMonth(1).minusMonths(5);
            ContratLocation contrat = new ContratLocation();
            contrat.setLocataire(l);
            contrat.setLot(lot);
            contrat.setDateDebut(date(debut));
            contrat.setDateFin(date(debut.plusYears(1)));
            contrat.setMontantLoyer(lot.getLoyerBase());
            contrat.setCaution(lot.getLoyerBase());
            contrat = contrats.save(contrat);

            // Locataire 1 : un mois de retard et un paiement en attente ; locataire 2 : davantage de retards
            for (int m = 0; m < (i == 1 ? 5 : 3); m++) {
                paiement(contrat, debut.plusMonths(m), "VALIDE");
            }
            if (i == 1) paiement(contrat, debut.plusMonths(5), "EN_ATTENTE");
        }
        LoggerFactory.getLogger(getClass()).info("Données de démonstration créées (admin@demo.test, locataire1@demo.test)");
    }

    private Utilisateur utilisateur(String nom, String prenom, String email, Role role) {
        Utilisateur u = new Utilisateur();
        u.setNom(nom);
        u.setPrenom(prenom);
        u.setEmail(email);
        u.setMotDePasse(mots.hacher("DemoLocal#2026"));
        u.setRole(role);
        return utilisateurs.save(u);
    }

    private void paiement(ContratLocation contrat, LocalDate mois, String statut) {
        Paiement p = new Paiement();
        p.setContrat(contrat);
        p.setMontant(contrat.getMontantLoyer());
        p.setDatePaiement(date(mois.plusDays(2).isAfter(LocalDate.now()) ? LocalDate.now() : mois.plusDays(2)));
        p.setPeriode(Periodes.libelle(YearMonth.from(mois)));
        p.setModePaiement("ESPECES");
        p.setStatut(statut);
        paiements.save(p);
    }

    private static Date date(LocalDate d) {
        return Date.from(d.atStartOfDay(ZoneId.systemDefault()).toInstant());
    }
}
