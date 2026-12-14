package com.gestionloyer.service;

import com.gestionloyer.util.Periodes;
import java.time.LocalDate;
import com.gestionloyer.model.ContratLocation;
import com.gestionloyer.model.Paiement;
import com.gestionloyer.repository.ContratLocationRepository;
import com.gestionloyer.repository.PaiementRepository;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class PaiementService {

    private final PaiementRepository paiementRepository;
    private final ContratLocationRepository contratRepository;
    private final EmailService emailService;
    private final QuittancePdfService quittancePdfService;
    private final NotificationService notificationService;
    private final EcheancierService echeancierService;

    public PaiementService(PaiementRepository paiementRepository,
                           ContratLocationRepository contratRepository,
                           EmailService emailService,
                           QuittancePdfService quittancePdfService,
                           NotificationService notificationService,
                           EcheancierService echeancierService) {
        this.echeancierService = echeancierService;
        this.paiementRepository = paiementRepository;
        this.contratRepository = contratRepository;
        this.emailService = emailService;
        this.quittancePdfService = quittancePdfService;
        this.notificationService = notificationService;
    }

    public Paiement enregistrer(Long idContrat, Paiement paiement) {
        ContratLocation contrat = contratRepository.findById(idContrat)
                .orElseThrow(() -> new RuntimeException("Contrat introuvable"));

        if (paiement.getMontant() == null || paiement.getMontant() <= 0) {
            throw new RuntimeException("Le montant du paiement doit être supérieur à zéro");
        }

        String periodeKey = periodeKey(paiement);
        if (periodeKey == null) {
            throw new RuntimeException("La période du paiement est obligatoire");
        }

        double alreadyReserved = paiementRepository.findByContratIdContrat(idContrat).stream()
                .filter(p -> !"ANNULE".equalsIgnoreCase(p.getStatut()))
                .filter(p -> periodeKey(p) != null && periodeKey(p).equals(periodeKey))
                .mapToDouble(Paiement::getMontant)
                .sum();

        double montantMensuel = contrat.getMontantLoyer() == null ? 0 : contrat.getMontantLoyer();
        double reste = montantMensuel - alreadyReserved;

        if (reste <= 0.009) {
            throw new RuntimeException("Le loyer de cette période est déjà payé en totalité");
        }

        if (paiement.getMontant() > reste + 0.009) {
            throw new RuntimeException("Le montant dépasse le reste à payer pour cette période (" + formatMontant(reste) + " Ar)");
        }

        paiement.setIdPaiement(null); // jamais d'ecrasement d'un paiement existant
        paiement.setContrat(contrat);
        paiement.setStatut(normaliserStatut(paiement.getStatut()));
        paiement.setDateCreation(new Date());

        // Référence officielle de quittance
        paiement.setNumeroQuittance(genererNumeroQuittance());
        paiement.setDateEmissionQuittance(new Date());

        Paiement enregistre = paiementRepository.save(paiement);
        if ("VALIDE".equalsIgnoreCase(enregistre.getStatut())) {
            envoyerConfirmation(enregistre);
        } else if ("EN_ATTENTE".equalsIgnoreCase(enregistre.getStatut())) {
            notificationService.envoyerAuxAdministrateurs(
                "Nouvelle déclaration de paiement",
                "Un locataire a déclaré un paiement de " + formatMontant(enregistre.getMontant()) + " Ar.",
                "PAIEMENT"
            );
        }
        return enregistre;
    }

    public List<Paiement> lister() {
        return paiementRepository.findAll();
    }

    public List<Paiement> listerParContrat(Long idContrat) {
        return paiementRepository.findByContratIdContrat(idContrat);
    }

    public Paiement trouverParId(Long id) {
        return paiementRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Paiement introuvable"));
    }

    /** Arrieres a ce jour (loyers echus non regles). */
    public Double calculerSolde(Long idContrat) {
        ContratLocation contrat = contratRepository.findById(idContrat)
                .orElseThrow(() -> new RuntimeException("Contrat introuvable"));
        LocalDate aujourdhui = LocalDate.now();
        return echeancierService.calculer(contrat, paiementRepository.findByContratIdContrat(idContrat), aujourdhui)
                .stream().filter(e -> !e.dateEcheance().isAfter(aujourdhui))
                .mapToDouble(EcheancierService.Echeance::reste).sum();
    }

    public Paiement annuler(Long id) {
        Paiement paiement = trouverParId(id);
        paiement.setStatut("ANNULE");
        return paiementRepository.save(paiement);
    }

    public Paiement valider(Long id) {
        Paiement paiement = trouverParId(id);
        if (!"EN_ATTENTE".equalsIgnoreCase(paiement.getStatut())) {
            throw new RuntimeException("Seul un paiement en attente peut être validé");
        }
        paiement.setStatut("VALIDE");
        Paiement valide = paiementRepository.save(paiement);
        envoyerConfirmation(valide);
        return valide;
    }

    public Map<String, Object> verifierQuittance(String numeroQuittance) {
        Paiement paiement = paiementRepository.findByNumeroQuittance(numeroQuittance)
                .orElseThrow(() -> new RuntimeException("Quittance introuvable"));

        Map<String, Object> details = new HashMap<>();
        details.put("numeroQuittance", paiement.getNumeroQuittance());
        details.put("montant", paiement.getMontant());
        details.put("datePaiement", paiement.getDatePaiement());
        details.put("dateEmission", paiement.getDateEmissionQuittance());
        details.put("periode", paiement.getPeriode());
        details.put("modePaiement", paiement.getModePaiement());
        details.put("reference", paiement.getReference());
        details.put("statut", paiement.getStatut());

        if (paiement.getContrat() != null && paiement.getContrat().getLocataire() != null
                && paiement.getContrat().getLocataire().getUtilisateur() != null) {
            var utilisateur = paiement.getContrat().getLocataire().getUtilisateur();
            details.put("locataire", ((utilisateur.getPrenom() == null ? "" : utilisateur.getPrenom()) + " "
                    + (utilisateur.getNom() == null ? "" : utilisateur.getNom())).trim());
        } else {
            details.put("locataire", "Locataire");
        }
        details.put("authentique", "VALIDE".equalsIgnoreCase(paiement.getStatut()));
        return details;
    }

    private String periodeKey(Paiement paiement) {
        java.time.YearMonth mois = Periodes.mois(paiement);
        return mois == null ? null : mois.toString();
    }

    private String normaliserStatut(String statut) {
        if (statut == null || statut.trim().isEmpty()) return "VALIDE";
        String value = statut.trim().toUpperCase(java.util.Locale.FRENCH);
        return "EN_ATTENTE".equals(value) ? "EN_ATTENTE" : "VALIDE";
    }

    private String formatMontant(double montant) {
        return java.text.NumberFormat.getNumberInstance(java.util.Locale.FRANCE).format(Math.round(montant * 100.0) / 100.0);
    }

    private void envoyerConfirmation(Paiement paiement) {
        try {
            if (paiement == null || paiement.getContrat() == null
                    || paiement.getContrat().getLocataire() == null
                    || paiement.getContrat().getLocataire().getUtilisateur() == null) {
                return;
            }

            com.gestionloyer.model.Utilisateur utilisateur = paiement.getContrat().getLocataire().getUtilisateur();
            if (utilisateur.getEmail() == null || utilisateur.getEmail().isBlank()) {
                return;
            }

            byte[] pdf = quittancePdfService.generer(paiement);
            emailService.sendPaymentConfirmationEmail(
                    utilisateur.getEmail(),
                    utilisateur.getPrenom(),
                    utilisateur.getNom(),
                    paiement.getNumeroQuittance(),
                    pdf
            );
            notificationService.notifyPaymentConfirmation(utilisateur, paiement);
        } catch (Exception exception) {
            System.err.println("E-mail/quittance non envoyé pour le paiement "
                    + paiement.getIdPaiement() + " : " + exception.getMessage());
        }
    }

    private String genererNumeroQuittance() {
        SecureRandom random = new SecureRandom();
        int suffixe;
        do {
            suffixe = random.nextInt(100000000);
        } while (paiementRepository.findByNumeroQuittance(
                "QTC-" + java.time.Year.now().getValue() + "-" + String.format(java.util.Locale.ROOT, "%08d", suffixe)
        ).isPresent());
        return "QTC-" + java.time.Year.now().getValue() + "-" + String.format(java.util.Locale.ROOT, "%08d", suffixe);
    }
}