// What is on the hub's card, over USB or Wi-Fi: its programs and its files (D-014).
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { LONGEST_NAME, PROGRAM_ICONS, type FileEntry, type ProgramIcon, type Result, type SlotInfo } from "../shared/hub";
import { programPicture } from "./icons";
import { Back, Banners, Button, Dialog, Menu, Progress, Status, Trouble } from "./parts";
import { ask, connected, show, useApp } from "./store";

const SYSTEM = "/system"; // the hub's own files
const SLOTS = "/slots";
const NOT_IN_A_NAME = /[\\/:*?"<>|~\u0000-\u001f]|[. ]$/;

const inside = (folder: string, name: string) => (folder === "/" ? `/${name}` : `${folder}/${name}`);
const within = (path: string, folder: string) => `${path.toLowerCase()}/`.startsWith(`${folder}/`);
/** 1536 KB is "1.5 MB". */
function size(kb: number): string {
  const [value, unit] = kb >= 1024 ** 2 ? [kb / 1024 ** 2, "GB"] : kb >= 1024 ? [kb / 1024, "MB"] : [Math.ceil(kb), "KB"];
  return `\u2066${value.toFixed(value < 10 && unit !== "KB" ? 1 : 0)} ${unit}\u2069`; // left to right, in Arabic too
}

interface Card {
  slots: SlotInfo[];
  files: FileEntry[];
  space: { sizeKB: number; freeKB: number };
}
type Items = [string, () => Promise<void>][];

/** A button that asks for a file of the computer. */
function Choose({ words, accept, onFile }: { words: string; accept?: string; onFile: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button onClick={() => input.current!.click()}>{words}</Button>
      <input
        ref={input}
        type="file"
        accept={accept}
        aria-label={words}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ""; // the same file can be chosen again
          if (file) onFile(file);
        }}
      />
    </>
  );
}

