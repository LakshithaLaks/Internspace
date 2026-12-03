const PDFDocument = require("pdfkit");
const { formatReadableDate } = require("../utils/dateUtils");

/**
 * Generates and streams a professional Offer Letter PDF using PDFKit.
 */
function streamOfferLetterPdf(res, offerData, { inline = false } = {}) {
    const doc = new PDFDocument({
        size: "A4",
        margins: { top: 45, bottom: 45, left: 50, right: 50 },
        info: {
            Title: `InternSpace Offer Letter - ${offerData.reference_number}`,
            Author: "InternSpace"
        }
    });

    const filename = `InternSpace-Offer-Letter-${offerData.reference_number}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
        "Content-Disposition",
        `${inline ? "inline" : "attachment"}; filename="${filename}"`
    );

    doc.pipe(res);

    // Header banner
    doc.rect(0, 0, doc.page.width, 86).fill("#141831");
    doc.fillColor("#FFFFFF")
        .font("Helvetica-Bold")
        .fontSize(22)
        .text("INTERNSPACE", 50, 26);
    doc.fillColor("#A5B4FC")
        .font("Helvetica")
        .fontSize(10)
        .text("InternSpace Career Discovery & Internship Management Platform (internspace)", 50, 52);

    doc.fillColor("#FFFFFF")
        .font("Helvetica-Bold")
        .fontSize(11)
        .text("INTERNSHIP OFFER LETTER", doc.page.width - 240, 30, {
            width: 190,
            align: "right"
        });
    doc.fillColor("#CBD5E1")
        .font("Helvetica")
        .fontSize(9.5)
        .text(`Ref: ${offerData.reference_number}`, doc.page.width - 240, 48, {
            width: 190,
            align: "right"
        });

    doc.y = 104;

    // Issue Date & Applicant Block
    doc.fillColor("#334155").font("Helvetica-Bold").fontSize(10);
    doc.text(`Offer Letter Issue Date: ${formatReadableDate(offerData.issue_date)}`, { align: "right" });
    doc.moveDown(0.5);

    doc.fillColor("#0F172A").font("Helvetica-Bold").fontSize(11).text("To,");
    doc.font("Helvetica-Bold").fontSize(11).text(offerData.applicant_name);
    doc.font("Helvetica").fontSize(10).fillColor("#334155");
    doc.text(`Email: ${offerData.applicant_email}`);
    doc.text(`Phone: ${offerData.applicant_phone}`);
    doc.text(`College: ${offerData.college_name}`);
    doc.text(`Department: ${offerData.department}`);
    doc.moveDown(0.8);

    doc.fillColor("#0F172A")
        .font("Helvetica-Bold")
        .fontSize(12)
        .text(`Subject: Offer of Internship — ${offerData.internship_title} (${offerData.internship_domain})`);
    doc.moveDown(0.5);

    doc.fillColor("#1E293B")
        .font("Helvetica")
        .fontSize(10.5)
        .text(
            `Dear ${offerData.applicant_name},\n\n` +
                `We are pleased to inform you that you have been selected for the ${offerData.internship_title} internship in the domain of ${offerData.internship_domain} at InternSpace (${offerData.company}). Your enthusiasm and academic foundation align well with the program objectives.`,
            { lineGap: 3 }
        );

    doc.moveDown(0.8);

    // Structured Summary Box
    const boxTop = doc.y;
    doc.roundedRect(50, boxTop, doc.page.width - 100, 128, 6).fillAndStroke("#F8FAFC", "#CBD5E1");
    doc.fillColor("#141831").font("Helvetica-Bold").fontSize(10.5).text("Internship Schedule & Assignment Summary", 64, boxTop + 12);

    const leftX = 64;
    const rightX = 310;
    doc.font("Helvetica").fontSize(9.5).fillColor("#334155");
    doc.text(`Internship ID: #${offerData.internship_id}`, leftX, boxTop + 34);
    doc.text(`Reference No.: ${offerData.reference_number}`, rightX, boxTop + 34);

    doc.text(`Role Title: ${offerData.internship_title}`, leftX, boxTop + 52);
    doc.text(`Domain: ${offerData.internship_domain}`, rightX, boxTop + 52);

    doc.text(`Internship Type: ${offerData.internship_type}`, leftX, boxTop + 70);
    doc.text(`Total Duration: ${offerData.total_duration_days} Days`, rightX, boxTop + 70);

    doc.text(`Start Date: ${formatReadableDate(offerData.start_date)}`, leftX, boxTop + 88);
    doc.text(`End Date: ${formatReadableDate(offerData.end_date)}`, rightX, boxTop + 88);

    doc.text(`Host Organization: ${offerData.company}`, leftX, boxTop + 106);
    doc.text(`Issue Date: ${formatReadableDate(offerData.issue_date)}`, rightX, boxTop + 106);

    doc.y = boxTop + 142;

    // Responsibilities
    doc.fillColor("#141831").font("Helvetica-Bold").fontSize(11).text("Internship Responsibilities");
    doc.moveDown(0.3);
    doc.fillColor("#334155")
        .font("Helvetica")
        .fontSize(9.8)
        .text(
            offerData.description
                ? `${offerData.description} You are expected to complete assigned deliverables professionally and maintain regular communication during the program.`
                : `You are expected to complete assigned technical deliverables within the ${offerData.internship_domain} track professionally and on schedule.`,
            { lineGap: 2.5 }
        );

    doc.moveDown(0.6);

    // Terms & Conditions (Remote + Offline explicit wording)
    doc.fillColor("#141831").font("Helvetica-Bold").fontSize(11).text("Terms and Conditions");
    doc.moveDown(0.3);

    const terms = [
        `1. Selection & Conduct: You are selected for the ${offerData.internship_title} (${offerData.internship_type}) internship and are expected to fulfill all assigned responsibilities ethically and professionally.`,
        "2. Remote Internship Track: Remote interns must complete and submit all five (5) assigned domain tasks with valid GitHub repository and/or deployed project links. Every task submission requires Administrator review and approval; subsequent tasks unlock sequentially only upon prior approval, and approval of all five tasks is required to earn the Completion Certificate.",
        "3. Offline Internship Track: Offline interns must report to the designated office carrying a copy of this Offer Letter. Offline attendance and final internship completion are subject to Administrator confirmation prior to certificate issuance."
    ];

    if (offerData.internship_type === "Offline" && offerData.office_address) {
        terms.push(`4. Designated Office Location: ${offerData.office_address}`);
    }

    doc.fillColor("#334155").font("Helvetica").fontSize(9.5);
    terms.forEach((t) => {
        doc.text(t, { lineGap: 2.2 });
        doc.moveDown(0.25);
    });

    doc.moveDown(0.5);
    doc.fillColor("#1E293B")
        .font("Helvetica")
        .fontSize(10)
        .text(
            "We welcome you to InternSpace and wish you a rewarding and productive learning experience."
        );

    doc.moveDown(1);
    doc.fillColor("#141831").font("Helvetica-Bold").fontSize(10.5).text("Sincerely,");
    doc.moveDown(0.3);
    doc.text(offerData.authorized_designation || "Internship Program Administrator");
    doc.font("Helvetica").fontSize(9.5).fillColor("#475569").text("InternSpace");

    doc.end();
}

