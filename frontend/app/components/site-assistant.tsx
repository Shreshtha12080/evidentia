"use client";

import { ArrowRight, MessageCircle, Send, X } from "lucide-react";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Message = {
  id: number;
  role: "assistant" | "user";
  text: string;
  action?: { label: string; href: string; question?: string };
};

const openingMessage: Message = {
  id: 1,
  role: "assistant",
  text: "Hi, I’m Evidentia’s site guide. Ask where to find something, or send a clinical research question to the Workspace. I don’t provide medical advice.",
};

const clinicalTerms = /\b(cancer|diabetes|metformin|disease|treatment|therapy|drug|patient|symptom|clinical|medical|mortality|diagnosis|risk|effectiveness|safety)\b/i;

function getReply(question: string): Omit<Message, "id"> {
  const query = question.trim();
  const normalized = query.toLowerCase();
  if (clinicalTerms.test(query)) {
    return {
      role: "assistant",
      text: "This sounds like a clinical research question. I can’t provide medical advice. The Workspace can search public literature and keep the sources visible for review.",
      action: { label: "Open Workspace with this question", href: "/workspace", question: query },
    };
  }
  if (/solution|literature review|synthesis|research gap|contradiction/.test(normalized)) {
    return { role: "assistant", text: "Explore Evidentia’s research approaches on the Solutions page.", action: { label: "View Solutions", href: "/solutions" } };
  }
  if (/product|comparator|evidence map|report builder/.test(normalized)) {
    return { role: "assistant", text: "The Products page shows the current Workspace and planned research tools.", action: { label: "View Products", href: "/products" } };
  }
  if (/workspace|dashboard|start research|search papers/.test(normalized)) {
    return { role: "assistant", text: "Open the research dashboard to search public literature and review records.", action: { label: "Open Workspace", href: "/workspace" } };
  }
  if (/rag|agent|innovation|how does it work|technology/.test(normalized)) {
    return { role: "assistant", text: "The Innovations page explains the evidence workflow and its current limitations.", action: { label: "View Innovations", href: "/innovations" } };
  }
  if (/insight|article|read|systematic review|studies disagree/.test(normalized)) {
    return { role: "assistant", text: "Browse the Insights page for research-literacy articles and their source links.", action: { label: "Browse Insights", href: "/insights" } };
  }
  if (/about|mission|team|principle/.test(normalized)) {
    return { role: "assistant", text: "Learn about Evidentia’s mission and principles on the About page.", action: { label: "About Evidentia", href: "/about" } };
  }
  if (/career|job|collaborat/.test(normalized)) {
    return { role: "assistant", text: "The Careers page lists the current student project status and collaboration information.", action: { label: "View Careers", href: "/careers" } };
  }
  return {
    role: "assistant",
    text: "I can help you find a section of the site. For research questions, open the Workspace; for site information, choose a page below.",
    action: { label: "Open Workspace", href: "/workspace" },
  };
}

export function SiteAssistant() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([openingMessage]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.trim();
    if (!question) return;
    setMessages((current) => [
      ...current,
      { id: Date.now(), role: "user", text: question },
      { id: Date.now() + 1, ...getReply(question) },
    ]);
    setInput("");
  }

  function followAction(message: Message) {
    if (!message.action) return;
    if (message.action.question) sessionStorage.setItem("evidentia-research-question", message.action.question);
    setOpen(false);
    router.push(message.action.href);
  }

  return (
    <aside className="site-assistant" aria-label="Evidentia site guide">
      {open && (
        <section className="site-assistant-panel" role="dialog" aria-modal="false" aria-labelledby="assistant-title">
          <header className="site-assistant-header">
            <span className="assistant-avatar"><MessageCircle size={17} /></span>
            <span><strong id="assistant-title">Evidentia site guide</strong><small>Navigation help · Not medical advice</small></span>
            <button type="button" className="assistant-close" aria-label="Close site guide" onClick={() => setOpen(false)}><X size={18} /></button>
          </header>
          <div className="site-assistant-messages" aria-live="polite">
            {messages.map((message) => (
              <div className={`assistant-message assistant-${message.role}`} key={message.id}>
                <p>{message.text}</p>
                {message.action && <button className="assistant-action" type="button" onClick={() => followAction(message)}>{message.action.label}<ArrowRight size={14} /></button>}
              </div>
            ))}
          </div>
          <form className="site-assistant-form" onSubmit={submit}>
            <label className="sr-only" htmlFor="site-assistant-input">Ask about Evidentia</label>
            <input id="site-assistant-input" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about this site…" maxLength={500} />
            <button type="submit" aria-label="Send message" disabled={!input.trim()}><Send size={16} /></button>
          </form>
        </section>
      )}
      <button className="site-assistant-launcher" type="button" aria-label={open ? "Close Evidentia site guide" : "Open Evidentia site guide"} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {open ? <X size={21} /> : <MessageCircle size={21} />}
        <span>{open ? "Close" : "Ask Evidentia"}</span>
      </button>
    </aside>
  );
}
