import type { NextFunction, Request, Response } from "express";

import { excelService, type ExcelService } from "../services/excelService";
import { githubService, type GitHubService } from "../services/githubService";

class AccessController {
  constructor(
    private readonly githubAccessService: GitHubService,
    private readonly reportExcelService: ExcelService,
  ) {}

  getAccessReport = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const report = await this.githubAccessService.generateAccessReport();

      res.status(200).json(report);
    } catch (error) {
      next(error);
    }
  };

  downloadAccessReport = async (
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const report = await this.githubAccessService.generateAccessReport();

      await this.reportExcelService.writeAccessReport(res, report);
    } catch (error) {
      next(error);
    }
  };
}

const accessController = new AccessController(githubService, excelService);

export { AccessController, accessController };
