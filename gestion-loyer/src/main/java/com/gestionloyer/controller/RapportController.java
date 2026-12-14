package com.gestionloyer.controller;

import com.gestionloyer.model.Rapport;
import com.gestionloyer.service.RapportService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/rapports")
@CrossOrigin(origins = "*")
public class RapportController {

    private final RapportService rapportService;

    public RapportController(RapportService rapportService) {
        this.rapportService = rapportService;
    }

    @GetMapping("/ca")
    public Map<String, Object> ca(
            @RequestParam(required = false) Integer mois,
            @RequestParam(required = false) Integer annee) {
        return rapportService.chiffreAffaires(mois, annee);
    }

    @GetMapping("/impayes")
    public Map<String, Object> impayes(
            @RequestParam(required = false) Integer mois,
            @RequestParam(required = false) Integer annee) {
        return rapportService.situationImpayes(mois, annee);
    }

    @GetMapping
    public List<Rapport> lister() {
        return rapportService.lister();
    }

    @PostMapping
    public Rapport sauvegarder(@RequestBody Rapport rapport) {
        return rapportService.sauvegarderMeta(rapport);
    }

    @GetMapping("/paiements")
    public Map<String, Object> paiements(
            @RequestParam(required = false) Integer mois,
            @RequestParam(required = false) Integer annee) {
        return rapportService.rapportPaiements(mois, annee);
    }
}