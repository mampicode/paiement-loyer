package com.gestionloyer.chat;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** Client des API "chat completions" compatibles OpenAI (Groq, Gemini, DeepSeek...). */
@Component
public class AiClient {
    private static final Logger log = LoggerFactory.getLogger(AiClient.class);

    private record Fournisseur(String nom, String url, String modele, String cle) {}

    private static final Map<String, String> URLS = Map.of(
            "groq", "https://api.groq.com/openai/v1",
            "gemini", "https://generativelanguage.googleapis.com/v1beta/openai",
            "deepseek", "https://api.deepseek.com");
    private static final Map<String, String> MODELES = Map.of(
            "groq", "openai/gpt-oss-120b",
            "gemini", "gemini-3.8-flash",
            "deepseek", "deepseek-chat");

    private final ObjectMapper mapper;
    private final List<Fournisseur> fournisseurs = new ArrayList<>();
    private final Duration delai;
    private final HttpClient http;

    public AiClient(ObjectMapper mapper, Environment env) {
        this.mapper = mapper;
        ajouter(env, "ai.");
        ajouter(env, "ai.fallback.");
        this.delai = Duration.ofSeconds(env.getProperty("ai.timeout-seconds", Integer.class, 30));
        this.http = HttpClient.newBuilder().connectTimeout(delai).build();
    }

    private void ajouter(Environment env, String prefixe) {
        String cle = env.getProperty(prefixe + "api-key", "").trim();
        if (cle.isEmpty()) return;
        String nom = env.getProperty(prefixe + "provider", "").trim().toLowerCase();
        String base = env.getProperty(prefixe + "base-url", "").trim();
        if (base.isEmpty()) base = URLS.getOrDefault(nom, "");
        String modele = env.getProperty(prefixe + "model", "").trim();
        if (modele.isEmpty()) modele = MODELES.getOrDefault(nom, "");
        if (base.isEmpty() || modele.isEmpty()) {
            log.warn("Fournisseur IA '{}' ignoré : précisez base-url et model", nom);
            return;
        }
        fournisseurs.add(new Fournisseur(nom, base.replaceAll("/+$", "") + "/chat/completions", modele, cle));
    }

    /** Essaie le fournisseur principal puis celui de secours. */
    public String completer(List<Map<String, String>> messages) throws AiException {
        if (fournisseurs.isEmpty()) {
            throw new AiException("L'assistant IA n'est pas encore configuré (clé API absente sur le serveur).");
        }
        AiException derniere = null;
        for (Fournisseur f : fournisseurs) {
            try {
                return appeler(f, messages);
            } catch (AiException e) {
                log.warn("IA {} : {}", f.nom(), e.getMessage());
                derniere = e;
            }
        }
        throw derniere;
    }

    private String appeler(Fournisseur f, List<Map<String, String>> messages) throws AiException {
        try {
            String corps = mapper.writeValueAsString(Map.of(
                    "model", f.modele(), "messages", messages, "temperature", 0.2, "max_tokens", 1500));
            HttpRequest requete = HttpRequest.newBuilder(URI.create(f.url()))
                    .timeout(delai)
                    .header("Authorization", "Bearer " + f.cle())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(corps))
                    .build();
            HttpResponse<String> reponse = http.send(requete, HttpResponse.BodyHandlers.ofString());
            int statut = reponse.statusCode();
            if (statut == 429) throw new AiException("Le quota gratuit du service IA est atteint. Réessayez plus tard.");
            if (statut == 401 || statut == 403) throw new AiException("La clé API du service IA est refusée.");
            if (statut < 200 || statut >= 300) {
                throw new AiException("Le service IA est indisponible (code " + statut + ").");
            }
            JsonNode racine = mapper.readTree(reponse.body());
            String texte = racine.path("choices").path(0).path("message").path("content").asString("").trim();
            if (texte.isEmpty()) throw new AiException("Le service IA n'a retourné aucune réponse.");
            return texte;
        } catch (HttpTimeoutException e) {
            throw new AiException("Le service IA a mis trop de temps à répondre.");
        } catch (IOException e) {
            throw new AiException("Erreur réseau : le service IA est injoignable.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AiException("La demande a été interrompue.");
        } catch (IllegalArgumentException | tools.jackson.core.JacksonException e) {
            throw new AiException("Réponse ou configuration IA invalide.");
        }
    }
}
