import { createHash, randomUUID } from "node:crypto";

export type Keys = { appKey: string; appSecret: string };
type ResponseBody = {
  errorCode: string | number;
  translation?: string[];
  web?: { key: string; value: string[] }[];
  basic?: { phonetic?: string; "uk-phonetic"?: string; "us-phonetic"?: string; explains?: string[] };
};

export function requestBody(q: string, keys: Keys) {
  const salt = randomUUID();
  const curtime = String(Math.floor(Date.now() / 1000));
  const appKey = keys.appKey.trim();
  const input = q.length <= 20 ? q : q.slice(0, 10) + q.length + q.slice(-10);
  const sign = createHash("sha256").update(appKey + input + salt + curtime + keys.appSecret.trim()).digest("hex");
  return new URLSearchParams({ q, from: "auto", to: /\p{Script=Han}/u.test(q) ? "en" : "zh-CHS",
    appKey, salt, curtime, sign, signType: "v3" });
}

const errors: Record<string, string> = {
  103: "文本过长，请分段翻译", 108: "请检查 AppKey", 110: "请检查应用是否已开通文本翻译",
  202: "请检查 AppKey 和 AppSecret 是否匹配", 206: "请检查系统时间", 401: "请检查有道账户余额",
  411: "请求过于频繁，请稍后重试",
};

export function parseResult(data: ResponseBody) {
  const code = String(data.errorCode);
  if (code !== "0") throw new Error(`有道 ${code} · ${errors[code] ?? "请检查应用配置或稍后重试"}`);
  const text = data.translation?.join("\n").trim();
  if (!text) throw new Error("有道未返回译文，请换个说法重试");
  const b = data.basic;
  const phonetic = [b?.["uk-phonetic"] && `英 [${b["uk-phonetic"]}]`, b?.["us-phonetic"] && `美 [${b["us-phonetic"]}]`]
    .filter(Boolean).join("   ") || b?.phonetic;
  const web = (data.web ?? []).flatMap(({ key, value }) => {
    const meaning = value?.filter(Boolean).join("；");
    return key && meaning ? [{ key, meaning }] : [];
  });
  return { text, phonetic, explains: b?.explains?.filter(Boolean) ?? [], web };
}

export function spokenWord(query: string, translation: string) {
  const word = /\p{Script=Han}/u.test(query) ? translation : query;
  return /^[a-z]+(?:['’-][a-z]+)*$/i.test(word) ? word : undefined;
}

export async function translate(q: string, keys: Keys, signal: AbortSignal) {
  const response = await fetch("https://openapi.youdao.com/api", {
    method: "POST", body: requestBody(q, keys), signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
  }).catch(() => { throw new Error("连接有道失败，请检查网络后重试"); });
  if (!response.ok) throw new Error(`有道服务异常 · HTTP ${response.status}`);
  return parseResult(await response.json() as ResponseBody);
}
