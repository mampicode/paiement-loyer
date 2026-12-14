import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { sendChatMessage } from "../services/chatService";
import ChatMarkdown from "./ChatMarkdown";
import logo from "../assets/akani-chatbot-logo.svg";
import "../styles/chatbot.css";

const QUESTIONS = {
  LOCATAIRE: [
    "Comment utiliser mon espace client ?",
    "Comment consulter mon contrat ?",
    "Comment consulter mes paiements ?",
    "Comment déclarer un paiement ?",
    "Quels sont mes prochains loyers à payer ?",
    "Ai-je des paiements en retard ?",
    "Montre-moi mon historique des paiements",
    "Comment obtenir ma quittance ?",
    "Peux-tu me faire un bilan de ma situation locative ?",
  ],
  ADMIN: [
    "Fais-moi un bilan global de la gestion locative",
    "Résume les revenus de ce mois",
    "Quels sont les paiements en retard ?",
    "Compare les revenus des derniers mois",
    "Quels sont les principaux indicateurs de l'activité ?",
    "Fais-moi une synthèse financière",
    "Présente les statistiques des locations",
    "Comment créer un contrat ?",
  ],
};

const WELCOME = {
  role: "assistant",
  content: "Bonjour ! Je suis **AkanI**. Choisissez une question ou écrivez la vôtre.",
};

const restore = (key) => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    return Array.isArray(saved) && saved.length ? saved : [WELCOME];
  } catch {
    return [WELCOME];
  }
};

function Chart({ serie }) {
  const max = Math.max(1, ...serie.points.map((point) => point.valeur));
  return (
    <figure className="akany-chatbot-chart">
      <figcaption>{serie.titre} (Ar)</figcaption>
      {serie.points.map((point) => (
        <div key={point.label} className="akany-chatbot-bar">
          <span>{point.label}</span>
          <div><i style={{ width: `${(point.valeur / max) * 100}%` }} /></div>
          <b>{Math.round(point.valeur).toLocaleString("fr-FR")}</b>
        </div>
      ))}
    </figure>
  );
}

export default function ChatbotWidget() {
  const { user } = useAuth();
  const role = user?.role === "ADMIN" ? "ADMIN" : "LOCATAIRE";
  // Historique propre à l'onglet et au compte, effacé à la déconnexion.
  const storageKey = `akany-chat-${user?.id}`;
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState(() => restore(storageKey));
  const conversation = useRef(0);
  const listRef = useRef(null);

  useEffect(() => {
    sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-30)));
  }, [messages, storageKey]);

  useEffect(() => {
    // Montre le début de la dernière réponse (un bilan est plus haut que la fenêtre).
    const list = listRef.current;
    const last = list?.lastElementChild;
    if (open && last) list.scrollTop = last.offsetTop - list.offsetTop - 10;
  }, [messages, loading, open]);

  const ask = async (value) => {
    const text = value.trim();
    if (!text || loading) return;
    const current = conversation.current;
    const history = messages
      .filter((item) => item !== WELCOME && !item.error)
      .slice(-6)
      .map(({ role: author, content }) => ({ role: author, content }));

    setMessages((previous) => [...previous, { role: "user", content: text }]);
    setMessage("");
    setLoading(true);

    let reply;
    try {
      const response = await sendChatMessage({ message: text, history });
      reply = {
        role: "assistant",
        content: response?.answer || "Je n’ai pas pu générer de réponse.",
        warning: response?.avertissement,
        indicators: response?.indicateurs,
        serie: response?.serie,
      };
    } catch (error) {
      reply = {
        role: "assistant",
        error: true,
        retry: text,
        content: error?.response?.data?.message || "Le service de discussion est momentanément indisponible.",
      };
    }
    // Ignore la réponse d'une conversation abandonnée entre-temps.
    if (current !== conversation.current) return;
    setMessages((previous) => [...previous, reply]);
    setLoading(false);
  };

  const reset = () => {
    conversation.current += 1;
    setLoading(false);
    setMessage("");
    setMessages([WELCOME]);
  };

  const onKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      ask(message);
    }
  };

  return (
    <>
      {open && (
        <section className="akany-chatbot-panel" role="dialog" aria-label="Assistant AkanI">
          <header className="akany-chatbot-header">
            <div>
              <img className="akany-chatbot-avatar" src={logo} alt="" />
              <div>
                <strong>AkanI</strong>
                <small>{role === "ADMIN" ? "Analyse de la gestion locative" : "Assistant locataire"}</small>
              </div>
            </div>
            <div>
              <button type="button" className="akany-chatbot-new" onClick={reset}>Nouvelle conversation</button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fermer AkanI">×</button>
            </div>
          </header>

          <div className="akany-chatbot-messages" aria-live="polite" ref={listRef}>
            {messages.map((item, index) => (
              <div key={index} className={`akany-chatbot-message ${item.role}${item.error ? " error" : ""}`}>
                {item.warning && <p className="akany-chatbot-warning">{item.warning}</p>}
                {item.indicators?.length > 0 && (
                  <dl className="akany-chatbot-indicators">
                    {item.indicators.map((indicator) => (
                      <div key={indicator.label}><dt>{indicator.label}</dt><dd>{indicator.valeur}</dd></div>
                    ))}
                  </dl>
                )}
                {item.role === "assistant" ? <ChatMarkdown text={item.content} /> : item.content}
                {item.serie && <Chart serie={item.serie} />}
                {item.retry && (
                  <button type="button" className="akany-chatbot-retry" onClick={() => ask(item.retry)} disabled={loading}>
                    Réessayer
                  </button>
                )}
              </div>
            ))}
            {loading && (
              <div className="akany-chatbot-message assistant akany-chatbot-loading" role="status" aria-label="Réponse en cours">
                <i /><i /><i />
              </div>
            )}
          </div>

          <form className="akany-chatbot-form" onSubmit={(event) => { event.preventDefault(); ask(message); }}>
            <select value="" onChange={(event) => ask(event.target.value)} disabled={loading} aria-label="Questions prédéfinies">
              <option value="">Questions fréquentes…</option>
              {QUESTIONS[role].map((question) => <option key={question} value={question}>{question}</option>)}
            </select>
            <textarea
              rows={1}
              maxLength={1000}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Posez votre question..."
              aria-label="Votre message"
            />
            <button type="submit" disabled={loading || !message.trim()} aria-label="Envoyer">↑</button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="akany-chatbot-button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Fermer AkanI" : "Ouvrir AkanI"}
      >
        {open ? "×" : <img src={logo} alt="" />}
      </button>
    </>
  );
}