/**
 * Generates and streams a professional Completion Certificate PDF using PDFKit.
 */
function streamCertificatePdf(res, certData, { inline = false } = {}) {
    const doc = new PDFDocument({
        size: "A4",
        layout: "landscape",
        margins: { top: 40, bottom: 40, left: 55, right: 55 },
        info: {
            Title: `InternSpace Certificate - ${certData.certificate_code}`,
            Author: "InternSpace"
        }
    });

    const filename = `InternSpace-Certificate-${certData.certificate_code}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
        "Content-Disposition",
        `${inline ? "inline" : "attachment"}; filename="${filename}"`
    );

    doc.pipe(res);

    const w = doc.page.width;
    const h = doc.page.height;

    // Subtle background & double corporate border
    doc.rect(0, 0, w, h).fill("#FAFBFD");
    doc.lineWidth(6).strokeColor("#141831").rect(22, 22, w - 44, h - 44).stroke();
    doc.lineWidth(1.5).strokeColor("#5B4FE9").rect(34, 34, w - 68, h - 68).stroke();

    // Accent corner bars
    doc.rect(34, 34, w - 68, 12).fill("#5B4FE9");

    // Brand Title
    doc.fillColor("#141831")
        .font("Helvetica-Bold")
        .fontSize(20)
        .text("INTERNSPACE", 0, 72, { align: "center" });

    doc.fillColor("#5B4FE9")
        .font("Helvetica-Bold")
        .fontSize(11)
        .text("CERTIFICATE OF INTERNSHIP COMPLETION", 0, 102, {
            align: "center",
            characterSpacing: 2.5
        });

    doc.moveTo(w / 2 - 140, 126).lineTo(w / 2 + 140, 126).lineWidth(1.2).strokeColor("#CBD5E1").stroke();

    doc.fillColor("#475569")
        .font("Helvetica")
        .fontSize(12)
        .text("THIS CERTIFICATE IS PROUDLY PRESENTED TO", 0, 146, { align: "center" });

    // Recipient Name
    doc.fillColor("#141831")
        .font("Helvetica-Bold")
        .fontSize(30)
        .text(certData.applicant_name, 60, 174, {
            width: w - 120,
            align: "center"
        });

    doc.moveTo(w / 2 - 180, 218).lineTo(w / 2 + 180, 218).lineWidth(1).strokeColor("#5B4FE9").stroke();

    // Official Certificate Wording
    const startFmt = formatReadableDate(certData.start_date);
    const endFmt = formatReadableDate(certData.completion_date);
    const bodyText =
        `This is to certify that ${certData.applicant_name} has successfully completed the ${certData.internship_title} internship in the domain of ${certData.internship_domain} at InternSpace from ${startFmt} to ${endFmt}, completing a total of ${certData.total_duration_days} days.\n\n` +
        `During this internship, the candidate successfully fulfilled the assigned responsibilities and demonstrated commitment, technical skills, and dedication.`;

    doc.fillColor("#1E293B")
        .font("Helvetica")
        .fontSize(12.5)
        .text(bodyText, 85, 240, {
            width: w - 170,
            align: "center",
            lineGap: 5
        });

    // Metadata & Authorized Designation Footer
    const footerY = h - 130;
    doc.moveTo(75, footerY - 12).lineTo(w - 75, footerY - 12).lineWidth(0.8).strokeColor("#CBD5E1").stroke();

    doc.fillColor("#475569").font("Helvetica").fontSize(10);
    doc.text(`Certificate ID: ${certData.certificate_code}`, 75, footerY);
    doc.text(`Issue Date: ${formatReadableDate(certData.issue_date)}`, 75, footerY + 18);
    doc.text(`Duration Completed: ${certData.total_duration_days} Days`, 75, footerY + 36);

    doc.fillColor("#141831").font("Helvetica-Bold").fontSize(11);
    doc.text(
        certData.authorized_designation || "Internship Program Administrator",
        w - 320,
        footerY + 10,
        { width: 245, align: "right" }
    );
    doc.fillColor("#475569").font("Helvetica").fontSize(10);
    doc.text("InternSpace", w - 320, footerY + 28, { width: 245, align: "right" });

    doc.end();
}

module.exports = {
    streamOfferLetterPdf,
    streamCertificatePdf
};
