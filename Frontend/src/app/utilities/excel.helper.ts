import { Workbook } from 'exceljs';
import * as fs from 'file-saver';

export class ExcelHelper {
    static generateCsv(data: any[], fileName: string, sheetName = 'Sheet1'): void {
        const workbook = new Workbook();
        const worksheet = workbook.addWorksheet(sheetName);

        // Add header row
        if (data.length > 0) {
            const headers = Object.keys(data[0]);
            worksheet.addRow(headers);
        }

        // Add data rows
        data.forEach(item => {
            worksheet.addRow(Object.values(item));
        });

        // Write to CSV
        workbook.csv.writeBuffer().then(buffer => {
            const blob = new Blob([buffer], { type: 'text/csv;charset=utf-8;' });
            fs.saveAs(blob, `${fileName}.csv`);
        });
    }
}
