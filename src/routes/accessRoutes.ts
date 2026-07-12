import { Router } from "express";

import { accessController } from "../controllers/accessController";

const accessRoutes = Router();

accessRoutes.get("/access-report", accessController.getAccessReport);
accessRoutes.get("/access-report.xlsx", accessController.downloadAccessReport);

export { accessRoutes };
