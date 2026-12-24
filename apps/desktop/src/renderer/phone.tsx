// The phone page builder: buttons on a phone, and what each one does (picture 10, D-029 points 12 and 16).
import { DndContext, DragOverlay, PointerSensor, useDraggable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "use-intl";
import { PHONE_CATEGORIES, type Category, type PhoneButton } from "@mihawk/blocks";
import { Categories, Name, useBlocks } from "./editor";
import { Back, Banners, Button, Status } from "./parts";
import { ask, changeButton, changePage, home, savedPage, saveToRobot, say, useApp } from "./store";

const NEW = "new";
const LONGEST_WORDS = 24;
// Of the phone, as in src/phone/page.css.
const [WIDE, HIGH] = [38, 9.5];

// The places for the middle of a button, in hundredths of the phone. Two buttons fit side by side.
const [STEP_X, STEP_Y] = [5, 6];
const PLACES = Array.from({ length: 13 * 15 }, (_, i) => ({ x: 20 + (i % 13) * STEP_X, y: 8 + Math.floor(i / 13) * STEP_Y }));
const free = (x: number, y: number, others: PhoneButton[]) => others.every((other) => Math.abs(other.x - x) > WIDE || Math.abs(other.y - y) > HIGH);
/** The nearest place where no other button lies. */
function placeNear(x: number, y: number, others: PhoneButton[]) {
  const far = (place: { x: number; y: number }) => Math.hypot(place.x - x, (place.y - y) * 1.72);
  return PLACES.filter((place) => free(place.x, place.y, others)).sort((a, b) => far(a) - far(b))[0];
}

const choose = (button?: string) => useApp.setState({ button });

export function PhoneEditor() {
  const t = useTranslations();
  const { open, button: chosenId } = useApp();
  const page = savedPage();
  const chosen = page.buttons.find(({ id }) => id === chosenId);
  const phone = useRef<HTMLDivElement>(null);
  const [dragged, setDragged] = useState<string>();
  // A short move is still a click.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const put = (buttons: PhoneButton[]) => changePage({ ...page, buttons });
  const add = (x: number, y: number) => {
    const place = placeNear(x, y, page.buttons);
    if (!place) return say("phone.noRoom");
    let number = 1;
    while (page.buttons.some(({ words }) => words === t("phone.newButton", { number }))) number++;
    const id = `b${1 + Math.max(0, ...page.buttons.map((one) => Number(one.id.slice(1))))}`;
    put([...page.buttons, { id, words: t("phone.newButton", { number }), ...place }]);
    choose(id);
  };
  const move = (id: string, x: number, y: number) => {
    const place = placeNear(x, y, page.buttons.filter((one) => one.id !== id));
    if (place) put(page.buttons.map((one) => (one.id === id ? { ...one, ...place } : one)));
  };
  const drop = ({ active }: DragEndEvent) => {
    setDragged(undefined);
    const box = active.rect.current.translated;
    const screen = phone.current!;
    const { left, top } = screen.getBoundingClientRect();
    if (!box) return;
    const x = ((box.left + box.width / 2 - left - screen.clientLeft) / screen.clientWidth) * 100;
    const y = ((box.top + box.height / 2 - top - screen.clientTop) / screen.clientHeight) * 100;
    if (x < 0 || x > 100 || y < 0 || y > 100) return; // beside the phone: nothing changes
    if (active.id === NEW) add(x, y);
    else move(String(active.id), x, y);
  };
  const remove = async ({ id, words, blocks }: PhoneButton) => {
    const used = blocks?.some((block) => block.next);
    if (used && (await ask(t("common.sure"), { text: words, ok: t("common.delete") })) === null) return;
    put(page.buttons.filter((one) => one.id !== id));
    choose();
  };
  const key = (event: KeyboardEvent, one: PhoneButton) => {
    if (event.key === "Delete") void remove(one);
    const steps: Record<string, [number, number]> = { ArrowLeft: [-STEP_X, 0], ArrowRight: [STEP_X, 0], ArrowUp: [0, -STEP_Y], ArrowDown: [0, STEP_Y] };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    const [x, y] = [one.x + step[0], one.y + step[1]];
    const others = page.buttons.filter((other) => other.id !== one.id);
    if (PLACES.some((place) => place.x === x && place.y === y) && free(x, y, others)) move(one.id, x, y);
  };

  return (
    <>
      <header className="bar">
        <Back go={() => void home()} />
        <Name name={open!.project.info.name} picture={false} />
        <Status />
        <Button look="gold" onClick={() => void saveToRobot()}>
          {t("editor.save")}
        </Button>
      </header>
      <Banners />
      <main className="builder">
        <DndContext sensors={sensors} onDragStart={({ active }) => setDragged(String(active.id))} onDragCancel={() => setDragged(undefined)} onDragEnd={drop}>
          <div className="phone" dir="ltr">
            <div className="screen" ref={phone} onClick={(event) => event.target === event.currentTarget && choose()}>
              {page.buttons.map((one) => (
                <Placed key={one.id} button={one} chosen={one.id === chosenId} onKeyDown={(event) => key(event, one)} />
              ))}
            </div>
          </div>
          <section className="side">
            <div className="palette">
              <span>{t("phone.drag")}</span>
              <Source words={t("phone.button")} onClick={() => add(50, 26)} />
            </div>
            {chosen ? (
              <Does key={chosen.id} button={chosen} rename={(words) => put(page.buttons.map((one) => (one.id === chosen.id ? { ...one, words } : one)))} remove={() => void remove(chosen)} />
            ) : (
              page.buttons.length > 0 && <p className="quiet">{t("phone.choose")}</p>
            )}
          </section>
          <DragOverlay dropAnimation={null}>{dragged === NEW && <span className="phone-button">{t("phone.button")}</span>}</DragOverlay>
        </DndContext>
      </main>
    </>
  );
}

function Source({ words, onClick }: { words: string; onClick(): void }) {
  const { setNodeRef, listeners } = useDraggable({ id: NEW });
  return (
    <button type="button" className="phone-button" ref={setNodeRef} {...listeners} onClick={onClick}>
      {words}
    </button>
  );
}

function Placed({ button, chosen, onKeyDown }: { button: PhoneButton; chosen: boolean; onKeyDown(event: KeyboardEvent): void }) {
  const { setNodeRef, listeners, transform } = useDraggable({ id: button.id });
  const { x = 0, y = 0 } = transform ?? {};
  return (
    <button
      type="button"
      className="phone-button placed"
      dir="auto"
      aria-pressed={chosen}
      ref={setNodeRef}
      style={{ left: `${button.x - WIDE / 2}%`, top: `${button.y - HIGH / 2}%`, translate: `${x}px ${y}px`, zIndex: transform ? 1 : undefined }}
      {...listeners}
      onKeyDown={onKeyDown}
      onClick={() => choose(button.id)}
    >
      {button.words}
    </button>
  );
}

function Does({ button, rename, remove }: { button: PhoneButton; rename(words: string): void; remove(): void }) {
  const t = useTranslations();
  const [category, setCategory] = useState<Category>("move");
  const place = useBlocks({
    id: button.id,
    mode: "phone",
    category,
    saved: () => {
      const { variables, ports } = savedPage();
      return { blocks: button.blocks && { languageVersion: 0, blocks: button.blocks }, variables, ports };
    },
    onChange: (saved) => changeButton(button.id, saved),
  });
  return (
    <>
      <label className="words">
        <span>{t("phone.words")}</span>
        <input className="input" dir="auto" value={button.words} onChange={(event) => rename([...event.target.value].slice(0, LONGEST_WORDS).join(""))} />
        <Button onClick={remove}>{t("common.delete")}</Button>
      </label>
      <h2>{t("phone.does")}</h2>
      <div className="does">
        <Categories list={PHONE_CATEGORIES} category={category} choose={setCategory} />
        <div className="stage">
          <div className="blocks" ref={place} />
        </div>
      </div>
    </>
  );
}
