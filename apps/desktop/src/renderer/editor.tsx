import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { CATEGORIES, COLOURS, type Category } from "@mihawk/blocks";
import { CATEGORY_ROW, categoryPicture, LIST_WIDTH, MONITOR_HEIGHT, openEditor, PICTURE_LIST_HEIGHT, type BlockEditor } from "@mihawk/blocks/editor";
import { Play, Square } from "./icons";
import { language } from "./language";
import { Back, Banners, Button, Status } from "./parts";
import { ask, changeBlocks, changeToBlockMode, home, rename, run, savedBlocks, saveToRobot, say, stop, useApp } from "./store";

export function Editor() {
  const t = useTranslations();
  const { open, running, marked, wrong } = useApp();
  const { path, project } = open!;
  const { mode } = project.info;
  const [category, setCategory] = useState<Category>("start");
  const place = useRef<HTMLDivElement>(null);
  const editor = useRef<BlockEditor>(undefined);

  useEffect(() => {
    // Only for another project or mode: the blocks themselves change many times.
    try {
      editor.current = openEditor(place.current!, {
        mode,
        saved: savedBlocks(),
        words: language.messages.blocks,
        messages: language.blockly,
        rtl: language.direction === "rtl",
        onChange: changeBlocks,
        ask: (question, words) => ask(question, { words }),
        confirm: async (question) => (await ask(question)) !== null,
      });
      editor.current.show(category);
    } catch (error) {
      console.error(error);
      say("editor.badBlocks"); // the file stays as it is
    }
    return () => {
      editor.current?.close();
      editor.current = undefined;
    };
  }, [path, mode]);
  useEffect(() => editor.current?.show(category), [category]);
  useEffect(() => editor.current?.running(marked), [marked]);
  useEffect(() => editor.current?.wrong(wrong), [wrong]);

  const choose = (one: Category) => ({ "aria-pressed": one === category, onClick: () => setCategory(one) });
  const picture = mode === "picture";
  const big = picture ? " big" : "";
  const beside = picture ? undefined : { insetInlineStart: LIST_WIDTH };
  return (
    <>
      <header className="bar">
        <Back go={() => void home()} />
        <Name name={project.info.name} picture={picture} />
        <Status />
      </header>
      <Banners />
      <main className="editor">
        {!picture && (
          <nav className="cats">
            {CATEGORIES.block.map((one) => (
              <button type="button" key={one} {...choose(one)}>
                <i style={{ background: COLOURS[one] }} />
                {t(`blocks.categories.${one}`)}
              </button>
            ))}
          </nav>
        )}
        <div className="stage">
          <div className="blocks" key={mode} ref={place} />
          <div className="tools" style={beside}>
            {running ? (
              <Button look={`red${big}`} onClick={() => void stop()}>
                <Square /> {t("editor.stop")}
              </Button>
            ) : (
              <Button look={`gold${big}`} onClick={() => void run(false)}>
                <Play /> {t("editor.run")}
              </Button>
            )}
            {!picture && <Button onClick={() => void run(true)}>{t("editor.step")}</Button>}
            <Button look={`end${big}`} disabled={!!running} onClick={() => void saveToRobot()}>
              {t("editor.save")}
            </Button>
          </div>
          {picture ? (
            <nav className="rounds" style={{ height: CATEGORY_ROW, bottom: PICTURE_LIST_HEIGHT - CATEGORY_ROW }}>
              {CATEGORIES.picture.map((one) => (
                <button type="button" key={one} aria-label={t(`blocks.categories.${one}`)} style={{ background: COLOURS[one], color: COLOURS[one] }} {...choose(one)}>
                  <img src={categoryPicture(one)} alt="" />
                </button>
              ))}
            </nav>
          ) : (
            <Monitor />
          )}
        </div>
      </main>
    </>
  );
}

/** The project's name opens a small menu (D-029 points 2 and 14). */
function Name({ name, picture }: { name: string; picture: boolean }) {
  const t = useTranslations("editor");
  const [menu, setMenu] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    box.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !box.current?.contains(event.target as Node)) setMenu(false);
    };
    document.addEventListener("pointerdown", close, true);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close, true);
      document.removeEventListener("keydown", close);
    };
  }, [menu]);
  const item = (words: string, work: () => Promise<void>) => (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        setMenu(false);
        void work();
      }}
    >
      {words}
    </button>
  );
  return (
    <div className="names" ref={box}>
      <button type="button" className="name" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
        <bdi>{name}</bdi>
      </button>
      {menu && (
        <div className="menu" role="menu">
          {item(t("rename"), async () => {
            const typed = await ask(t("rename"), { words: name });
            if (typed) rename(typed);
          })}
          {picture &&
            item(t("toBlockMode"), async () => {
              if ((await ask(t("sure"), { text: t("noWayBack") })) !== null) await changeToBlockMode();
            })}
        </div>
      )}
    </div>
  );
}

function Monitor() {
  const t = useTranslations("editor");
  const text = useApp((app) => app.monitor);
  const box = useRef<HTMLPreElement>(null);
  useEffect(() => {
    void box.current?.scrollTo(0, box.current.scrollHeight);
  }, [text]);
  return (
    <section className="monitor" style={{ insetInlineStart: LIST_WIDTH, height: MONITOR_HEIGHT }}>
      <h2>{t("monitor")}</h2>
      <pre ref={box}>{text}</pre>
    </section>
  );
}
