import { useTranslations } from "use-intl";
import type { ProjectMode } from "../shared/project";
import { Gear, Phone, Smile } from "./icons";
import { Banners, Button, Dialog, Menu, Status } from "./parts";
import { ask, connected, copyProject, newProject, openProject, removeProject, renameProject, show, useApp } from "./store";

export function Home() {
  const t = useTranslations();
  const { hub, projects, newVersion } = useApp();
  // A damaged file can only be deleted (D-029 point 17).
  const items = (path: string, name?: string): [string, () => Promise<void>][] => {
    const remove = async () => {
      const text = t("home.toRecycleBin", { name: name ?? path.split(/[\\/]/).at(-1)! });
      if ((await ask(t("common.sure"), { text, ok: t("common.delete") })) !== null) await removeProject(path);
    };
    if (name === undefined) return [[t("common.delete"), remove]];
    const rename = async () => {
      const typed = await ask(t("common.rename"), { words: name });
      if (typed) await renameProject(path, typed);
    };
    return [
      [t("common.rename"), rename],
      [t("common.copy"), () => copyProject(path)],
      [t("common.delete"), remove],
    ];
  };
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
      {newVersion && (
        <div className="banner new" role="status">
          <span>{t("version.new", { version: newVersion })}</span>
          <Button onClick={() => void window.version.download()}>{t("version.download")}</Button>
          <button type="button" className="close" aria-label={t("common.close")} onClick={() => useApp.setState({ newVersion: null })}>
            ✕
          </button>
        </div>
      )}
      <Banners />
      <main className="pad">
        <div className="column">
          <div className="head">
            <h2>{t("home.myProjects")}</h2>
            <Button look="gold" onClick={() => show("new")}>
              + {t("home.newProject")}
            </Button>
          </div>
          {projects?.map(({ path, info, error }) => (
            <div key={path} className="entry">
              {info ? (
                <button type="button" className="card project" onClick={() => void openProject(path)}>
                  <strong>
                    <bdi>{info.name}</bdi>
                  </strong>
                  <span className="quiet">{t(`home.${info.mode}Mode`)}</span>
                </button>
              ) : (
                <div className="card project">
                  <strong>
                    <bdi>{path.split(/[\\/]/).at(-1)}</bdi>
                  </strong>
                  <span className="quiet">{t(`projects.errors.${error!}`)}</span>
                </div>
              )}
              <Menu look="more" label={t("home.more")} items={items(path, info?.name)}>
                ⋯
              </Menu>
            </div>
          ))}
          {projects?.length === 0 && <p className="quiet">{t("home.empty")}</p>}
          <p className="small">{t("home.where")}</p>
        </div>
      </main>
    </>
  );
}

export function NewProject() {
  const t = useTranslations();
  const make = (mode: ProjectMode) => void newProject(mode, (number) => t("newProject.name", { number }));
  return (
    <Dialog wide title={t("newProject.title")} onClose={() => show()}>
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
        <button type="button" className="card" onClick={() => make("phone")}>
          <span className="tile" style={{ background: "#7a55c0" }}>
            <Phone />
          </span>
          <strong>{t("home.phoneMode")}</strong>
          <span className="quiet">{t("newProject.phoneSub")}</span>
        </button>
      </div>
    </Dialog>
  );
}
