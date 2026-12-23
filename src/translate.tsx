import { Action, ActionPanel, Clipboard, Icon, List, Toast, closeMainWindow, getPreferenceValues, openExtensionPreferences, popToRoot, showToast } from "@raycast/api";
import { execFile } from "node:child_process";
import { useEffect, useState } from "react";
import { Keys, spokenWord, translate } from "./youdao";

type Result = Awaited<ReturnType<typeof translate>>;

async function copy(text: string) {
  await Clipboard.copy(text);
  await closeMainWindow();
  await popToRoot({ clearSearchBar: true });
}

function speak(word: string, voice: "Daniel" | "Samantha") {
  execFile("/usr/bin/say", ["-v", voice, word], (error) => {
    if (error) void showToast({ style: Toast.Style.Failure, title: `无法播放，请检查系统语音 ${voice}` });
  });
}

function SettingsAction() {
  return <Action title="设置有道密钥" icon={Icon.Gear} onAction={openExtensionPreferences} />;
}

export default function Command() {
  const { appKey, appSecret } = getPreferenceValues<Preferences>();
  if (!appKey?.trim() || !appSecret?.trim()) {
    return <List filtering={false} searchBarPlaceholder="有道翻译 · 首次使用请先配置">
      <List.Item icon="icon.png" title="配置有道翻译" subtitle="按回车填写 AppKey 和 AppSecret"
        actions={<ActionPanel><SettingsAction /></ActionPanel>} />
    </List>;
  }
  return <TranslationList appKey={appKey} appSecret={appSecret} />;
}

function TranslationList({ appKey, appSecret }: Keys) {
  const [q, setQuery] = useState("");
  const [attempt, retry] = useState(0);
  const [response, setResponse] = useState<{ query: string; result?: Result; error?: string }>();
  const { result, error } = response?.query === q ? response : {};

  useEffect(() => {
    if (!q) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const value = await translate(q, { appKey, appSecret }, controller.signal);
        if (!controller.signal.aborted) setResponse({ query: q, result: value });
      } catch (e) {
        if (!controller.signal.aborted) setResponse({ query: q, error: e instanceof Error ? e.message : "翻译失败" });
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q, attempt, appKey, appSecret]);

  const word = result && spokenWord(q, result.text);
  const expanded = result && [result.text, ...result.explains, ...result.web.map(w => w.key + w.meaning)]
    .some(s => s.length > 42 || s.includes("\n"));

  function row(id: string, text: string, icon: Icon | string, subtitle?: string) {
    const full = subtitle ? `${text}\n\n${subtitle}` : text;
    return <List.Item key={id} id={id} icon={icon} title={text} subtitle={expanded ? undefined : subtitle}
      detail={expanded ? <List.Item.Detail markdown={full.replace(/[\\`*_{}\[\]()<>#!|~+.-]/g, "\\$&")} /> : undefined}
      actions={<ActionPanel>
        <Action title={id === "main" ? "复制译文" : "复制释义"} icon={Icon.Clipboard} onAction={() => copy(text)} />
        {word && <Action title="播放美式发音" icon={Icon.SpeakerOn} shortcut={{ modifiers: ["cmd"], key: "s" }} onAction={() => speak(word, "Samantha")} />}
        {word && <Action title="播放英式发音" icon={Icon.SpeakerOn} shortcut={{ modifiers: ["cmd", "shift"], key: "s" }} onAction={() => speak(word, "Daniel")} />}
        <SettingsAction />
      </ActionPanel>} />;
  }

  return <List filtering={false} searchBarPlaceholder="输入英文查中文，输入中文译英文…" isShowingDetail={expanded}
    isLoading={!!q && !result && !error} onSearchTextChange={value => setQuery(value.trim())}>
    {!q ? <List.EmptyView icon="icon.png" title="有道翻译" description="输入即译 · ↑ ↓ 选释义 · 回车复制" /> :
      error ? <List.Item icon={Icon.ExclamationMark} title={error} actions={<ActionPanel>
        <Action title="重试" onAction={() => { setResponse(undefined); retry(n => n + 1); }} />
        <SettingsAction />
      </ActionPanel>} /> :
      !result ? <List.EmptyView title="正在翻译…" /> : <>
        {row("main", result.text, "icon.png", result.phonetic)}
        {result.explains.length > 0 && <List.Section title="基本释义">
          {result.explains.map((s, i) => row(`basic-${i}`, s, Icon.Book))}
        </List.Section>}
        {result.web.length > 0 && <List.Section title="网络释义">
          {result.web.map((w, i) => row(`web-${i}`, w.meaning, Icon.Globe, w.key))}
        </List.Section>}
      </>}
  </List>;
}
