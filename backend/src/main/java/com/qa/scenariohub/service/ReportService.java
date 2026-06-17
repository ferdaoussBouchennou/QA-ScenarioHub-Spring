package com.qa.scenariohub.service;

import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.qa.scenariohub.entity.Bug;
import com.qa.scenariohub.entity.TestCampaign;
import com.qa.scenariohub.entity.TestExecution;
import com.qa.scenariohub.repository.TestCampaignRepository;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReportService {

    private final TestCampaignRepository testCampaignRepository;

    public byte[] generateCampaignPdfReport(Long campaignId) {
        TestCampaign campaign = testCampaignRepository.findById(campaignId)
                .orElseThrow(() -> new IllegalArgumentException("Campagne de test introuvable avec l'ID : " + campaignId));

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document();
            PdfWriter.getInstance(document, out);
            document.open();

            // Titres et Styles
            Font titleFont = new Font(Font.HELVETICA, 20, Font.BOLD);
            Font sectionFont = new Font(Font.HELVETICA, 14, Font.BOLD);
            Font normalFont = new Font(Font.HELVETICA, 10, Font.NORMAL);

            document.add(new Paragraph("Rapport de Campagne de Test : " + campaign.getName(), titleFont));
            document.add(new Paragraph("Statut : " + campaign.getStatus().name(), normalFont));
            document.add(new Paragraph("Description : " + (campaign.getDescription() != null ? campaign.getDescription() : "N/A"), normalFont));
            document.add(new Paragraph("Période : du " + campaign.getStartDate() + " au " + campaign.getEndDate(), normalFont));
            document.add(new Paragraph("\n"));

            // Section 1 : Exécutions de test
            document.add(new Paragraph("Exécutions de Cas de Test", sectionFont));
            document.add(new Paragraph("\n"));

            PdfPTable execTable = new PdfPTable(4);
            execTable.addCell("Cas de Test");
            execTable.addCell("Exécuté par");
            execTable.addCell("Statut");
            execTable.addCell("Date d'exécution");

            for (TestExecution execution : campaign.getExecutions()) {
                execTable.addCell(execution.getTestCase() != null ? execution.getTestCase().getTitle() : "N/A");
                execTable.addCell(execution.getExecutor() != null ? execution.getExecutor().getName() : "ID : " + execution.getExecutedBy());
                execTable.addCell(execution.getStatus().name());
                execTable.addCell(execution.getExecutedAt() != null ? execution.getExecutedAt().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")) : "N/A");
            }
            document.add(execTable);
            document.add(new Paragraph("\n"));

            // Section 2 : Bugs signalés
            document.add(new Paragraph("Bugs signalés lors de cette campagne", sectionFont));
            document.add(new Paragraph("\n"));

            PdfPTable bugTable = new PdfPTable(4);
            bugTable.addCell("Titre du Bug");
            bugTable.addCell("Sévérité");
            bugTable.addCell("Priorité");
            bugTable.addCell("Statut");

            for (Bug bug : campaign.getBugs()) {
                bugTable.addCell(bug.getTitle());
                bugTable.addCell(bug.getSeverity().name());
                bugTable.addCell(bug.getPriority().name());
                bugTable.addCell(bug.getStatus().name());
            }
            document.add(bugTable);

            document.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Erreur lors de la génération du rapport PDF", e);
        }
    }

    public byte[] generateCampaignExcelReport(Long campaignId) {
        TestCampaign campaign = testCampaignRepository.findById(campaignId)
                .orElseThrow(() -> new IllegalArgumentException("Campagne de test introuvable avec l'ID : " + campaignId));

        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Campagne - " + campaign.getId());

            // Titre de la campagne
            Row headerRow = sheet.createRow(0);
            headerRow.createCell(0).setCellValue("Campagne :");
            headerRow.createCell(1).setCellValue(campaign.getName());

            Row statusRow = sheet.createRow(1);
            statusRow.createCell(0).setCellValue("Statut :");
            statusRow.createCell(1).setCellValue(campaign.getStatus().name());

            Row dateRow = sheet.createRow(2);
            dateRow.createCell(0).setCellValue("Date Début :");
            dateRow.createCell(1).setCellValue(campaign.getStartDate() != null ? campaign.getStartDate().toString() : "N/A");

            // Espacement
            sheet.createRow(4);

            // Tableau des Exécutions
            Row tableHeader = sheet.createRow(5);
            tableHeader.createCell(0).setCellValue("Cas de Test");
            tableHeader.createCell(1).setCellValue("Exécuté par");
            tableHeader.createCell(2).setCellValue("Statut");
            tableHeader.createCell(3).setCellValue("Date");
            tableHeader.createCell(4).setCellValue("Remarques");

            int rowIdx = 6;
            for (TestExecution execution : campaign.getExecutions()) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(execution.getTestCase() != null ? execution.getTestCase().getTitle() : "N/A");
                row.createCell(1).setCellValue(execution.getExecutor() != null ? execution.getExecutor().getName() : "ID : " + execution.getExecutedBy());
                row.createCell(2).setCellValue(execution.getStatus().name());
                row.createCell(3).setCellValue(execution.getExecutedAt() != null ? execution.getExecutedAt().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")) : "N/A");
                row.createCell(4).setCellValue(execution.getNotes() != null ? execution.getNotes() : "");
            }

            workbook.write(out);
            return out.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Erreur lors de la génération du rapport Excel", e);
        }
    }
}