export function HubFiles() {
  const t = useTranslations();
  const hub = useApp((app) => app.hub);
  const [folder, setFolder] = useState("/");
  const [card, setCard] = useState<Card>();
  const [error, setError] = useState<string>();
  const [badCard, setBadCard] = useState(false);
  const [busy, setBusy] = useState<{ title: string; name?: string }>();
  const [part, setPart] = useState<number>();
  const turn = useRef(0);
  useEffect(() => window.hub.onProgress(setPart), []);

  const here = connected(hub);
  const works = here && hub.via !== "bluetooth";
  const load = async (path: string) => {
    const mine = ++turn.current;
    const slots = await window.hub.listSlots();
    const files = slots.ok ? await window.hub.listFiles(path) : slots;
    const space = files.ok ? await window.hub.cardInfo() : files;
    if (mine !== turn.current) return; // another folder was opened meanwhile
    if (slots.ok && !files.ok && files.error === "not-found" && path !== "/") return setFolder("/"); // another card
    setBadCard(!space.ok && space.error === "bad-card");
    if (slots.ok && files.ok && space.ok) {
      files.value.sort((a, b) => Number(!!b.folder) - Number(!!a.folder) || a.name.localeCompare(b.name));
      setCard({ slots: slots.value, files: files.value, space: space.value });
    } else {
      setCard(undefined);
      if (!space.ok) setError(t(`hub.errors.${space.error}`));
    }
  };
  useEffect(() => {
    setCard(undefined);
    setError(undefined);
    if (works) void load(folder);
    return () => void turn.current++;
  }, [folder, works, hub.hub?.hubOn]);

  /** Does the work, reads the card again, and says what went wrong. */
  const work = async (job: Promise<Result<unknown>>, then = folder) => {
    setError(undefined);
    const done = await job;
    setBusy(undefined);
    await load(then);
    if (!done.ok && done.error !== "cancelled") setError(t(`hub.errors.${done.error}`));
  };
  const send = async (title: string, name: string, job: () => Promise<Result<unknown>>) => {
    setPart(undefined);
    setBusy({ title, name });
    await work(job());
  };
  const remove = async (path: string, name: string) => {
    if ((await ask(t("common.sure"), { text: t("files.gone", { name }), ok: t("common.delete") })) !== null) await work(window.hub.deleteFile(path));
  };
  const good = (name: string) => {
    const bad = NOT_IN_A_NAME.test(name);
    setError(bad ? t("files.badName") : undefined);
    return !bad;
  };

  const keep = (name: string, job: () => Promise<Result<Uint8Array>>) =>
    send(t("files.downloading"), name, async () => {
      const read = await job();
      if (!read.ok) return read;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([read.value as Uint8Array<ArrayBuffer>]));
      link.download = name;
      link.click(); // the system asks where
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
      return read;
    });
  const download = (name: string) => keep(name, () => window.hub.readFile(inside(folder, name)));
  const downloadSlot = ({ name, folder: slot }: SlotInfo) => keep(`${name.replace(/[\\/:*?"<>|~\u0000-\u001f]/g, "")}.zip`, () => window.hub.readProgram(slot));
  const addSlot = (file: File) => send(t("files.uploading"), file.name, async () => window.hub.addProgram(new Uint8Array(await file.arrayBuffer())));
  const put = async (file: File) => {
    if (!good(file.name)) return;
    if (card!.files.some(({ name }) => name.toLowerCase() === file.name.toLowerCase())) {
      if ((await ask(t("common.sure"), { text: t("files.replace", { name: file.name }), ok: t("files.upload") })) === null) return;
    }
    await send(t("files.uploading"), file.name, async () => window.hub.writeFile(inside(folder, file.name), new Uint8Array(await file.arrayBuffer())));
  };
  const rename = async (name: string) => {
    const typed = await ask(t("common.rename"), { words: name });
    if (typed && typed !== name && good(typed)) await work(window.hub.renameFile(inside(folder, name), inside(folder, typed)));
  };
  const renameSlot = async (slot: SlotInfo) => {
    const typed = await ask(t("save.name"), { words: slot.name });
    if (typed) await work(window.hub.renameSlot(slot.folder, [...typed].slice(0, LONGEST_NAME).join("")));
  };
  const format = async () => {
    if ((await ask(t("save.format"), { text: t("save.formatWarning"), ok: t("save.format") })) === null) return;
    setPart(undefined);
    setBusy({ title: t("save.formatting") });
    setFolder("/");
    await work(window.hub.formatCard(), "/");
  };

  const items = ({ name, folder: isFolder }: FileEntry): Items => {
    const all: Items = [];
    if (!isFolder) all.push([t("files.download"), () => download(name)]);
    // The hub finds a program by the names inside its folder.
    if (!within(folder, SLOTS)) all.push([t("common.rename"), () => rename(name)]);
    all.push([t("common.delete"), () => remove(inside(folder, name), name)]);
    return all;
  };
  const crumbs = folder === "/" ? [] : folder.slice(1).split("/");
  return (
    <>
      <header className="bar">
        <Back go={() => useApp.setState({ screen: "home", notice: undefined })} />
        <h1>{t("files.title")}</h1>
        <Status />
      </header>
      <Banners />
      <main className="pad">
        <div className="column">
          {!here && (
            <div className="head">
              <p>{t("hub.errors.not-paired")}</p>
              <Button look="gold" onClick={() => show("connect")}>
                {t("home.connect")}
              </Button>
            </div>
          )}
          {here && !works && <p>{t("files.noBluetooth")}</p>}
          {works && <Trouble>{error}</Trouble>}
          {works && !card && !error && <Progress />}
          {works && card && (
            <>
              <div className="head">
                <h2>{t("files.programs")}</h2>
                <Choose words={t("files.addProgram")} accept=".zip" onFile={(file) => void addSlot(file)} />
              </div>
              {card.slots.map((slot) => (
                <div key={slot.folder} className="entry">
                  <div className="card project">
                    {(PROGRAM_ICONS as readonly string[]).includes(slot.icon) && <img className="round" src={programPicture(slot.icon as ProgramIcon)} alt="" />}
                    <strong>
                      <bdi>{slot.name}</bdi>
                    </strong>
                    <span className="quiet">{slot.slot}</span>
                  </div>
                  <Menu
                    look="more"
                    label={t("home.more")}
                    items={[
                      [t("files.download"), () => downloadSlot(slot)],
                      [t("common.rename"), () => renameSlot(slot)],
                      [t("common.delete"), () => remove(`${SLOTS}/${slot.folder}`, slot.name)],
                    ]}
                  >
                    ⋯
                  </Menu>
                </div>
              ))}
              {!card.slots.length && <p className="quiet">{t("files.noPrograms")}</p>}
              <div className="head next">
                <h2>{t("files.files")}</h2>
                {!within(folder, SYSTEM) && <Choose words={t("files.upload")} onFile={(file) => void put(file)} />}
              </div>
              <nav className="crumbs" dir="ltr">
                {[t("files.card"), ...crumbs].map((name, i) => (
                  <button type="button" key={i} disabled={i === crumbs.length} onClick={() => setFolder(`/${crumbs.slice(0, i).join("/")}`)}>
                    <bdi>{name}</bdi>
                  </button>
                ))}
              </nav>
              {card.files.map((file) => {
                const path = inside(folder, file.name);
                const own = within(path, SYSTEM);
                const words = (
                  <>
                    <strong>
                      <bdi dir="ltr">{file.folder ? `${file.name}/` : file.name}</bdi>
                    </strong>
                    <span className="quiet">{own ? t("files.own") : !file.folder && size((file.size ?? 0) / 1024)}</span>
                  </>
                );
                return (
                  <div key={file.name} className="entry file">
                    {file.folder ? (
                      <button type="button" className="card project" onClick={() => setFolder(path)}>
                        {words}
                      </button>
                    ) : (
                      <div className="card project">{words}</div>
                    )}
                    {!own && path.toLowerCase() !== SLOTS && (
                      <Menu look="more" label={t("home.more")} items={items(file)}>
                        ⋯
                      </Menu>
                    )}
                  </div>
                );
              })}
              {!card.files.length && <p className="quiet">{t("files.empty")}</p>}
              <p className="small">{t("files.free", { free: size(card.space.freeKB), size: size(card.space.sizeKB) })}</p>
            </>
          )}
          {works && (card || badCard) && (
            <div className="row">
              <Button onClick={() => void format()}>{t("save.format")}</Button>
            </div>
          )}
        </div>
      </main>
      {busy && (
        <Dialog title={busy.title}>
          {busy.name && (
            <p>
              <bdi>{busy.name}</bdi>
            </p>
          )}
          <Progress part={part} />
          {/* Cleaning the card can't be stopped halfway. */}
          {busy.name && (
            <div className="row">
              <Button onClick={() => void window.hub.cancelSave()}>{t("common.cancel")}</Button>
            </div>
          )}
        </Dialog>
      )}
    </>
  );
}
