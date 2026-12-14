package com.gestionloyer.service;

import com.gestionloyer.model.ContratLocation;
import com.gestionloyer.model.Foyer;
import com.gestionloyer.model.Impaye;
import com.gestionloyer.model.Lot;
import com.gestionloyer.model.Paiement;
import com.gestionloyer.model.Rapport;
import com.gestionloyer.repository.ContratLocationRepository;
import com.gestionloyer.repository.FoyerRepository;
import com.gestionloyer.repository.ImpayeRepository;
import com.gestionloyer.repository.LotRepository;
import com.gestionloyer.repository.PaiementRepository;
import com.gestionloyer.repository.RapportRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class RapportService {

    private final RapportRepository rapportRepository;
    private final PaiementRepository paiementRepository;
    private final ImpayeRepository impayeRepository;
    private final ContratLocationRepository contratRepository;
    private final LotRepository lotRepository;
    private final FoyerRepository foyerRepository;

    public RapportService(RapportRepository rapportRepository,
                          PaiementRepository paiementRepository,
                          ImpayeRepository impayeRepository,
                          ContratLocationRepository contratRepository,
                          LotRepository lotRepository,
                          FoyerRepository foyerRepository) {
        this.rapportRepository = rapportRepository;
        this.paiementRepository = paiementRepository;
        this.impayeRepository = impayeRepository;
        this.contratRepository = contratRepository;
        this.lotRepository = lotRepository;
        this.foyerRepository = foyerRepository;
    }

    public Map<String, Object> chiffreAffaires(Integer mois, Integer annee) {
        List<Paiement> paiements = paiementRepository.findAll();
        Calendar calendar = Calendar.getInstance();
        int targetYear = annee != null ? annee : calendar.get(Calendar.YEAR);

        double total = paiements.stream()
                .filter(p -> p.getMontant() != null && "VALIDE".equalsIgnoreCase(p.getStatut()) && p.getDatePaiement() != null)
                .filter(p -> {
                    calendar.setTime(p.getDatePaiement());
                    return calendar.get(Calendar.YEAR) == targetYear
                            && (mois == null || calendar.get(Calendar.MONTH) + 1 == mois);
                })
                .mapToDouble(Paiement::getMontant)
                .sum();

        long nombrePaiements = paiements.stream()
                .filter(p -> p.getMontant() != null && "VALIDE".equalsIgnoreCase(p.getStatut()) && p.getDatePaiement() != null)
                .filter(p -> {
                    calendar.setTime(p.getDatePaiement());
                    return calendar.get(Calendar.YEAR) == targetYear
                            && (mois == null || calendar.get(Calendar.MONTH) + 1 == mois);
                })
                .count();

        Map<String, Object> result = new HashMap<>();
        result.put("type", "CA");
        result.put("totalEncaissements", total);
        result.put("nombrePaiements", nombrePaiements);
        return result;
    }

    public Map<String, Object> situationImpayes(Integer mois, Integer annee) {
        List<Impaye> impayes = impayeRepository.findByStatut("EN_COURS");
        Calendar calendar = Calendar.getInstance();
        int targetYear = annee != null ? annee : calendar.get(Calendar.YEAR);

        List<Impaye> filtered = impayes.stream()
                .filter(i -> i.getDateCreation() != null)
                .filter(i -> {
                    calendar.setTime(i.getDateCreation());
                    return calendar.get(Calendar.YEAR) == targetYear
                            && (mois == null || calendar.get(Calendar.MONTH) + 1 == mois);
                })
                .toList();

        double total = filtered.stream()
                .mapToDouble(i -> i.getMontantRestant() != null ? i.getMontantRestant() :
                        (i.getMontantDu() != null ? i.getMontantDu() : 0.0))
                .sum();

        Map<String, Object> result = new HashMap<>();
        result.put("type", "IMPAYES");
        result.put("nombreImpayes", filtered.size());
        result.put("montantTotal", total);
        return result;
    }

    public Map<String, Object> rapportPaiements(Integer mois, Integer annee) {
        List<Paiement> paiements = paiementRepository.findAll();
        Calendar calendar = Calendar.getInstance();

        int targetYear = annee != null ? annee : calendar.get(Calendar.YEAR);
        int targetMonth = mois != null ? mois : calendar.get(Calendar.MONTH) + 1;

        List<Map<String, Object>> series = new ArrayList<>();
        String[] monthNames = {"Jan.", "Fév.", "Mars", "Avril", "Mai", "Juin",
                "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."};

        for (int month = 1; month <= 12; month++) {
            final int currentMonth = month;
            double value = paiements.stream()
                    .filter(p -> "VALIDE".equalsIgnoreCase(p.getStatut()) && p.getDatePaiement() != null)
                    .filter(p -> {
                        calendar.setTime(p.getDatePaiement());
                        return calendar.get(Calendar.YEAR) == targetYear
                                && calendar.get(Calendar.MONTH) + 1 == currentMonth;
                    })
                    .mapToDouble(p -> p.getMontant() != null ? p.getMontant() : 0.0)
                    .sum();

            Map<String, Object> entry = new LinkedHashMap<>();
            entry.put("month", monthNames[month - 1]);
            entry.put("value", value);
            entry.put("monthNumber", month);
            series.add(entry);
        }

        Map<String, Double> modeTotals = new LinkedHashMap<>();
        double totalMode = 0.0;
        for (Paiement paiement : paiements) {
            if (!"VALIDE".equalsIgnoreCase(paiement.getStatut()) || paiement.getMontant() == null) continue;
            calendar.setTime(paiement.getDatePaiement() != null ? paiement.getDatePaiement() : new java.util.Date());
            if (calendar.get(Calendar.YEAR) != targetYear) continue;
            if (mois != null && calendar.get(Calendar.MONTH) + 1 != targetMonth) continue;

            String mode = normalizeMode(paiement.getModePaiement());
            double montant = paiement.getMontant();
            modeTotals.put(mode, modeTotals.getOrDefault(mode, 0.0) + montant);
            totalMode += montant;
        }

        List<Map<String, Object>> modes = new ArrayList<>();
        for (Map.Entry<String, Double> entry : modeTotals.entrySet()) {
            Map<String, Object> mode = new LinkedHashMap<>();
            mode.put("label", entry.getKey());
            mode.put("value", totalMode > 0 ? Math.round(entry.getValue() * 1000.0 / totalMode) / 10.0 : 0.0);
            modes.add(mode);
        }

        List<Map<String, Object>> foyers = new ArrayList<>();
        for (Foyer foyer : foyerRepository.findAll()) {
            if (foyer.getStatut() != null && !"ACTIF".equalsIgnoreCase(foyer.getStatut())) continue;

            List<Lot> lots = lotRepository.findByFoyerIdFoyer(foyer.getIdFoyer());
            List<ContratLocation> contrats = new ArrayList<>();
            for (Lot lot : lots) {
                contrats.addAll(contratRepository.findByLotIdLot(lot.getIdLot()));
            }

            double attendu = contrats.stream()
                    .filter(c -> "EN_COURS".equalsIgnoreCase(c.getStatut()))
                    .mapToDouble(c -> c.getMontantLoyer() != null ? c.getMontantLoyer() : 0.0)
                    .sum();

            double encaisse = paiements.stream()
                    .filter(p -> "VALIDE".equalsIgnoreCase(p.getStatut()) && p.getContrat() != null
                            && p.getContrat().getLot() != null
                            && p.getContrat().getLot().getFoyer() != null
                            && foyer.getIdFoyer().equals(p.getContrat().getLot().getFoyer().getIdFoyer())
                            && p.getDatePaiement() != null)
                    .filter(p -> {
                        calendar.setTime(p.getDatePaiement());
                        return calendar.get(Calendar.YEAR) == targetYear
                                && (mois == null || calendar.get(Calendar.MONTH) + 1 == targetMonth);
                    })
                    .mapToDouble(p -> p.getMontant() != null ? p.getMontant() : 0.0)
                    .sum();

            long lotsOccupes = contrats.stream()
                    .filter(c -> "EN_COURS".equalsIgnoreCase(c.getStatut()))
                    .count();

            double reste = Math.max(attendu - encaisse, 0.0);
            double taux = attendu > 0 ? encaisse * 100.0 / attendu : 0.0;

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("foyer", foyer.getNom());
            row.put("lots", lotsOccupes + " / " + lots.size());
            row.put("attendu", attendu);
            row.put("encaisse", encaisse);
            row.put("reste", reste);
            row.put("taux", taux);
            foyers.add(row);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("series", series);
        result.put("modes", modes);
        result.put("foyers", foyers);
        result.put("annee", targetYear);
        result.put("mois", targetMonth);
        return result;
    }

    private String normalizeMode(String mode) {
        if (mode == null || mode.isBlank()) return "Autre";
        String normalized = mode.trim().toUpperCase(Locale.ROOT).replace("_", " ");
        if (normalized.contains("MOBILE")) return "Mobile Money";
        if (normalized.contains("VIREMENT")) return "Virement";
        if (normalized.contains("ESPECE")) return "Espèces";
        if (normalized.contains("CHEQUE")) return "Chèque";
        return normalized.substring(0, 1).toUpperCase(Locale.ROOT) + normalized.substring(1).toLowerCase(Locale.ROOT);
    }

    public Rapport sauvegarderMeta(Rapport rapport) {
        return rapportRepository.save(rapport);
    }

    public List<Rapport> lister() {
        return rapportRepository.findAll();
    }
}