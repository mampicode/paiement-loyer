package com.gestionloyer.service;

import com.gestionloyer.model.Foyer;
import com.gestionloyer.model.Lot;
import com.gestionloyer.repository.FoyerRepository;
import com.gestionloyer.repository.LotRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class LotService {

    private final LotRepository lotRepository;
    private final FoyerRepository foyerRepository;

    public LotService(LotRepository lotRepository, FoyerRepository foyerRepository) {
        this.lotRepository = lotRepository;
        this.foyerRepository = foyerRepository;
    }

    public Lot ajouter(Lot lot, Long idFoyer) {
        Foyer foyer = foyerRepository.findById(idFoyer)
                .orElseThrow(() -> new RuntimeException("Foyer introuvable"));
        List<Lot> lotsExistants = lotRepository.findByFoyerIdFoyer(idFoyer);

        if ("MAISON".equalsIgnoreCase(foyer.getTypeFoyer()) && !lotsExistants.isEmpty()) {
            throw new RuntimeException("Une maison ne peut contenir qu’un seul lot");
        }

        if (lot.getNumero() == null || lot.getNumero().isBlank()) {
            String type = lot.getTypeLot() == null ? "" : lot.getTypeLot().toUpperCase();
            String prefix = type.startsWith("STUDIO") ? "ST" : type.startsWith("CHAMBRE") ? "CH" : type.startsWith("MAISON") ? "M" : "A";
            lot.setNumero(prefix + "-" + String.format("%03d", lotsExistants.size() + 1));
        }

        lot.setIdLot(null);
        lot.setStatut(statutNormalise(lot.getStatut()));
        if (lot.getLoyerBase() == null) lot.setLoyerBase(0.0);
        lot.setFoyer(foyer);
        return lotRepository.save(lot);
    }

    public List<Lot> lister() {
        return lotRepository.findAll();
    }

    public List<Lot> listerParFoyer(Long idFoyer) {
        return lotRepository.findByFoyerIdFoyer(idFoyer);
    }

    public List<Lot> listerLibres() {
        return lotRepository.findAll().stream()
                .filter(l -> "DISPONIBLE".equals(statutNormalise(l.getStatut()))).toList();
    }

    public Optional<Lot> trouverParId(Long id) {
        return lotRepository.findById(id);
    }

    public Lot modifier(Long id, Lot details) {
        Lot lot = lotRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Lot introuvable"));

        if (details.getNumero() != null) lot.setNumero(details.getNumero());
        if (details.getTypeLot() != null) lot.setTypeLot(details.getTypeLot());
        if (details.getSurface() != null) lot.setSurface(details.getSurface());
        if (details.getNombrePieces() != null) lot.setNombrePieces(details.getNombrePieces());
        if (details.getEtage() != null) lot.setEtage(details.getEtage());
        if (details.getLoyerBase() != null) lot.setLoyerBase(details.getLoyerBase());
        if (details.getCaution() != null) lot.setCaution(details.getCaution());
        if (details.getDescription() != null) lot.setDescription(details.getDescription());
        if (details.getStatut() != null) lot.setStatut(statutNormalise(details.getStatut()));

        return lotRepository.save(lot);
    }

    public Lot changerStatut(Long id, String statut) {
        Lot lot = lotRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Lot introuvable"));
        lot.setStatut(statut);
        return lotRepository.save(lot);
    }

    public void supprimer(Long id) {
        Lot lot = lotRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Lot introuvable"));
        lot.setStatut("INACTIF");
        lotRepository.save(lot);
    }

    private static String statutNormalise(String statut) {
        if (statut == null || statut.isBlank() || "LIBRE".equalsIgnoreCase(statut)) return "DISPONIBLE";
        return statut.toUpperCase(java.util.Locale.ROOT);
    }
}
