package com.gestionloyer.controller;

import com.gestionloyer.security.Acces;
import com.gestionloyer.model.Document;
import com.gestionloyer.service.DocumentService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

@RestController
@RequestMapping("/api/documents")
@CrossOrigin(origins = "*")
public class DocumentController {

    private final DocumentService documentService;

    private final Acces acces;

    public DocumentController(DocumentService documentService, Acces acces) {
        this.acces = acces;
        this.documentService = documentService;
    }

    @PostMapping("/utilisateur/{idUtilisateur}")
    public Document upload(@PathVariable Long idUtilisateur,
                           @RequestParam String typeDocument,
                           @RequestParam("file") MultipartFile file) throws Exception {
        acces.verifierUtilisateur(idUtilisateur);
        return documentService.uploadPourUtilisateur(idUtilisateur, typeDocument, file);
    }

    @PostMapping("/paiement-utilisateur/{idUtilisateur}")
    public Document uploadPaiement(@PathVariable Long idUtilisateur,
                                   @RequestParam String typeDocument,
                                   @RequestParam("file") MultipartFile file,
                                   @RequestParam(required = false) Long idPaiement,
                                   @RequestParam(required = false) Long idContrat) throws Exception {
        acces.verifierUtilisateur(idUtilisateur);
        if (idPaiement != null) acces.verifierPaiement(idPaiement);
        if (idContrat != null) acces.verifierContrat(idContrat);
        return documentService.uploadPourPaiement(idUtilisateur, typeDocument, file, idPaiement, idContrat);
    }

    @GetMapping("/utilisateur/{idUtilisateur}")
    public List<Document> parUtilisateur(@PathVariable Long idUtilisateur) {
        acces.verifierUtilisateur(idUtilisateur);
        return documentService.listerParUtilisateur(idUtilisateur);
    }

    @GetMapping("/type/{type}")
    public List<Document> parType(@PathVariable String type) {
        return documentService.listerParType(type);
    }

    @GetMapping("/paiement/{idPaiement}")
    public List<Document> parPaiement(@PathVariable Long idPaiement) {
        acces.verifierPaiement(idPaiement);
        return documentService.listerParPaiement(idPaiement);
    }

    @DeleteMapping("/{id}")
    public void supprimer(@PathVariable Long id) {
        documentService.supprimer(id);
    }

    @GetMapping("/file/{fileName:.+}")
    public ResponseEntity<byte[]> getFile(@PathVariable String fileName) throws Exception {
        Path racine = Paths.get("uploads").toAbsolutePath().normalize();
        Path filePath = racine.resolve(fileName).normalize();
        if (!filePath.startsWith(racine) || !Files.isRegularFile(filePath)) {
            return ResponseEntity.notFound().build();
        }
        byte[] data = Files.readAllBytes(filePath);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);
        headers.setContentDispositionFormData("attachment", fileName);
        return ResponseEntity.ok()
                .headers(headers)
                .body(data);
    }

    @GetMapping("/{id}/fichier")
    public ResponseEntity<byte[]> fichier(@PathVariable Long id) throws Exception {
        acces.verifierDocument(id);
        Document document = documentService.trouver(id);
        Path path = Paths.get(document.getCheminFichier());
        if (!Files.exists(path)) {
            return ResponseEntity.notFound().build();
        }

        byte[] bytes = Files.readAllBytes(path);
        String type = Files.probeContentType(path);
        MediaType mediaType = type != null ? MediaType.parseMediaType(type) : MediaType.APPLICATION_OCTET_STREAM;
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(mediaType);
        headers.setContentDisposition(org.springframework.http.ContentDisposition.inline().filename(document.getNom() != null ? document.getNom() : "justificatif").build());
        return ResponseEntity.ok().headers(headers).body(bytes);
    }
}