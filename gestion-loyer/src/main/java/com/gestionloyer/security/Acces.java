package com.gestionloyer.security;

import com.gestionloyer.repository.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/** Isolation des donnees : un locataire n'atteint que ce qui lui appartient. */
@Component
public class Acces {
    private final ContratLocationRepository contrats;
    private final PaiementRepository paiements;
    private final DocumentRepository documents;
    private final NotificationRepository notifications;

    public Acces(ContratLocationRepository contrats, PaiementRepository paiements,
                 DocumentRepository documents, NotificationRepository notifications) {
        this.contrats = contrats;
        this.paiements = paiements;
        this.documents = documents;
        this.notifications = notifications;
    }

    public UtilisateurConnecte courant() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UtilisateurConnecte u)) {
            throw new AccessDeniedException("Authentification requise");
        }
        return u;
    }

    public void verifierUtilisateur(Long idUtilisateur) {
        UtilisateurConnecte u = courant();
        if (!u.estAdmin() && !u.id().equals(idUtilisateur)) refuser();
    }

    public void verifierContrat(Long idContrat) {
        UtilisateurConnecte u = courant();
        if (u.estAdmin()) return;
        boolean sien = idContrat != null && contrats.findById(idContrat)
                .map(c -> c.getLocataire() != null && u.id().equals(c.getLocataire().getIdUtilisateur()))
                .orElse(false);
        if (!sien) refuser();
    }

    public void verifierPaiement(Long idPaiement) {
        if (courant().estAdmin()) return;
        Long idContrat = paiements.findById(idPaiement)
                .map(p -> p.getContrat() == null ? null : p.getContrat().getIdContrat()).orElse(null);
        verifierContrat(idContrat);
    }

    public void verifierDocument(Long idDocument) {
        if (courant().estAdmin()) return;
        Long proprietaire = documents.findById(idDocument)
                .map(d -> d.getUtilisateur() == null ? null : d.getUtilisateur().getIdUtilisateur()).orElse(null);
        if (!courant().id().equals(proprietaire)) refuser();
    }

    public void verifierNotification(Long idNotification) {
        if (courant().estAdmin()) return;
        Long proprietaire = notifications.findById(idNotification)
                .map(n -> n.getUtilisateur() == null ? null : n.getUtilisateur().getIdUtilisateur()).orElse(null);
        if (!courant().id().equals(proprietaire)) refuser();
    }

    private void refuser() { throw new AccessDeniedException("Accès refusé à cette ressource"); }
}
