package com.gestionloyer.service;

import com.gestionloyer.model.Notification;
import com.gestionloyer.model.Utilisateur;
import com.gestionloyer.repository.NotificationRepository;
import com.gestionloyer.repository.UtilisateurRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UtilisateurRepository utilisateurRepository;

    public NotificationService(NotificationRepository notificationRepository,
                               UtilisateurRepository utilisateurRepository) {
        this.notificationRepository = notificationRepository;
        this.utilisateurRepository = utilisateurRepository;
    }

    public Notification envoyer(Long idUtilisateur, String titre, String message, String typeNotif) {
        Utilisateur user = utilisateurRepository.findById(idUtilisateur)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));

        Notification notif = new Notification();
        notif.setTitre(titre);
        notif.setMessage(message);
        notif.setTypeNotif(typeNotif);
        notif.setUtilisateur(user);
        notif.setLu("N");
        notif.setStatut("ENVOYEE");

        return notificationRepository.save(notif);
    }

    public List<Notification> listerParUtilisateur(Long idUtilisateur) {
        return notificationRepository.findByUtilisateurIdUtilisateur(idUtilisateur);
    }

    public Notification marquerLu(Long id) {
        Notification notif = notificationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Notification introuvable"));
        notif.setLu("O");
        return notificationRepository.save(notif);
    }

    public void envoyerAuxAdministrateurs(String titre, String message, String typeNotif) {
        for (Utilisateur utilisateur : utilisateurRepository.findAll()) {
            if (utilisateur.getRole() != null
                    && "ADMIN".equalsIgnoreCase(utilisateur.getRole().getLibelle())) {
                envoyer(utilisateur.getIdUtilisateur(), titre, message, typeNotif);
            }
        }
    }

    public void notifyPaymentConfirmation(Utilisateur utilisateur, com.gestionloyer.model.Paiement paiement) {
        if (utilisateur == null || utilisateur.getIdUtilisateur() == null || paiement == null) return;
        envoyer(
            utilisateur.getIdUtilisateur(),
            "Paiement confirmé",
            "Votre paiement de " + formatMontant(paiement.getMontant()) + " a été validé.",
            "PAIEMENT"
        );
    }

    private String formatMontant(Double montant) {
        if (montant == null) return "0 Ar";
        return java.text.NumberFormat.getNumberInstance(java.util.Locale.FRANCE).format(Math.round(montant * 100.0) / 100.0) + " Ar";
    }
}