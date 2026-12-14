package com.gestionloyer.service;

import com.gestionloyer.model.Paiement;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfContentByte;
import com.lowagie.text.pdf.PdfGState;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.text.SimpleDateFormat;
import java.util.Locale;

@Service
public class QuittancePdfService {

    private static final Color INK = new Color(38, 55, 73);
    private static final Color MUTED = new Color(101, 119, 136);
    private static final Color LINE = new Color(222, 228, 232);
    private static final Color RED = new Color(171, 68, 76);
    private static final Color TEAL = new Color(27, 128, 128);

    @Value("${quittance.verification-base-url:http://192.168.0.108:5173/verify}")
    private String verificationBaseUrl;

    public byte[] generer(Paiement paiement) {
        try {
            Document document = new Document(PageSize.A4, 42, 42, 36, 36);
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            PdfWriter writer = PdfWriter.getInstance(document, output);
            document.open();

            PdfContentByte canvas = writer.getDirectContentUnder();

            // Bordure fine de la quittance.
            canvas.saveState();
            canvas.setColorStroke(LINE);
            canvas.setLineWidth(0.8f);
            canvas.rectangle(24, 24, PageSize.A4.getWidth() - 48, PageSize.A4.getHeight() - 48);
            canvas.stroke();
            canvas.restoreState();

            // Trois cachets centraux en filigrane. Aucun texte « Ny filoha » n'est repris dans l'image.
            ajouterCachets(canvas, writer);

            DecimalFormatSymbols symbols = new DecimalFormatSymbols(Locale.FRENCH);
            symbols.setGroupingSeparator(' ');
            DecimalFormat moneyFormat = new DecimalFormat("#,##0", symbols);
            SimpleDateFormat dateFormat = new SimpleDateFormat("dd/MM/yyyy", Locale.FRENCH);

            String montant = moneyFormat.format(paiement.getMontant() == null ? 0 : paiement.getMontant()) + " Ar";
            String datePaiement = paiement.getDatePaiement() == null ? "—" : dateFormat.format(paiement.getDatePaiement());
            String numero = paiement.getNumeroQuittance() == null ? "—" : paiement.getNumeroQuittance();
            String reference = paiement.getReference() == null ? "—" : paiement.getReference();

            String nomLocataire = "Locataire";
            String identifiant = "—";
            if (paiement.getContrat() != null && paiement.getContrat().getLocataire() != null
                    && paiement.getContrat().getLocataire().getUtilisateur() != null) {
                var utilisateur = paiement.getContrat().getLocataire().getUtilisateur();
                String prenom = utilisateur.getPrenom() == null ? "" : utilisateur.getPrenom();
                String nom = utilisateur.getNom() == null ? "" : utilisateur.getNom();
                nomLocataire = (prenom + " " + nom).trim();
                if (nomLocataire.isEmpty()) nomLocataire = "Locataire";
                identifiant = utilisateur.getIdUtilisateur() == null ? "—" : utilisateur.getIdUtilisateur().toString();
            }

            // En-tête institutionnel : texte centré avec logo à droite.
            PdfPTable header = new PdfPTable(2);
            header.setWidthPercentage(100);
            header.setWidths(new float[]{4.6f, 1f});

            PdfPCell institution = new PdfPCell();
            institution.setBorder(Rectangle.NO_BORDER);
            institution.setHorizontalAlignment(Element.ALIGN_CENTER);
            institution.setPaddingTop(8);
            Paragraph organisation = new Paragraph("FIANCONANA LOTERANA MALAGASY\nSYNODAN-PARITANY AFOVOANY",
                    new Font(Font.HELVETICA, 8, Font.BOLD, TEAL));
            organisation.setAlignment(Element.ALIGN_CENTER);
            organisation.setLeading(10, 0);
            institution.addElement(organisation);
            header.addCell(institution);

            PdfPCell logoCell = new PdfPCell();
            logoCell.setBorder(Rectangle.NO_BORDER);
            logoCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
            try {
                ClassPathResource logoResource = new ClassPathResource("logo-akany-flm.png");
                if (logoResource.exists()) {
                    Image logo = Image.getInstance(logoResource.getContentAsByteArray());
                    logo.scaleToFit(52, 52);
                    logo.setAlignment(Element.ALIGN_RIGHT);
                    logoCell.addElement(logo);
                }
            } catch (Exception ignored) {
                // Le document reste utilisable sans logo.
            }
            header.addCell(logoCell);
            document.add(header);

            Paragraph titre = new Paragraph("QUITANCE DE PAIEMENT",
                    new Font(Font.HELVETICA, 16, Font.BOLD, INK));
            titre.setAlignment(Element.ALIGN_CENTER);
            titre.setSpacingAfter(16);
            document.add(titre);

            // Carte 1 : déclaration de paiement.
            PdfPTable declaration = creerCarte();
            declaration.addCell(carteTitre("Déclaration de paiement"));

            PdfPTable declarationDetails = new PdfPTable(4);
            declarationDetails.setWidthPercentage(100);
            declarationDetails.setWidths(new float[]{1.25f, 1.2f, 1.25f, 0.8f});
            declarationDetails.getDefaultCell().setBorder(Rectangle.NO_BORDER);
            declarationDetails.addCell(champ("LOCATAIRE", nomLocataire));
            declarationDetails.addCell(champ("IDENTIFIANT LOYER", identifiant));
            declarationDetails.addCell(champ("DATE D'ÉMISSION", datePaiement));
            declarationDetails.addCell(champ("", ""));

            PdfPCell declarationCell = new PdfPCell(declarationDetails);
            declarationCell.setBorder(Rectangle.NO_BORDER);
            declarationCell.setPadding(12);
            declaration.addCell(declarationCell);
            document.add(declaration);

            // Carte 2 : quittance.
            PdfPTable quittance = creerCarte();
            quittance.addCell(carteTitreAvecEtat("Quittance", "VALIDÉ"));

            PdfPTable firstRow = new PdfPTable(3);
            firstRow.setWidthPercentage(100);
            firstRow.setWidths(new float[]{1.25f, 1.25f, 1.25f});
            firstRow.getDefaultCell().setBorder(Rectangle.NO_BORDER);
            firstRow.addCell(champ("RÉFÉRENCE DU QUITTANCE", numero));
            firstRow.addCell(champ("STATUT", "VALIDÉ"));
            firstRow.addCell(champ("DATE DE PAIEMENT EFFECTIVE", datePaiement));

            PdfPTable secondRow = new PdfPTable(3);
            secondRow.setWidthPercentage(100);
            secondRow.setWidths(new float[]{1.25f, 1.25f, 1.25f});
            secondRow.getDefaultCell().setBorder(Rectangle.NO_BORDER);
            secondRow.addCell(champ("LOCATAIRE", nomLocataire));
            secondRow.addCell(champ("TITRE / MOTIF", "HOFAN-TRANO"));
            secondRow.addCell(champ("MONTANT PAYÉ", montant));

            PdfPCell rows = new PdfPCell();
            rows.setBorder(Rectangle.NO_BORDER);
            rows.setPadding(12);
            rows.addElement(firstRow);
            rows.addElement(new Paragraph(" ", new Font(Font.HELVETICA, 4)));
            rows.addElement(secondRow);
            quittance.addCell(rows);

            PdfPTable information = new PdfPTable(1);
            information.setWidthPercentage(100);
            information.getDefaultCell().setBorder(Rectangle.NO_BORDER);
            PdfPCell informationCell = new PdfPCell();
            informationCell.setBorder(Rectangle.NO_BORDER);
            informationCell.setPaddingTop(8);
            informationCell.setPaddingBottom(8);
            informationCell.setPaddingLeft(12);
            informationCell.setPaddingRight(12);
            informationCell.addElement(etiquette("Détails du paiement"));
            informationCell.addElement(ligneInfo("LOCATAIRE", nomLocataire));
            informationCell.addElement(ligneInfo("DATE", datePaiement));
            informationCell.addElement(ligneInfo("RÉFÉRENCE", reference));
            informationCell.addElement(ligneInfo("MONTANT", montant));
            information.addCell(informationCell);
            quittance.addCell(information);
            document.add(quittance);

            // Zone basse : signature, code, mention administrative.
            PdfPTable bottom = new PdfPTable(3);
            bottom.setWidthPercentage(100);
            bottom.setWidths(new float[]{1.25f, 0.7f, 1.05f});
            bottom.setSpacingBefore(16);

            PdfPCell signature = new PdfPCell();
            signature.setBorder(Rectangle.NO_BORDER);
            signature.setPadding(8);
            signature.addElement(new Paragraph("SIGNATURE", new Font(Font.HELVETICA, 7, Font.BOLD, MUTED)));
            signature.addElement(new Paragraph("\nNatao tamin'ny " + dateFormat.format(new java.util.Date()),
                    new Font(Font.HELVETICA, 8, Font.NORMAL, MUTED)));
            bottom.addCell(signature);

            PdfPCell code = new PdfPCell();
            code.setBorder(Rectangle.NO_BORDER);
            code.setPadding(8);
            code.setHorizontalAlignment(Element.ALIGN_CENTER);
            code.addElement(new Paragraph("", new Font(Font.HELVETICA, 1)));
            dessinerCodeVisuel(canvas, code, numero);
            bottom.addCell(code);

            PdfPCell validation = new PdfPCell();
            validation.setBorder(Rectangle.BOX);
            validation.setBorderColor(LINE);
            validation.setPadding(10);
            validation.setHorizontalAlignment(Element.ALIGN_CENTER);
            validation.addElement(new Paragraph("ZONE DE VALIDATION",
                    new Font(Font.HELVETICA, 8, Font.BOLD, INK)));
            validation.addElement(new Paragraph("CACHET AKANY FLM",
                    new Font(Font.HELVETICA, 9, Font.BOLD, RED)));
            validation.addElement(new Paragraph("Document officiel",
                    new Font(Font.HELVETICA, 7, Font.NORMAL, MUTED)));
            bottom.addCell(validation);
            document.add(bottom);

            Paragraph footer = new Paragraph("Quittance de paiement — Fianonana Loterana Malagasy",
                    new Font(Font.HELVETICA, 8, Font.BOLD, MUTED));
            footer.setAlignment(Element.ALIGN_CENTER);
            footer.setSpacingBefore(18);
            document.add(footer);

            document.close();
            return output.toByteArray();
        } catch (Exception exception) {
            throw new RuntimeException("Tsy afaka namorona ny quittance PDF", exception);
        }
    }

