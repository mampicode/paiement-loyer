package com.gestionloyer.repository;

import com.gestionloyer.model.Paiement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaiementRepository extends JpaRepository<Paiement, Long> {
    List<Paiement> findByContratIdContrat(Long idContrat);
    Optional<Paiement> findByNumeroQuittance(String numeroQuittance);
}