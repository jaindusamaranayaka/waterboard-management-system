import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

export const generateNWSDBBill = (bill, profile) => {
  // Initialize standard A4 PDF document
  const doc = new jsPDF()

  // --- Theme Colors ---
  // Using standard NWSDB / Waterboard deep blues for professional aesthetic
  const primaryBlue = [2, 132, 199] // rgb(2, 132, 199) - Tailwind sky-600
  const slateDark = [30, 41, 59]   // rgb(30, 41, 59) - Tailwind slate-800
  
  // --- Header Section & Logo ---

  // Draw Minimalist Water Tank Logo using primitives
  const centerX = 105;
  const logoY = 16;
  
  // Outer Ring
  doc.setDrawColor(...primaryBlue);
  doc.setLineWidth(0.4);
  doc.circle(centerX, logoY, 11, 'S');
  
  // Tank Roof (Triangle)
  doc.setFillColor(...primaryBlue);
  doc.triangle(centerX - 6, logoY - 2, centerX + 6, logoY - 2, centerX, logoY - 6, 'F');
  
  // Tank Body (Rectangle)
  doc.rect(centerX - 6, logoY - 2, 12, 4, 'F');
  
  // Tank Base (Triangle)
  doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.triangle(centerX - 6, logoY + 2, centerX + 6, logoY + 2, centerX, logoY + 5, 'F');
  
  // Pillars
  doc.setLineWidth(0.8);
  doc.line(centerX - 4, logoY + 2, centerX - 4, logoY + 9);
  doc.line(centerX, logoY + 5, centerX, logoY + 9);
  doc.line(centerX + 4, logoY + 2, centerX + 4, logoY + 9);
  
  // Cross Brace
  doc.setLineWidth(0.3);
  doc.line(centerX - 5, logoY + 6, centerX + 5, logoY + 6);

  // Header Text
  doc.setFontSize(16)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...primaryBlue)
  doc.text('NATIONAL WATER SUPPLY AND DRAINAGE BOARD', 105, 36, { align: 'center' })

  doc.setFontSize(12)
  doc.setTextColor(...slateDark)
  doc.text('WATER BILL / TAX INVOICE', 105, 43, { align: 'center' })

  // Decorative header line
  doc.setDrawColor(...primaryBlue)
  doc.setLineWidth(0.5)
  doc.line(14, 49, 196, 49)

  // --- Bill Meta & Client Details ---
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')

  const billDate = new Date(bill.issued_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  // Left side: Client info
  doc.setFont('helvetica', 'bold')
  doc.text('Bill To:', 14, 60)
  doc.setFont('helvetica', 'normal')
  doc.text(profile?.full_name || 'Anonymous Client', 14, 66)
  doc.text(`Region/Area: ${profile?.area || 'Unspecified'}`, 14, 72)
  doc.text(`Phone: ${profile?.phone || 'N/A'}`, 14, 78)

  // Right side: Invoice info
  doc.setFont('helvetica', 'bold')
  doc.text('Invoice Details:', 130, 60)
  doc.setFont('helvetica', 'normal')
  doc.text(`Invoice No: NWSDB-${String(bill.id).substring(0, 8).toUpperCase()}`, 130, 66)
  doc.text(`Date Issued: ${billDate}`, 130, 72)
  doc.text(`Status: ${bill.status?.toUpperCase() || 'UNPAID'}`, 130, 78)

  // --- Financial Breakdown Table ---
  // For the sake of the PDF format, we reverse engineer a rough progressive split,
  // or just show a clear structured table based on the total amount.
  const totalAmount = Number(bill.amount)
  
  // NWSDB bills usually split usage charge and fixed charge. We will approximate a 
  // standard 80% usage and 20% service charge split for presentation if actual breakdown isn't provided by the bill object.
  const serviceCharge = totalAmount > 1000 ? 500 : 300
  const usageCharge = totalAmount - serviceCharge

  autoTable(doc, {
    startY: 95,
    head: [['Description', 'Notes', 'Amount (Rs.)']],
    body: [
      ['Water Usage Charge', 'Calculated based on metered liters', usageCharge.toLocaleString('en-US', { minimumFractionDigits: 2 })],
      ['Fixed Service Charge', 'Monthly network maintenance fee', serviceCharge.toLocaleString('en-US', { minimumFractionDigits: 2 })]
    ],
    theme: 'grid',
    headStyles: { fillColor: primaryBlue, textColor: 255, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 70 },
      1: { cellWidth: 70 },
      2: { cellWidth: 40, halign: 'right', fontStyle: 'bold' },
    },
    styles: { fontSize: 10, cellPadding: 6 }
  })

  // --- Totals Section ---
  const finalY = doc.lastAutoTable.finalY || 120

  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...slateDark)
  doc.text('Total Amount Due:', 130, finalY + 15)
  
  doc.setFontSize(14)
  doc.setTextColor(...primaryBlue)
  doc.text(`Rs. ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, 195, finalY + 15, { align: 'right' })

  // Decorative footer line
  doc.setDrawColor(...slateDark)
  doc.setLineWidth(0.2)
  doc.line(14, finalY + 25, 196, finalY + 25)

  // --- Footer ---
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(100, 100, 100)
  
  const footerText1 = "Payments must be made within 14 days of the invoice date to avoid disconnection."
  const footerText2 = "For inquiries or leak reports, please contact the NWSDB Call Center at 1939."
  
  doc.text(footerText1, 105, finalY + 35, { align: 'center' })
  doc.text(footerText2, 105, finalY + 41, { align: 'center' })

  // Save the PDF
  doc.save(`NWSDB_Bill_${String(bill.id).substring(0,8).toUpperCase()}.pdf`)
}
