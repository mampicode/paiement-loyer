package com.gestionloyer.security;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Fenetre glissante en memoire (une seule instance de serveur). */
public class RateLimiter {
    private final int maximum;
    private final long fenetreMillis;
    private final Map<Object, Deque<Long>> appels = new ConcurrentHashMap<>();

    public RateLimiter(int maximum, long fenetreSecondes) {
        this.maximum = maximum;
        this.fenetreMillis = fenetreSecondes * 1000;
    }

    public boolean autoriser(Object cle) {
        Deque<Long> file = appels.computeIfAbsent(cle, k -> new ArrayDeque<>());
        synchronized (file) {
            long maintenant = System.currentTimeMillis();
            while (!file.isEmpty() && file.peekFirst() <= maintenant - fenetreMillis) file.pollFirst();
            if (file.size() >= maximum) return false;
            file.addLast(maintenant);
            return true;
        }
    }
}
