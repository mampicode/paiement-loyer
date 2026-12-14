package com.gestionloyer.dto;

import java.util.List;

/** Ni identifiant ni role ici : ils viennent uniquement du jeton. */
public class ChatRequest {
    private String message;
    private List<ChatMessage> history;

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public List<ChatMessage> getHistory() { return history; }
    public void setHistory(List<ChatMessage> history) { this.history = history; }
}
