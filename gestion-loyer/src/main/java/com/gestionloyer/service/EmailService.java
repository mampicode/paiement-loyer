package com.gestionloyer.service;

import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.mail.internet.MimeMessage;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendOtpEmail(String to, String code) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject("Code de réinitialisation - Gestion Loyer");
        message.setText("Votre code de réinitialisation est : " + code + "\n\nCe code expire dans 10 minutes.");
        mailSender.send(message);
    }

    public void sendLocataireAccessEmail(String to, String nom, String prenom, String motDePasse) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject("Vos identifiants - Gestion Loyer");
        message.setText("Bonjour " + prenom + " " + nom + ",\n\n"
                + "Votre compte locataire a été créé.\n"
                + "Adresse e-mail : " + to + "\n"
                + "Mot de passe temporaire : " + motDePasse + "\n\n"
                + "Veuillez vous connecter et choisir un nouveau mot de passe lors de votre première connexion.\n\n"
                + "Akany FLM");
        mailSender.send(message);
    }

    public void sendEmailWithAttachment(String to, String subject, String text, byte[] pdfBytes, String pdfFileName) throws Exception {
        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true);
        helper.setTo(to);
        helper.setSubject(subject);
        helper.setText(text, true);
        helper.addAttachment(pdfFileName, new ByteArrayResource(pdfBytes));
        mailSender.send(message);
    }

    public void sendPaymentConfirmationEmail(String to, String prenom, String nom, String numeroQuittance,
                                             byte[] quittancePdf) {
        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setTo(to);
            helper.setSubject("Efa voamarina ny fandoavana - Quittance " + numeroQuittance);
            helper.setText("Salama " + prenom + " " + nom + ",\n\n"
                    + "Voamarina tao amin'ny Akany FLM ny fandoavanareo.\n"
                    + "Eo amin'ny rakitra miaraka amin'ity mailaka ity ny quittance manamarina ny fandoavana.\n\n"
                    + "Laharan'ny quittance : " + numeroQuittance + "\n\n"
                    + "Akany FLM — Fitantanana trano hofanina", false);
            helper.addAttachment("quittance-" + numeroQuittance + ".pdf",
                    new ByteArrayResource(quittancePdf));
            mailSender.send(mimeMessage);
        } catch (Exception exception) {
            throw new RuntimeException("Impossible d'envoyer l'e-mail de confirmation", exception);
        }
    }
}