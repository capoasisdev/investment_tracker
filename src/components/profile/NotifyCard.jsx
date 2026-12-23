import React, { useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import { emailOk } from "../../utils/formatters";

export function NotifyCard() {
  const {
    reg,
    notifyDismissed,
    submitRegistration,
    deleteRegistration,
    dismissNotify,
  } = useApp();

  const [editing, setEditing] = useState(false);
  const [delConfirm, setDelConfirm] = useState(false);
  const [email, setEmail] = useState(reg.rec?.email || "");
  const [name, setName] = useState(reg.rec?.name || "");
  const [emailErr, setEmailErr] = useState("");
  const emailRef = useRef(null);

  if (reg.status === "checking") return null;

  if (reg.status === "done" && !editing) {
    return (
      <div className="card">
        <div className="card-h">
          <h2>Update notices</h2>
          <div className="row">
            {delConfirm ? (
              <>
                <span className="small">Delete your name and email for good?</span>
                <button
                  type="button"
                  className="btn sm danger"
                  onClick={() => {
                    deleteRegistration();
                    setDelConfirm(false);
                  }}
                >
                  Yes, delete
                </button>
                <button
                  type="button"
                  className="btn sm ghost"
                  onClick={() => setDelConfirm(false)}
                >
                  Keep them
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => {
                    setEmail(reg.rec?.email || "");
                    setName(reg.rec?.name || "");
                    setEmailErr("");
                    setEditing(true);
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => setDelConfirm(true)}
                >
                  Delete my details
                </button>
              </>
            )}
          </div>
        </div>
        {reg.rec?.name && (
          <div className="out-row">
            <span>Name</span>
            <b>{reg.rec.name}</b>
          </div>
        )}
        <div className="out-row">
          <span>Email</span>
          <b>{reg.rec?.email}</b>
        </div>
        <p className="small muted" style={{ margin: "8px 0 0" }}>
          We'll email you when research for your countries is updated. Stored locally in this browser.
        </p>
      </div>
    );
  }

  if (!editing && (reg.status === "done" || notifyDismissed)) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase().slice(0, 254);
    const cleanName = name.trim().slice(0, 100);
    if (!emailOk(cleanEmail)) {
      setEmailErr("Enter a valid email address, like name@example.com.");
      emailRef.current?.focus();
      return;
    }
    setEmailErr("");
    submitRegistration({ email: cleanEmail, name: cleanName });
    setEditing(false);
  };

  return (
    <section className="notify-card" aria-labelledby="notify-heading">
      <div className="nc-head">
        <div>
          <h2 id="notify-heading">
            {editing
              ? "Edit your contact details"
              : "Get notified when data for your countries is updated"}
          </h2>
          {!editing && (
            <p className="nc-sub">Optional. Everything in the app works without it.</p>
          )}
        </div>
        {editing ? (
          <button
            type="button"
            className="nc-dismiss"
            onClick={() => setEditing(false)}
          >
            Cancel
          </button>
        ) : (
          <button type="button" className="nc-dismiss" onClick={dismissNotify}>
            No thanks
          </button>
        )}
      </div>

      <form className="nc-form" onSubmit={handleSubmit} noValidate>
        <div className="nc-field">
          <label htmlFor="reg-email">Email address</label>
          <input
            ref={emailRef}
            id="reg-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            aria-invalid={emailErr ? "true" : "false"}
            aria-describedby={emailErr ? "reg-email-err" : undefined}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailErr) setEmailErr("");
            }}
            placeholder="you@example.com"
          />
          {emailErr && (
            <div id="reg-email-err" className="nc-err" role="alert">
              {emailErr}
            </div>
          )}
        </div>

        <div className="nc-field">
          <label htmlFor="reg-name">
            Name <span>(optional)</span>
          </label>
          <input
            id="reg-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <button className="nc-submit" type="submit">
          {editing ? "Save changes" : "Notify me"}
        </button>
      </form>

      <p className="nc-privacy">
        <b>What we store:</b> your email, your name if you give it, and the country you live in.{" "}
        <br></br><b>Why:</b> only to update you when research for countries you explore is added or refreshed.{" "}
        <br></br><b>You&rsquo;re in control:</b> delete your details any time from My profile.
      </p>
    </section>
  );
}
