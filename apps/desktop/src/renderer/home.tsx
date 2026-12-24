import { useTranslations } from "use-intl";
import { Gear, Smile } from "./icons";
import { Banners, Button, Dialog, Status } from "./parts";
import { connected, newProject, openProject, show, useApp } from "./store";

export function Home() {
  const t = useTranslations();
  const { hub, projects } = useApp();
  return (
    <>
      <header className="bar">
        <h1>{t("app.name")}</h1>
        <Status />
        {!connected(hub) && (
          <Button look="gold" onClick={() => show("connect")}>
            {t("home.connect")}
          </Button>
        )}
        <button type="button" className="icon-button" aria-label={t("home.settings")} onClick={() => useApp.setState({ screen: "settings", notice: undefined })}>
          <Gear />
        </button>
      </header>
      <Banners />
      <main className="pad">
        <div className="column">
          <div className="head">
            <h2>{t("home.myProjects")}</h2>
            <Button look="gold" onClick={() => show("new")}>
              + {t("home.newProject")}
            </Button>
          </div>
          {projects?.map(({ path, info, error }) =>
            info ? (
              <button type="button" key={path} className="card project" onClick={() => void openProject(path)}>
                <strong>
                  <bdi>{info.name}</bdi>
                </strong>
                <span className="quiet">{t(info.mode === "picture" ? "home.pictureMode" : "home.blockMode")}</span>
              </button>
            ) : (
              <div key={path} className="card project">
                <strong>
                  <bdi>{path.split(/[\\/]/).at(-1)}</bdi>
                </strong>
                <span className="quiet">{t(`projects.errors.${error!}`)}</span>
              </div>
            ),
          )}
          {projects?.length === 0 && <p className="quiet">{t("home.empty")}</p>}
          <p className="small">{t("home.where")}</p>
        </div>
      </main>
    </>
  );
}

export function NewProject() {
  const t = useTranslations();
  const make = (mode: "picture" | "block") => void newProject(mode, (number) => t("newProject.name", { number }));
  return (
    <Dialog title={t("newProject.title")} onClose={() => show()}>
      <div className="modes">
        <button type="button" className="card" onClick={() => make("picture")}>
          <span className="tile" style={{ background: "#2e8b62" }}>
            <Smile />
          </span>
          <strong>{t("home.pictureMode")}</strong>
          <span className="quiet">{t("newProject.pictureSub")}</span>
        </button>
        <button type="button" className="card" onClick={() => make("block")}>
          <span className="tile" style={{ background: "#2f6fd6" }}>
            abc
          </span>
          <strong>{t("home.blockMode")}</strong>
          <span className="quiet">{t("newProject.blockSub")}</span>
        </button>
      </div>
    </Dialog>
  );
}
