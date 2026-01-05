const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const PDFDocument = require("pdfkit");
const fs = require("fs");
const db = require("./db");
const moment = require("moment");
moment.locale('fr');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// API : paiement des salaires
app.post("/api/salaire/payer", (req, res) => {
  const { montantParEmploye, nombreEmployes } = req.body;
  const month = moment().format("MMMM YYYY"); // ex: "Novembre 2025"

  if (!montantParEmploye || !nombreEmployes) {
    return res.status(400).json({ message: "Données invalides" });
  }

  let insertQuery = `INSERT INTO salaries (employee_name, amount, month, status, receipt_path) VALUES ?`;

  let values = [];
  for (let i = 1; i <= nombreEmployes; i++) {
    values.push([`Employé #${i}`, montantParEmploye, month, "payé", ""]);
  }

  db.query(insertQuery, [values], (err, result) => {
    if (err) return res.status(500).json({ message: "Erreur DB", error: err });

    // Génération PDF
    const fileName = `recu_paiement_${Date.now()}.pdf`;
    const filePath = `./receipts/${fileName}`;

    const doc = new PDFDocument();
    doc.pipe(fs.createWriteStream(filePath));

    doc.fontSize(20).text("Reçu de Paiement Salaire - AgroPro", { underline: true });
    doc.moveDown();
    doc.fontSize(14).text(`Mois : ${month}`);
    doc.text(`Nombre d'employés payés : ${nombreEmployes}`);
    doc.text(`Montant par employé : ${montantParEmploye} FCFA`);
    doc.text(`Total payé : ${montantParEmploye * nombreEmployes} FCFA`);
    doc.text(`Date : ${moment().format("DD/MM/YYYY HH:mm")}`);

    doc.end();

    db.query(
      `UPDATE salaries SET receipt_path = ? WHERE month = ?`,
      [filePath, month]
    );

    return res.json({
      message: "✅ Paiement effectué + PDF généré",
      pdf: filePath
    });
  });
});

app.listen(5000, () => console.log("✅ Serveur lancé sur http://localhost:5000"));
