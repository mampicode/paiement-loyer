package com.gestionloyer.controller;

import com.gestionloyer.chat.ChatbotService;
import com.gestionloyer.dto.ChatRequest;
import com.gestionloyer.security.Acces;
import com.gestionloyer.security.RateLimiter;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@CrossOrigin(origins = "*")
public class ChatController {

    private final ChatbotService chatbot;
    private final Acces acces;
    private final RateLimiter parMinute = new RateLimiter(10, 60);
    private final RateLimiter parJour = new RateLimiter(150, 24 * 3600);

    public ChatController(ChatbotService chatbot, Acces acces) {
        this.chatbot = chatbot;
        this.acces = acces;
    }

    @PostMapping
    public ResponseEntity<?> chat(@RequestBody ChatRequest request) {
        var utilisateur = acces.courant();
        if (request.getMessage() == null || request.getMessage().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Le message est obligatoire"));
        }
        if (request.getMessage().length() > 1000) {
            return ResponseEntity.badRequest().body(Map.of("message", "Message trop long (1000 caractères maximum)"));
        }
        if (!parMinute.autoriser(utilisateur.id()) || !parJour.autoriser(utilisateur.id())) {
            return ResponseEntity.status(429)
                    .body(Map.of("message", "Trop de questions en peu de temps. Patientez un instant."));
        }
        return ResponseEntity.ok(chatbot.repondre(utilisateur, request));
    }
}
