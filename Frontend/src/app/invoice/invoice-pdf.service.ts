import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import jsPDF from 'jspdf';
import { InvoicePdfDto, BillToAddressDto } from '../models/dto/invoiceData.dto';
import { InvoiceData } from '../models/invoice.model';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class InvoicePdfService {
  private readonly blue: [number, number, number] = [24, 144, 255];
  private readonly darkBlue: [number, number, number] = [16, 107, 221];
  private readonly footerBlue: [number, number, number] = [53, 120, 188]; // #3578BC
  private readonly logoPath = 'assets/logo-square.png';
  private logoDataUrl: string | null = null;

  constructor(private http: HttpClient) {}
 
  async download(invoice: InvoiceData | InvoicePdfDto): Promise<void> {
    try {
      const invoiceDto = this.convertToInvoicePdfDto(invoice);
      const pdfBlob = await this.generateInvoicePdf(invoiceDto);
      const fileName = `invoice-${invoiceDto.invoiceNumber || invoiceDto.id}.pdf`;
      SaveAsHelper.pdf(pdfBlob, fileName);
    } catch (error) {
      console.error('Error generating invoice PDF:', error);
      throw error;
    }
  }

  private convertToInvoicePdfDto(invoice: InvoiceData | InvoicePdfDto): InvoicePdfDto {
    if ('clientName' in invoice) {
      // It's InvoiceData, convert it
      return {
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        amount: invoice.amount,
        issuedDate: invoice.issuedDate,
        dueDate: invoice.dueDate,
        account: { name: invoice.clientName }
      };
    }
    return invoice;
  }

  private async generateInvoicePdf(
    invoice: InvoicePdfDto,
    billToAddress?: BillToAddressDto,
    payToDetails?: { name: string | null; email: string | null; telephone: string | null }
  ): Promise<Blob> {
    return new Promise(async (resolve, reject) => {
      try {
        const doc = new jsPDF({ unit: 'pt', format: 'a4' });

         const marginX = 50;
         const marginY = 60;
         const pageWidth = doc.internal.pageSize.getWidth();
         const pageHeight = doc.internal.pageSize.getHeight();
         const centerX = pageWidth / 2;

         const issuedDate = this.formatDateShort(invoice.issuedDate);
         const dueDate = this.formatDateShort(invoice.dueDate);
         const currency = this.getCurrencyCode(invoice);
         const total = this.getTotalAmount(invoice, invoice.amount || 0);
         const periodLabel = this.buildPeriodLabel(issuedDate, dueDate);

         // Logo at top center - positioned higher with less top margin
         const logoTopY = 40;
         const logoHeight = 80;
         await this.drawLogoCentered(doc, centerX, logoTopY);

         // "INVOICE" text centered below logo with proper spacing
         doc.setFont('helvetica', 'bold');
         doc.setFontSize(28);
         doc.setTextColor(0, 0, 0);
         // Space between logo bottom and INVOICE text (logo bottom + spacing)
         const invoiceTextY = logoTopY + logoHeight + 35;
         doc.text('INVOICE', centerX, invoiceTextY, { align: 'center' });

        // Billing Information section (left side)
        const billTop = invoiceTextY + 50;
        const billToName = invoice.account?.name || invoice.subscription?.account?.name || 'Sample District Name';
        // Extract shorter district name (remove "Name" or similar suffixes, or use first part)
        let billToDistrict = billToName;
        // If name contains common patterns, extract shorter version
        if (billToName.includes(' District')) {
          billToDistrict = billToName.replace(' District', '') + ' District';
        } else if (billToName.includes(' School')) {
          billToDistrict = billToName.replace(' School', '') + ' School';
        } else {
          // Use first 2-3 words as shorter version
          const words = billToName.split(' ');
          if (words.length > 2) {
            billToDistrict = words.slice(0, 2).join(' ');
          }
        }
        
        // First line: Full district name (normal)
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(0, 0, 0);
        doc.text(billToName, marginX, billTop);

        // Second line: Shorter district name (bold)
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text(billToDistrict, marginX, billTop + 18);

        // Address lines
        const billTo = this.getBillToDetails(invoice, billToAddress);
        let currentY = billTop + 36;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        billTo.lines.forEach((line) => {
          doc.text(line, marginX, currentY);
          currentY += 16;
        });

        // Date (just "Date" with space, not "Date: value")
        doc.text('Date', marginX, currentY + 8);

         // Service Description section
         const serviceTop = currentY + 50;
         doc.setFont('helvetica', 'normal');
         doc.setFontSize(11);
         doc.setTextColor(0, 0, 0);
         
         const agreementDate = issuedDate || '(insert)';
         const serviceDescription = `For Professional Services Rendered outlined in the Agreement dated ${agreementDate}.`;
         const serviceLines = doc.splitTextToSize(serviceDescription, pageWidth - marginX * 2);
         serviceLines.forEach((line: string, idx: number) => {
           doc.text(line, marginX, serviceTop + idx * 16);
         });

         // Indented period and amount (on same line)
         const indentX = marginX + 20;
         let periodY = serviceTop + serviceLines.length * 16 + 12;
         doc.setFont('helvetica', 'normal');
         doc.setFontSize(11);
         doc.text(periodLabel, indentX, periodY);
         
         // Amount on same line, right-aligned
         const amountText = this.formatCurrency(total, currency);
         const amountWidth = doc.getTextWidth(amountText);
         doc.text(amountText, pageWidth - marginX - amountWidth, periodY);

         // Additional text
         const additionalText = this.getServiceAdditionalText(invoice);
         if (additionalText) {
           periodY += 20;
           const additionalLines = doc.splitTextToSize(additionalText, pageWidth - marginX * 2);
           additionalLines.forEach((line: string, idx: number) => {
             doc.text(line, marginX, periodY + idx * 16);
           });
           periodY += additionalLines.length * 16;
         }

        // Horizontal line separator before Total Amount Due
        const separatorY = periodY + 20;
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.line(marginX, separatorY, pageWidth - marginX, separatorY);

        // Total Amount Due section (both on same line, both underlined, right-aligned)
        const totalTop = separatorY + 20;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        const totalLabel = 'Total Amount Due This Invoice:';
        const totalAmountText = this.formatCurrency(total, currency);
        
        // Calculate positions: label and amount together, right-aligned
        const totalAmountWidth = doc.getTextWidth(totalAmountText);
        const totalLabelWidth = doc.getTextWidth(totalLabel);
        const spacing = 10; // Space between label and amount
        
        // Position where label starts (so label + spacing + amount = right margin)
        const labelStartX = pageWidth - marginX - totalLabelWidth - spacing - totalAmountWidth;
        
        // Draw label (bold)
        doc.text(totalLabel, labelStartX, totalTop);
        
        // Draw amount (right-aligned, bold)
        doc.text(totalAmountText, pageWidth - marginX - totalAmountWidth, totalTop);
        
        // Underline both (single line covering both)
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.line(labelStartX, totalTop + 3, pageWidth - marginX, totalTop + 3);

         // Payment Instructions section
         const paymentTop = totalTop + 60;
         doc.setFont('helvetica', 'bold');
         doc.setFontSize(11);
         doc.setTextColor(0, 0, 0);
         const mailCheckText = 'Please mail check to:';
         doc.text(mailCheckText, marginX, paymentTop);
         // Underline "Please mail check to:"
         const mailCheckWidth = doc.getTextWidth(mailCheckText);
         doc.setDrawColor(0, 0, 0);
         doc.setLineWidth(0.5);
         doc.line(marginX, paymentTop + 3, marginX + mailCheckWidth, paymentTop + 3);

         // IC Group, Inc. address
         doc.setFont('helvetica', 'normal');
         doc.setFontSize(10);
         let paymentY = paymentTop + 20;
         doc.text('IC Group, Inc.', marginX, paymentY);
         paymentY += 16;
         doc.text('2580 E. Harmony Road', marginX, paymentY);
         paymentY += 16;
         doc.text('Suite 201', marginX, paymentY);
         paymentY += 16;
         doc.text('Fort Collins, CO 80528', marginX, paymentY);

         // TIN
         paymentY += 20;
         doc.setFont('helvetica', 'bold');
         doc.text('TIN: 88-4276308', marginX, paymentY);

         // Due date
         paymentY += 20;
         const dueDateText = `Invoice due on or before ${dueDate || '(insert date)'}`;
         doc.setFont('helvetica', 'bold');
         doc.text(dueDateText, marginX, paymentY);
         // Underline due date
         const dueDateWidth = doc.getTextWidth(dueDateText);
         doc.setDrawColor(0, 0, 0);
         doc.setLineWidth(0.5);
         doc.line(marginX, paymentY + 3, marginX + dueDateWidth, paymentY + 3);

         // Blue footer at bottom center
         const footerHeight = 100;
         const footerY = pageHeight - footerHeight;
         const footerWidth = 250;
         const footerX = (pageWidth - footerWidth) / 2;
         
         doc.setFillColor(...this.footerBlue);
         doc.rect(footerX, footerY, footerWidth, footerHeight, 'F');

         // Footer text (white, centered)
         doc.setFont('helvetica', 'normal');
         doc.setFontSize(9);
         doc.setTextColor(255, 255, 255);
         let footerTextY = footerY + 18;
         doc.text('970.212.3317', footerX + 10, footerTextY);
         footerTextY += 14;
         doc.text('icgroupcorp.com', footerX + 10, footerTextY);
         footerTextY += 14;
         doc.text('2580 East Harmony Road', footerX + 10, footerTextY);
         footerTextY += 14;
         doc.text('Suite 201', footerX + 10, footerTextY);
         footerTextY += 14;
         doc.text('Fort Collins, CO 80528', footerX + 10, footerTextY)
         

         // Get PDF as blob for browser
         const pdfOutput = doc.output('blob');
         resolve(pdfOutput);
       } catch (error) {
         reject(error);
       }
     });
   }

   async generateInvoicePdfBackend(
     invoice: InvoicePdfDto,
     billToAddress?: BillToAddressDto,
     payToDetails?: { name: string | null; email: string | null; telephone: string | null }
   ): Promise<Blob> {
     return this.generateInvoicePdf(invoice, billToAddress, payToDetails);
   }
 
   private async drawLogoCentered(doc: jsPDF, centerX: number, topY: number): Promise<void> {
    try {
      // Load logo if not already cached
      if (!this.logoDataUrl) {
        const logoBlob = await firstValueFrom(this.http.get(this.logoPath, { responseType: 'blob' }));
        const reader = new FileReader();
        this.logoDataUrl = await new Promise<string>((resolve, reject) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(logoBlob);
        });
      }

      // Determine image format from file extension
      const ext = this.logoPath.toLowerCase();
      let imageFormat: 'PNG' | 'JPEG' = 'PNG';
      
      if (ext.includes('.jpg') || ext.includes('.jpeg')) {
        imageFormat = 'JPEG';
      }

      // Determine logo size (maintain aspect ratio)
      const maxWidth = 80;
      const maxHeight = 80;
      
      // Add image to PDF (jsPDF will handle sizing)
      doc.addImage(this.logoDataUrl, imageFormat, centerX - maxWidth / 2, topY, maxWidth, maxHeight);
    } catch (error) {
      console.warn('Failed to load logo image:', error);
      // Fallback to placeholder if logo loading fails
      this.drawLogoPlaceholder(doc, centerX, topY);
    }
  }

  private drawLogoPlaceholder(doc: jsPDF, centerX: number, topY: number): void {
    // Fallback placeholder if logo is not available
    const size = 60;
    const logoX = centerX - size / 2;
    
    // Draw blue square background
    doc.setFillColor(...this.blue);
    doc.rect(logoX, topY, size, size, 'F');
    
  }
 
 
   private getServiceAdditionalText(invoice: InvoicePdfDto): string {
     // Return additional text for service description
     // This can be customized based on invoice data
     return this.safeString((invoice as any)?.additionalText) || 
            this.safeString((invoice as any)?.notes) || 
            "Sample text. We'll work with our attorney on what would go here.";
   }
 
 
   private getTotalAmount(invoice: InvoicePdfDto, fallback: number): number {
     if (invoice.totalAmount !== undefined && typeof invoice.totalAmount === 'number' && invoice.totalAmount > 0) {
       return invoice.totalAmount;
     }
     return fallback;
   }
 
   private getBillToDetails(
     invoice: InvoicePdfDto,
     billToAddress?: BillToAddressDto
   ): { name: string; lines: string[] } {
     const lines: string[] = [];
     
     // If billToAddress is provided, use it
     if (billToAddress && billToAddress.address) {
       // Build address lines separately
       if (billToAddress.address.addressLine1) {
         lines.push(billToAddress.address.addressLine1);
       }
       if (billToAddress.address.addressLine2) {
         lines.push(billToAddress.address.addressLine2);
       }
       
       // City, State, Zip on one line
       const cityStateZip: string[] = [];
       if (billToAddress.address.city) {
         cityStateZip.push(billToAddress.address.city);
       }
       if (billToAddress.address.state) {
         cityStateZip.push(billToAddress.address.state);
       }
       if (billToAddress.address.zip) {
         cityStateZip.push(billToAddress.address.zip);
       }
       if (cityStateZip.length > 0) {
         lines.push(cityStateZip.join(', '));
       }
     }
     
     // Fallback to default if no address
     if (!lines.length) {
       lines.push('Sample district address');
       lines.push('Sample district city, state, and zip');
     }

     return {
       name: invoice.account?.name || invoice.subscription?.account?.name || 'Sample District Name',
       lines,
     };
   }
 
 
 
   private buildPeriodLabel(start: string, end: string): string {
     if (!start && !end) {
       return 'Insert period covered';
     }
     if (!end) {
       return start;
     }
     return `${start} – ${end}`;
   }
 
   private formatDate(value?: Date | string): string {
     if (!value) return '—';
     const date = value instanceof Date ? value : new Date(value);
     if (Number.isNaN(date.getTime())) {
       return '—';
     }
     return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
   }

   private formatDateShort(value?: Date | string): string {
     if (!value) return '';
     const date = value instanceof Date ? value : new Date(value);
     if (Number.isNaN(date.getTime())) {
       return '';
     }
     // Format as MM/DD/YYYY
     const month = String(date.getMonth() + 1).padStart(2, '0');
     const day = String(date.getDate()).padStart(2, '0');
     const year = date.getFullYear();
     return `${month}/${day}/${year}`;
   }
 
  private getCurrencyCode(invoice: InvoicePdfDto): string {
    if (invoice.currency && typeof invoice.currency === 'string' && invoice.currency.length === 3) {
      return invoice.currency.toUpperCase();
    }
    return 'USD';
  }
 
  private formatCurrency(value?: number | string, currency: string = 'USD'): string {
    const amount = typeof value === 'number' ? value : Number(value || 0);
    if (currency === 'IDR') {
      return new Intl.NumberFormat('id-ID', { style: 'currency', currency, minimumFractionDigits: 0 }).format(
        Math.round(amount)
      );
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  }
 
   private safeString(value: unknown): string {
     if (typeof value === 'string') {
       return value.trim();
     }
     return '';
   }
 
   private joinNonEmpty(values: Array<string | undefined>, separator: string): string {
     return values
       .map(v => this.safeString(v))
       .filter(Boolean)
       .join(separator);
   }
 }
