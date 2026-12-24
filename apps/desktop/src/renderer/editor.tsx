import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { CATEGORIES, COLOURS, type Category } from "@mihawk/blocks";
import { CATEGORY_ROW, categoryPicture, LIST_WIDTH, MONITOR_HEIGHT, openEditor, PICTURE_LIST_HEIGHT, type BlockEditor, type SavedProgram } from "@mihawk/blocks/editor";
import type { ProjectMode } from "../shared/project";
import { Play, Square } from "./icons";
import { language } from "./language";
import { Back, Banners, Button, Menu, Status } from "./parts";
import { ask, changeBlocks, changeToBlockMode, home, rename, run, savedBlocks, saveToRobot, say, stop, useApp } from "./store";

interface Place {
  id: string;
  mode: ProjectMode;
  category: Category;
  saved(): SavedProgram | undefined;
  onChange(saved: SavedProgram): void;
}
/** The block editor, in the element that gets this ref. */
export function useBlocks({ id, mode, category, saved, onChange }: Place) {
  const { marked, wrong } = useApp();
  const place = useRef<HTMLDivElement>(null);
  const editor = useRef<BlockEditor>(undefined);
  useEffect(() => {
    // Only for another project, button or mode: the blocks themselves change many times.
    try {
      editor.current = openEditor(place.current!, {
        mode,
        saved: saved(),
        words: language.messages.blocks,
        messages: language.blockly,
        rtl: language.direction === "rtl",
        onChange,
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
  }, [id, mode]);
  useEffect(() => editor.current?.show(category), [category]);
  useEffect(() => editor.current?.running(marked), [marked]);
  useEffect(() => editor.current?.wrong(wrong), [wrong, id]);
  return place;
}

export function Categories({ list, category, choose }: { list: readonly Category[]; category: Category; choose(category: Category): void }) {
  const t = useTranslations("blocks.categories");
  return (
    <nav className="cats">
      {list.map((one) => (
        <button type="button" key={one} aria-pressed={one === category} onClick={() => choose(one)}>
          <i style={{ background: COLOURS[one] }} />
          {t(one)}
        </button>
      ))}
    </nav>
  );
}

export function Editor() {
  const t = useTranslations();
  const { open, running } = useApp();
  const { id, mode, name } = open!.project.info;
  const [category, setCategory] = useState<Category>("start");
  const place = useBlocks({ id, mode, category, saved: savedBlocks, onChange: changeBlocks });

  const choose = (one: Category) => ({ "aria-pressed": one === category, onClick: () => setCategory(one) });
  const picture = mode === "picture";
  const big = picture ? " big" : "";
  const beside = picture ? undefined : { insetInlineStart: LIST_WIDTH };
  return (
    <>
      <header className="bar">
        <Back go={() => void home()} />
        <Name name={name} picture={picture} />
        <Status />
      </header>
      <Banners />
      <main className="editor">
        {!picture && (
          <Categories list={CATEGORIES.block} category={category} choose={setCategory} />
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
export function Name({ name, picture }: { name: string; picture: boolean }) {
  const t = useTranslations();
  const items: [string, () => Promise<void>][] = [
    [
      t("common.rename"),
      async () => {
        const typed = await ask(t("common.rename"), { words: name });
        if (typed) await rename(typed);
      },
    ],
  ];
  if (picture)
    items.push([
      t("editor.toBlockMode"),
      async () => {
        if ((await ask(t("common.sure"), { text: t("editor.noWayBack") })) !== null) await changeToBlockMode();
      },
    ]);
  return (
    <Menu look="name" items={items}>
      <bdi>{name}</bdi>
    </Menu>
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
