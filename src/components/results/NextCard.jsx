import React, { useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import { ASK_CHIPS, ASSETS, BIZ_CHIPS } from "../../data/glossary";
import { cname } from "../../utils/formatters";
import { plainSummary } from "../../utils/ruleEngine";

function renderFormattedText(text) {
  const paragraphs = String(text || "").split(/\n\n+/);
  return paragraphs.map((p, i) => {
    const lines = p.split("\n");
    return (
      <p key={i}>
        {lines.map((line, j) => {
          const cleanLine = line.startsWith("- ") ? `• ${line.slice(2)}` : line;
          const parts = cleanLine.split(/(\*\*[^*]+\*\*)/g);
          return (
            <React.Fragment key={j}>
              {j > 0 && <br />}
              {parts.map((part, k) =>
                part.startsWith("**") && part.endsWith("**") ? (
                  <b key={k}>{part.slice(2, -2)}</b>
                ) : (
                  <React.Fragment key={k}>{part}</React.Fragment>
                )
              )}
            </React.Fragment>
          );
        })}
      </p>
    );
  });
}

export function NextCard() {
  const {
    profile,
    isBiz,
    docs,
    anyLoading,
    chat,
    setChat,
    askQuestion,
    setSwitchOpen,
    copyText,
    setCopyText,
    showToast,
  } = useApp();

  const [inputQ, setInputQ] = useState("");
  const askInputRef = useRef(null);

  const toggleAsk = () => {
    const nextOpen = !(chat && chat.open);
    setChat((c) => ({ ...(c || {}), open: nextOpen }));
    if (nextOpen) {
      requestAnimationFrame(() => askInputRef.current?.focus({ preventScroll: true }));
    }
  };

  const copySummary = async () => {
    const txt = plainSummary(profile, isBiz, docs, anyLoading);
    try {
      await navigator.clipboard.writeText(txt);
      showToast("Summary copied — paste it anywhere");
    } catch {
      setCopyText(txt);
    }
  };

  const chips = isBiz ? BIZ_CHIPS : ASK_CHIPS;

  return (
    <>
      <div className="card next">
        <div className="card-h">
          <h2>What would you like to do next?</h2>
        </div>

        <div className="nextgrid">
          <button type="button" className="nx" onClick={toggleAsk}>
            <b>Ask a question</b>
            <small>
              About {isBiz ? "starting a business" : ASSETS[profile.asset].name.toLowerCase()} in{" "}
              {cname(profile.dest)}, for you
            </small>
          </button>

          <button
            type="button"
            className="nx"
            onClick={() => {
              window.scrollTo({ top: 0, behavior: "smooth" });
              setSwitchOpen(true);
            }}
          >
            <b>Compare another country</b>
            <small>Same profile, different country</small>
          </button>

          <button
            type="button"
            className="nx"
            onClick={() => {
              document.getElementById("plan")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            <b>See my money plan</b>
            <small>Ideas for your amount</small>
          </button>

          <button type="button" className="nx" onClick={copySummary}>
            <b>Copy my summary</b>
            <small>To share with an adviser</small>
          </button>
        </div>

        {chat?.open && (
          <div id="askbox" className="askpanel">
            <div className="quick">
              {chips.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="chip"
                  onClick={() => {
                    setInputQ(q);
                    askQuestion(q);
                  }}
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                askQuestion(inputQ);
              }}
            >
              <input
                ref={askInputRef}
                id="ask-q"
                type="text"
                placeholder="Type your question…"
                value={inputQ}
                onChange={(e) => setInputQ(e.target.value)}
                style={{ flex: 1, minWidth: 200 }}
              />
              <button
                className="btn primary"
                type="submit"
                disabled={Boolean(chat?.loading)}
              >
                Ask
              </button>
              {chat?.loading && chat?.ctl && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => chat.ctl.abort()}
                >
                  Stop
                </button>
              )}
            </form>

            <div className="askout">
              {chat.loading && !chat.a ? (
                <div>
                  <span className="spin" /> <span className="muted small">Thinking…</span>
                </div>
              ) : chat.err ? (
                <span style={{ color: "var(--rest)" }}>{chat.err}</span>
              ) : chat.a ? (
                <>
                  {chat.label && (
                    <div className="small muted" style={{ marginBottom: 6 }}>
                      You asked: <b>{chat.label}</b>
                    </div>
                  )}
                  <div className="ans-text">{renderFormattedText(chat.a)}</div>
                  <p className="small muted" style={{ margin: "6px 0 0" }}>
                    General information based on this country's stored research — not personal
                    financial, legal or tax advice.
                  </p>
                </>
              ) : null}
            </div>
          </div>
        )}
      </div>

      {copyText && (
        <div className="card">
          <div className="card-h">
            <h3>Your summary</h3>
            <button
              type="button"
              className="btn sm"
              onClick={() => setCopyText(null)}
            >
              Close
            </button>
          </div>
          <p className="small muted">
            Copying wasn't allowed here — select the text below and copy it.
          </p>
          <textarea
            readOnly
            rows={12}
            value={copyText}
            style={{
              width: "100%",
              font: "13px/1.5 inherit",
              padding: 10,
              border: "1px solid var(--line)",
              borderRadius: 8,
            }}
          />
        </div>
      )}
    </>
  );
}