    private void ajouterCachets(PdfContentByte canvas, PdfWriter writer) {
        try {
            ClassPathResource stampResource = new ClassPathResource("cachet-akany-flm.png");
            if (!stampResource.exists()) return;
            Image stamp = Image.getInstance(stampResource.getContentAsByteArray());
            PdfGState state = new PdfGState();
            state.setFillOpacity(0.11f);
            state.setStrokeOpacity(0.11f);

            PdfContentByte stampCanvas = writer.getDirectContentUnder();
            stampCanvas.saveState();
            stampCanvas.setGState(state);

            stamp.scaleToFit(150, 150);
            stamp.setAbsolutePosition(80, 510);
            stampCanvas.addImage(stamp);

            stamp.scaleToFit(130, 130);
            stamp.setAbsolutePosition(370, 350);
            stampCanvas.addImage(stamp);

            stamp.scaleToFit(120, 120);
            stamp.setAbsolutePosition(470, 170);
            stampCanvas.addImage(stamp);

            stampCanvas.restoreState();
        } catch (Exception ignored) {
            // Aucun cachet n'est affiché si le fichier est indisponible.
        }
    }

    private PdfPTable creerCarte() {
        PdfPTable table = new PdfPTable(1);
        table.setWidthPercentage(100);
        table.setSpacingBefore(8);
        table.setSpacingAfter(8);
        table.getDefaultCell().setBorder(Rectangle.BOX);
        table.getDefaultCell().setBorderColor(LINE);
        return table;
    }

