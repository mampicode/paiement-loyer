package com.gestionloyer.controller;

import com.gestionloyer.security.Acces;
import com.gestionloyer.model.Paiement;
import com.gestionloyer.service.PaiementService;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/paiements")
@CrossOrigin(origins = "*")
public class PaiementController {

    private final PaiementService paiementService;

    private final Acces acces;

    public PaiementController(PaiementService paiementService, Acces acces) {
        this.acces = acces;
        this.paiementService = paiementService;
    }

    @PostMapping("/contrat/{idContrat}")
    public Paiement enregistrer(@PathVariable Long idContrat, @RequestBody Paiement paiement) {
        acces.verifierContrat(idContrat);
        // Un locataire ne fait que declarer : la validation reste reservee a l'administrateur.
        if (!acces.courant().estAdmin()) paiement.setStatut("EN_ATTENTE");
        return paiementService.enregistrer(idContrat, paiement);
    }

    @GetMapping
    public List<Paiement> lister() {
        return paiementService.lister();
    }

    @GetMapping("/contrat/{idContrat}")
    public List<Paiement> parContrat(@PathVariable Long idContrat) {
        acces.verifierContrat(idContrat);
        return paiementService.listerParContrat(idContrat);
    }

    @GetMapping("/{id}")
    public Paiement getById(@PathVariable Long id) {
        return paiementService.trouverParId(id);
    }

    @GetMapping("/contrat/{idContrat}/solde")
    public Map<String, Object> solde(@PathVariable Long idContrat) {
        acces.verifierContrat(idContrat);
        Map<String, Object> response = new HashMap<>();
        response.put("idContrat", idContrat);
        response.put("solde", paiementService.calculerSolde(idContrat));
        return response;
    }

    @PatchMapping("/{id}/annuler")
    public Paiement annuler(@PathVariable Long id) {
        return paiementService.annuler(id);
    }

    @PatchMapping("/{id}/valider")
    public Paiement valider(@PathVariable Long id) {
        return paiementService.valider(id);
    }

    @GetMapping("/verifier/{numeroQuittance}")
    public Map<String, Object> verifier(@PathVariable String numeroQuittance) {
        return paiementService.verifierQuittance(numeroQuittance);
    }
}