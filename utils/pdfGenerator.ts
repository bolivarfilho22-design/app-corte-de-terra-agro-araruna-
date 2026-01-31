import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ServiceRequest } from '../types';

export const generatePDF = (data: ServiceRequest[], filterTitle: string) => {
  const doc = new jsPDF('l'); // Landscape orientation

  // Header
  doc.setFillColor(16, 185, 129); // Emerald 500
  doc.rect(0, 0, 297, 40, 'F'); // Width 297 for A4 Landscape
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text('Prefeitura Municipal de Araruna', 148.5, 15, { align: 'center' }); // Centered
  
  doc.setFontSize(14);
  doc.text('Secretaria de Agricultura - Relatório de Serviços', 148.5, 25, { align: 'center' });
  
  doc.setFontSize(10);
  doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`, 148.5, 33, { align: 'center' });

  // Filter Info
  doc.setTextColor(60, 60, 60);
  doc.setFontSize(11);
  doc.text(`Filtro Aplicado: ${filterTitle}`, 14, 50);

  // Table
  // Reordered columns: Info -> Dates -> Status
  const tableColumn = ["Agricultor", "CPF", "Localidade", "Serviço", "Data Sol.", "Envio Máq.", "Conclusão", "Status"];
  const tableRows: any[] = [];

  data.forEach(ticket => {
    const ticketData = [
      ticket.farmerName,
      ticket.cpf,
      ticket.address,
      ticket.serviceType,
      new Date(ticket.requestDate).toLocaleDateString('pt-BR'),
      ticket.sentDate ? new Date(ticket.sentDate).toLocaleDateString('pt-BR') : '-',
      ticket.completionDate ? new Date(ticket.completionDate).toLocaleDateString('pt-BR') : '-',
      ticket.status,
    ];
    tableRows.push(ticketData);
  });

  autoTable(doc, {
    head: [tableColumn],
    body: tableRows,
    startY: 55,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3 }, // Slightly larger font for landscape
    headStyles: { fillColor: [16, 185, 129], textColor: 255, fontStyle: 'bold', halign: 'center' },
    columnStyles: {
        0: { halign: 'left' },   // Agricultor
        1: { halign: 'left' },   // CPF
        2: { halign: 'left' },   // Localidade
        3: { halign: 'left' },   // Serviço
        4: { halign: 'center' }, // Data Sol
        5: { halign: 'center' }, // Data Envio
        6: { halign: 'center' }, // Data Conclusão
        7: { halign: 'center' }, // Status
    },
    alternateRowStyles: { fillColor: [240, 253, 244] },
  });

  doc.save(`relatorio_agricultura_${new Date().toISOString().slice(0,10)}.pdf`);
};