    private PdfPCell carteTitre(String titre) {
        PdfPCell cell = new PdfPCell(new Paragraph(titre,
                new Font(Font.HELVETICA, 12, Font.BOLD, INK)));
        cell.setBorder(Rectangle.NO_BORDER);
        cell.setPadding(12);
        return cell;
    }

    private PdfPCell carteTitreAvecEtat(String titre, String etat) {
        PdfPTable header = new PdfPTable(2);
        header.setWidthPercentage(100);
        header.setWidths(new float[]{3f, 1f});
        header.getDefaultCell().setBorder(Rectangle.NO_BORDER);

        PdfPCell title = new PdfPCell(new Paragraph(titre,
                new Font(Font.HELVETICA, 12, Font.BOLD, INK)));
        title.setBorder(Rectangle.NO_BORDER);
        title.setPadding(12);

        PdfPCell status = new PdfPCell(new Paragraph(etat,
                new Font(Font.HELVETICA, 7, Font.BOLD, RED)));
        status.setHorizontalAlignment(Element.ALIGN_CENTER);
        status.setPadding(5);
        status.setBorder(Rectangle.BOX);
        status.setBorderColor(new Color(231, 177, 177));

        header.addCell(title);
        header.addCell(status);

        PdfPCell wrapper = new PdfPCell(header);
        wrapper.setBorder(Rectangle.NO_BORDER);
        return wrapper;
    }

