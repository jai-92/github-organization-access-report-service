import { app } from "./app";
import { env } from "./config/env";

const server = app.listen(env.port, () => {
  console.log(`GitHub access report service is running on port ${env.port}`);
});

server.on("error", (error: NodeJS.ErrnoException) => {
  console.error("Failed to start server", {
    code: error.code,
    message: error.message,
  });

  process.exit(1);
});
