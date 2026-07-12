import express, { type Request, type Response } from "express";

import { errorHandler } from "./middlewares/errorHandler";
import { accessRoutes } from "./routes/accessRoutes";

const app = express();

app.use(express.json());

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
  });
});

app.use("/", accessRoutes);

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: {
      message: "Route not found",
      statusCode: 404,
    },
  });
});

app.use(errorHandler);

export { app };