    private PdfPCell champ(String label, String valeur) {
        PdfPCell cell = new PdfPCell();
        cell.setBorder(Rectangle.NO_BORDER);
        cell.setPadding(4);
        cell.addElement(new Paragraph(label,
                new Font(Font.HELVETICA, 6.5f, Font.BOLD, MUTED)));
        cell.addElement(new Paragraph(valeur,
                new Font(Font.HELVETICA, 9, Font.BOLD, INK)));
        return cell;
    }

    private Paragraph etiquette(String texte) {
        Paragraph p = new Paragraph(texte, new Font(Font.HELVETICA, 10, Font.BOLD, INK));
        p.setSpacingAfter(8);
        return p;
    }

    private Paragraph ligneInfo(String label, String valeur) {
        Paragraph p = new Paragraph(label + " : " + valeur,
                new Font(Font.HELVETICA, 8.5f, Font.NORMAL, INK));
        p.setSpacingAfter(5);
        return p;
    }

    private void dessinerCodeVisuel(PdfContentByte canvas, PdfPCell code, String numero) {
        try {
            String baseUrl = verificationBaseUrl.endsWith("/")
                    ? verificationBaseUrl.substring(0, verificationBaseUrl.length() - 1)
                    : verificationBaseUrl;
            String verificationUrl = baseUrl + "/" + numero;

            BitMatrix matrix = new QRCodeWriter().encode(
                    verificationUrl,
                    BarcodeFormat.QR_CODE,
                    180,
                    180
            );
            BufferedImage qrImage = MatrixToImageWriter.toBufferedImage(matrix);
            java.io.ByteArrayOutputStream qrOutput = new java.io.ByteArrayOutputStream();
            javax.imageio.ImageIO.write(qrImage, "png", qrOutput);

            Image qr = Image.getInstance(qrOutput.toByteArray());
            qr.scaleAbsolute(72, 72);
            qr.setAlignment(Element.ALIGN_CENTER);
            code.addElement(qr);
            code.addElement(new Paragraph(numero,
                    new Font(Font.HELVETICA, 6, Font.BOLD, MUTED)));
        } catch (Exception exception) {
            code.addElement(new Paragraph("QR INDISPONIBLE",
                    new Font(Font.HELVETICA, 7, Font.BOLD, RED)));
        }
    }

    private String moisMalagasy(String periode) {
        if (periode == null) return "";
        String normalized = periode.toLowerCase(Locale.FRENCH).trim();
        normalized = normalized
                .replace("janvier", "Janoary").replace("février", "Febroary").replace("fevrier", "Febroary")
                .replace("mars", "Martsa").replace("avril", "Aprily").replace("mai", "Mey")
                .replace("juin", "Jona").replace("juillet", "Jolay").replace("août", "Aogositra")
                .replace("aout", "Aogositra").replace("septembre", "Septambra")
                .replace("octobre", "Oktobra").replace("novembre", "Novambra")
                .replace("décembre", "Desambra").replace("decembre", "Desambra");
        if (normalized.isEmpty()) return "";
        return normalized.substring(0, 1).toUpperCase(Locale.FRENCH) + normalized.substring(1);
    }
}
