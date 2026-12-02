import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { clearToken, getToken } from "../auth.js";
import Logo from "../components/Logo.jsx";

/**
 * Превращает обычную ссылку YouTube/Vimeo в embed-URL.
 * Для прямых mp4/ogg/webm возвращает пустую строку — такой URL
 * проигрывается через <video>.
 */
function toEmbedUrl(url) {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}` : "";
    }
    if (host.endsWith("youtube.com")) {
      if (parsed.pathname.startsWith("/embed/")) return url;
      const id = parsed.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : "";
    }
    if (host === "vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id ? `https://player.vimeo.com/video/${id}` : "";
    }
  } catch {
    /* не URL — попробуем как обычный <video> */
  }
  return "";
}

/**
 * Страница с видео. Доступна только после успешного входа:
 * проверяет JWT через /api/auth/me.
 */
export default function VideoPage() {
  const navigate = useNavigate();
  const [state, setState] = useState({
    loading: true,
    user: null,
    videoUrl: "",
    error: "",
  });

  useEffect(() => {
    document.title = "Pixora · Видео";

    const token = getToken();
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    Promise.all([api("/api/auth/me", { token }), api("/api/config")])
      .then(([me, config]) => {
        setState({
          loading: false,
          user: me.user,
          videoUrl: config.videoUrl || "",
          error: "",
        });
      })
      .catch((err) => {
        if (err.status === 401) {
          clearToken();
          navigate("/login", {
            replace: true,
            state: { notice: "Сессия истекла, войдите заново." },
          });
          return;
        }
        setState({ loading: false, user: null, videoUrl: "", error: err.message });
      });
  }, [navigate]);

  function handleLogout() {
    const token = getToken();
    if (token) api("/api/auth/logout", { method: "POST", token }).catch(() => {});
    clearToken();
    navigate("/login", { replace: true });
  }

  if (state.loading) {
    return (
      <div className="page page--center">
        <span className="spinner spinner--dark" aria-label="Загрузка" />
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="page page--center">
        <section className="card landing-card">
          <Logo />
          <p className="alert" role="alert">
            {state.error}
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => navigate("/login", { replace: true })}
          >
            На страницу входа
          </button>
        </section>
      </div>
    );
  }

  const embed = toEmbedUrl(state.videoUrl);

  return (
    <div className="page page--center">
      <section className="card video-card">
        <div className="video-card__head">
          <div>
            <Logo className="video-card__brand" />
            <h1 className="video-card__title">Видео для @{state.user.username}</h1>
          </div>
          <button type="button" className="btn-ghost" onClick={handleLogout}>
            Выйти
          </button>
        </div>

        {state.videoUrl ? (
          <div className="video-frame">
            {embed ? (
              <iframe
                src={embed}
                title="Видео"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video src={state.videoUrl} controls playsInline preload="metadata" />
            )}
          </div>
        ) : (
          <p className="landing-card__hint">
            Видео не задано. Добавьте <code>VIDEO_URL</code> в{" "}
            <code>server/.env</code>.
          </p>
        )}

        <p className="demo-note">
          Доступ к видео открывается только после успешного входа в демо-аккаунт.
          Пароль в открытом виде не хранится.
        </p>
      </section>
    </div>
  );
}
