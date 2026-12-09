"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeftRight, Copy, Send } from "lucide-react";
import { post } from "./forms";
import { phrases } from "@/lib/phrases";

type Message = {
  role: "user" | "assistant";
  text: string;
  links?: { name: string; href: string }[];
};
export function GuideChat({ questions }: { questions: string[] }) {
  const [messages, setMessages] = useState<Message[]>([]),
    [question, setQuestion] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    try {
      const saved = JSON.parse(
        sessionStorage.getItem("haritrip-guide") || "[]",
      );
      if (Array.isArray(saved))
        setMessages(
          saved
            .slice(-30)
            .filter(
              (m) =>
                m &&
                typeof m.text === "string" &&
                ["assistant", "user"].includes(m.role),
            ),
        );
    } catch {}
  }, []);
  async function ask(text: string) {
    if (!text.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await post("guide/chat", {
        question: text,
        history: messages
          .slice(-6)
          .map((m) => ({ role: m.role, text: m.text.slice(0, 3000) })),
      });
      const next: Message[] = [
        ...messages,
        { role: "user" as const, text },
        { role: "assistant" as const, text: result.text, links: result.links },
      ].slice(-30);
      setMessages(next);
      setQuestion("");
      try {
        sessionStorage.setItem("haritrip-guide", JSON.stringify(next));
      } catch {}
    } catch (e) {
      setError(e instanceof Error ? e.message : "Guide unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="panel stack">
      <div className="chat-presets">
        {questions.map((q) => (
          <button
            className="button secondary"
            key={q}
            disabled={busy}
            onClick={() => ask(q)}
          >
            {q}
          </button>
        ))}
      </div>
      <div className="conversation" aria-live="polite">
        {messages.map((m, i) => (
          <div className={"bubble " + m.role} key={i}>
            <b>{m.role === "user" ? "You" : "HeriTrip Guide"}</b>
            <p>{m.text}</p>
            {m.links
              ?.filter((l) => /^\/explore\/[a-z0-9-]+$/.test(l.href))
              .map((l) => (
                <Link key={l.href} href={l.href}>
                  {l.name}
                </Link>
              ))}
          </div>
        ))}
      </div>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
      >
        <label>
          Your question
          <textarea
            rows={3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={1000}
            required
          />
        </label>
        <button className="button" disabled={busy}>
          <Send size={16} />
          {busy ? "Asking…" : "Ask guide"}
        </button>
      </form>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}
type Language = "en" | "my";
const other = (lang: Language): Language => (lang === "en" ? "my" : "en");
export function Translator() {
  const [from, setFrom] = useState<Language>("en"),
    [text, setText] = useState(""),
    [result, setResult] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [copied, setCopied] = useState(false);
  function change(lang: Language) {
    setFrom(lang);
    setText(result);
    setResult("");
    setError("");
    setCopied(false);
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setResult("");
    setCopied(false);
    try {
      const data = await post("translate", { from, to: other(from), text });
      setResult(data.text);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Translation unavailable.");
    } finally {
      setBusy(false);
    }
  }
  const opts = (
    <>
      <option value="en">English</option>
      <option value="my">Burmese · မြန်မာ</option>
    </>
  );
  return (
    <div className="panel stack">
      <form className="form" onSubmit={submit}>
        <div className="row">
          <label>
            From
            <select
              value={from}
              disabled={busy}
              onChange={(e) => change(e.target.value as Language)}
            >
              {opts}
            </select>
          </label>
          <button
            type="button"
            className="button secondary translation-swap"
            aria-label="Swap languages"
            disabled={busy}
            onClick={() => change(other(from))}
          >
            <ArrowLeftRight size={17} />
          </button>
          <label>
            To
            <select
              value={other(from)}
              disabled={busy}
              onChange={(e) => change(other(e.target.value as Language))}
            >
              {opts}
            </select>
          </label>
        </div>
        <label>
          Phrase to translate
          <textarea
            rows={3}
            maxLength={1000}
            required
            disabled={busy}
            lang={from}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setResult("");
              setCopied(false);
            }}
          />
        </label>
        <button className="button" disabled={busy}>
          {busy ? "Translating…" : "Translate"}
        </button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {result && (
        <div className="bubble stack" aria-live="polite">
          <h3>Translation</h3>
          <p lang={other(from)}>{result}</p>
          <button
            className="button secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(result);
                setCopied(true);
              } catch {
                setError(
                  "Copy unavailable. Select and copy the translated text.",
                );
              }
            }}
          >
            <Copy size={16} />
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
      <h3>Travel phrases</h3>
      <div className="chat-presets">
        {phrases.map((p) => (
          <button
            type="button"
            disabled={busy}
            className="button secondary"
            key={p.en}
            onClick={() => {
              setText(p[from]);
              setError("");
              setResult("");
              setCopied(false);
            }}
          >
            {p[from]}
          </button>
        ))}
      </div>
    </div>
  );
}
