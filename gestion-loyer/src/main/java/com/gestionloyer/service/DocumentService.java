package com.gestionloyer.service;

import com.gestionloyer.model.Document;
import com.gestionloyer.model.Utilisateur;
import com.gestionloyer.model.Paiement;
import com.gestionloyer.model.ContratLocation;
import com.gestionloyer.repository.DocumentRepository;
import com.gestionloyer.repository.UtilisateurRepository;
import com.gestionloyer.repository.PaiementRepository;
import com.gestionloyer.repository.ContratLocationRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

@Service
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final PaiementRepository paiementRepository;
    private final ContratLocationRepository contratLocationRepository;
    private final String uploadDir = "uploads/";

    public DocumentService(DocumentRepository documentRepository,
                           UtilisateurRepository utilisateurRepository,
                           PaiementRepository paiementRepository,
                           ContratLocationRepository contratLocationRepository) {
        this.documentRepository = documentRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.paiementRepository = paiementRepository;
        this.contratLocationRepository = contratLocationRepository;
    }

    public Document uploadPourUtilisateur(Long idUtilisateur,
                                          String typeDocument,
                                          MultipartFile file) throws IOException {
        Utilisateur user = utilisateurRepository.findById(idUtilisateur)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));

        Files.createDirectories(Paths.get(uploadDir));

        if (file.isEmpty()) throw new RuntimeException("Le fichier est vide");
        // Nom assaini : aucun separateur de chemin ne doit venir du client.
        String originalName = file.getOriginalFilename() == null ? "fichier"
                : file.getOriginalFilename().replaceAll("^.*[/\\\\]", "").replaceAll("[^\\p{L}\\p{N} ._()-]", "_");
        if (originalName.length() > 100) originalName = originalName.substring(originalName.length() - 100);
        String extension = originalName.substring(originalName.lastIndexOf('.') + 1).toLowerCase();
        if (!java.util.Set.of("jpg", "jpeg", "png", "gif", "webp", "pdf").contains(extension)) {
            throw new RuntimeException("Format non accepté (images ou PDF uniquement)");
        }

        String storedName = UUID.randomUUID() + "_" + originalName;
        Path path = Paths.get(uploadDir + storedName);
        Files.write(path, file.getBytes());

        Document doc = new Document();
        doc.setNom(originalName);
        doc.setTypeDocument(typeDocument);
        doc.setCheminFichier(path.toString());
        doc.setTaille(file.getSize());
        doc.setFormat(extension.toUpperCase());
        doc.setUtilisateur(user);

        return documentRepository.save(doc);
    }

    public List<Document> listerParUtilisateur(Long idUtilisateur) {
        return documentRepository.findByUtilisateurIdUtilisateur(idUtilisateur);
    }

    public List<Document> listerParType(String type) {
        return documentRepository.findByTypeDocument(type);
    }

    public void supprimer(Long id) {
        documentRepository.deleteById(id);
    }

    public Document uploadPourPaiement(Long idUtilisateur,
                                       String typeDocument,
                                       MultipartFile file,
                                       Long idPaiement,
                                       Long idContrat) throws IOException {
        Document doc = uploadPourUtilisateur(idUtilisateur, typeDocument, file);

        if (idPaiement != null) {
            Paiement paiement = paiementRepository.findById(idPaiement)
                    .orElseThrow(() -> new RuntimeException("Paiement introuvable"));
            doc.setPaiement(paiement);
        }

        if (idContrat != null) {
            ContratLocation contrat = contratLocationRepository.findById(idContrat)
                    .orElseThrow(() -> new RuntimeException("Contrat introuvable"));
            doc.setContrat(contrat);
        }

        return documentRepository.save(doc);
    }

    public List<Document> listerParPaiement(Long idPaiement) {
        return documentRepository.findByPaiement_IdPaiement(idPaiement);
    }

    public Document trouver(Long id) {
        return documentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Document introuvable"));
    }
}