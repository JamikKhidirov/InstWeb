import express from "express";
import { config } from "../config.js";

/**
 * Публичная конфигурация страниц.
 *
 * Здесь только те значения, которые и так видны в браузере:
 * ссылка на главной и URL видео. Токены, JWT-секрет и пароли
 * сюда не попадают.
 */
export const configRouter = express.Router();

configRouter.get("/", (_req, res) => {
  res.json({
    projectName: "Pixora",
    landingLink: config.landingLink,
    landingLinkLabel: config.landingLinkLabel,
    videoUrl: config.videoUrl,
  });
});
