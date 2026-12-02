import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { trackEvent } from "../analytics.js";
import Logo from "../components/Logo.jsx";

/**
 * Главная страница: ссылка, которую задаёт администратор через LANDING_LINK,
 * и кнопка перехода на страницу входа.
 */
export default function LandingPage() {
  const [config, setConfig] = useState(null);

  useEffect(() => {
    document.title = "Pixora";
    trackEvent("visit", "Открыта главная страница");
    api("/api/config")
      .then(setConfig)
      .catch(() => setConfig({}));
  }, []);

  const link = config?.landingLink || "";
  const label = config?.landingLinkLabel || "Открыть ссылку";

  return (
    <div className="page page--center">
      <section className="card landing-card">
        <Logo />

        <h1 className="landing-card__title">Добро пожаловать в Pixora</h1>
        <p className="landing-card__text">
          Учебный демо-проект: главная страница, вход и видео после успешной авторизации.
        </p>

        <div className="landing-actions">
          {link ? (
            <a
              className="btn-primary"
              href={link}
              target="_blank"
              rel="noreferrer"
              data-track="Нажата внешняя ссылка на главной"
            >
              {label}
            </a>
          ) : (
            <p className="landing-card__hint">
              Внешняя ссылка не задана. Добавьте <code>LANDING_LINK</code> в{" "}
              <code>server/.env</code>.
            </p>
          )}

          <Link
            className="btn-secondary"
            to="/login"
            data-track="Нажата кнопка «Войти» на главной"
          >
            Войти
          </Link>
        </div>

        <p className="demo-note">
          Pixora — учебный демо-проект. Не связан с Instagram или Meta. Пароли
          хранятся только в виде bcrypt-хеша и не отправляются в Telegram.
        </p>
      </section>
    </div>
  );
}
