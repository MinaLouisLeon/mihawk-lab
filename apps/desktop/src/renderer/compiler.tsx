import { useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import type { CompilerProgress, CompilerResult } from "../shared/compiler";
import { Button, Dialog, Progress, Trouble } from "./parts";
import { getReady, show } from "./store";

const WORDS = { download: "downloading", check: "checking", unpack: "unpacking" } as const;

export function CompilerFiles() {
  const t = useTranslations();
  const [progress, setProgress] = useState<CompilerProgress>();
  const [error, setError] = useState<string>();
  useEffect(() => window.compiler.onProgress(setProgress), []);
  const work = async (job: () => Promise<CompilerResult>) => {
    setError(undefined);
    const result = await job();
    setProgress(undefined);
    if (result.ok) {
      show();
      void getReady();
    } else if (result.error !== "cancelled") setError(t(`compiler.errors.${result.error}`));
  };
  if (progress)
    return (
      <Dialog title={t("compiler.title")}>
        <p>{t(`compiler.${WORDS[progress.step]}`)}</p>
        <Progress part={progress.fraction} />
        {progress.fraction !== undefined && <p>{Math.round(progress.fraction * 100)}%</p>}
        <div className="row">
          <Button onClick={() => void window.compiler.cancel()}>{t("common.cancel")}</Button>
        </div>
      </Dialog>
    );
  return (
    <Dialog title={t("compiler.title")} onClose={() => show()}>
      <p>{t("compiler.text")}</p>
      <Trouble>{error}</Trouble>
      <div className="row">
        <Button look="gold" onClick={() => void work(window.compiler.download)}>
          {t("compiler.download")}
        </Button>
        <Button onClick={() => void work(window.compiler.installFromFile)}>{t("compiler.install")}</Button>
      </div>
    </Dialog>
  );
}
