import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import apiRouter from "./server/routes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use("/api", apiRouter);
app.use(express.static(__dirname));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "서버 오류가 발생했습니다." });
});

app.listen(PORT, () => {
  console.log(`WBS 서버 실행: http://localhost:${PORT}`);
});
