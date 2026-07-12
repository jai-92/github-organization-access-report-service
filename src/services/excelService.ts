import ExcelJS from "exceljs";
import type { Response } from "express";

import type { AccessReport } from "../types/github";

class ExcelService {
  async writeAccessReport(response: Response, report: AccessReport): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Access Report");

    worksheet.columns = [
      { header: "Username", key: "username", width: 20 },
      { header: "Repository", key: "repository", width: 30 },
      { header: "Permission", key: "permission", width: 16 },
    ];

    this.styleHeaderRow(worksheet);

    for (const user of report.users) {
      for (const repository of user.repositories) {
        worksheet.addRow({
          username: user.username,
          repository: repository.name,
          permission: this.toDisplayPermission(repository.permission),
        });
      }
    }

    this.autoSizeColumns(worksheet);

    response.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    response.setHeader("Content-Disposition", 'attachment; filename="access-report.xlsx"');

    await workbook.xlsx.write(response);
    response.end();
  }

  private styleHeaderRow(worksheet: ExcelJS.Worksheet): void {
    const headerRow = worksheet.getRow(1);

    headerRow.font = {
      bold: true,
      color: {
        argb: "FFFFFFFF",
      },
    };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb: "FF1F2937",
      },
    };
    headerRow.alignment = {
      vertical: "middle",
      horizontal: "left",
    };
  }

  private autoSizeColumns(worksheet: ExcelJS.Worksheet): void {
    worksheet.columns.forEach((column) => {
      let maxLength = String(column.header ?? "").length;

      column.eachCell?.({ includeEmpty: false }, (cell) => {
        const value = cell.value;
        const cellLength = value ? String(value).length : 0;

        if (cellLength > maxLength) {
          maxLength = cellLength;
        }
      });

      column.width = Math.min(Math.max(maxLength + 2, 12), 60);
    });
  }

  private toDisplayPermission(permission: string): string {
    if (!permission) {
      return "None";
    }

    return permission.charAt(0).toUpperCase() + permission.slice(1);
  }
}

const excelService = new ExcelService();

export { ExcelService, excelService };
