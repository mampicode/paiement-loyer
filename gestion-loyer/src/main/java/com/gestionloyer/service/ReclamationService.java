package com.gestionloyer.service;

import com.gestionloyer.model.Locataire;
import com.gestionloyer.model.Lot;
import com.gestionloyer.model.Reclamation;
import com.gestionloyer.repository.LocataireRepository;
import com.gestionloyer.repository.LotRepository;
import com.gestionloyer.repository.ReclamationRepository;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;

@Service
public class ReclamationService {

    private final ReclamationRepository reclamationRepository;
    private final LocataireRepository locataireRepository;
    private final LotRepository lotRepository;
    private final NotificationService notificationService;

    public ReclamationService(ReclamationRepository reclamationRepository,
                              LocataireRepository locataireRepository,
                              LotRepository lotRepository,
                              NotificationService notificationService) {
        this.reclamationRepository = reclamationRepository;
        this.locataireRepository = locataireRepository;
        this.lotRepository = lotRepository;
        this.notificationService = notificationService;
    }

    public Reclamation creer(Long idLocataire, Long idLot, Reclamation reclamation) {
        Locataire locataire = locataireRepository.findById(idLocataire)
                .orElseThrow(() -> new RuntimeException("Locataire introuvable"));
        reclamation.setIdReclamation(null);
        reclamation.setLocataire(locataire);

        if (idLot != null) {
            Lot lot = lotRepository.findById(idLot)
                    .orElseThrow(() -> new RuntimeException("Lot introuvable"));
            reclamation.setLot(lot);
        }

        reclamation.setStatut("OUVERTE");
        Reclamation sauvegarde = reclamationRepository.save(reclamation);
        notificationService.envoyerAuxAdministrateurs(
            "Nouvelle réclamation",
            reclamation.getTitre() == null ? "Un locataire a signalé un problème." : reclamation.getTitre(),
            "RECLAMATION"
        );
        return sauvegarde;
    }

    public List<Reclamation> lister() {
        return reclamationRepository.findAll();
    }

    public List<Reclamation> parLocataire(Long idLocataire) {
        return reclamationRepository.findByLocataireIdUtilisateur(idLocataire);
    }

    public Reclamation changerStatut(Long id, String statut) {
        Reclamation r = reclamationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Réclamation introuvable"));
        r.setStatut(statut);
        if ("RESOLUE".equalsIgnoreCase(statut)) {
            r.setDateResolution(new Date());
        }
        Reclamation sauvegarde = reclamationRepository.save(r);
        if (r.getLocataire() != null && r.getLocataire().getUtilisateur() != null) {
            notificationService.envoyer(
                r.getLocataire().getUtilisateur().getIdUtilisateur(),
                "Mise à jour de votre réclamation",
                "Votre réclamation est maintenant : " + r.getStatut(),
                "RECLAMATION"
            );
        }
        return sauvegarde;
    }
}