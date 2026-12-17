/* Klimaeinkommen Schweiz — Anmeldeformular.

   Dieses Modul ist bewusst eigenständig: Es bringt seine eigenen Texte mit
   und liest die Sprache aus dem lang-Attribut der Seite. Darum muss weder
   i18n.js noch app.js angefasst werden, wenn das Formular dazukommt.

   ===================================================================
   WOHIN DIE ANMELDUNGEN GEHEN

   Eingetragen ist der Dienst FormSubmit. Er nimmt das Formular entgegen
   und leitet jede Anmeldung als E-Mail weiter. Kein Konto nötig, keine
   Datenbank, unbegrenzt viele Anmeldungen, kostenlos.

   EINMALIG EINRICHTEN:

   1. Unten bei ENDPOINT die eigene Adresse eintragen, zum Beispiel
        https://formsubmit.co/ajax/schulihuli@gmail.com

   2. Die Seite aufschalten und das Formular einmal selbst ausfüllen.

   3. FormSubmit schickt an diese Adresse eine Mail mit einem
      Bestätigungslink. Den anklicken. Vorher kommen keine
      Anmeldungen an — das ist der häufigste Stolperstein.

   4. In derselben Mail steht ein Alias, eine Zeichenfolge wie
      "a1b2c3d4e5". Diesen statt der Mailadresse eintragen:
        https://formsubmit.co/ajax/a1b2c3d4e5
      Danach steht die Mailadresse nicht mehr im Quelltext der Seite,
      wo Spam-Roboter sie sonst einsammeln.

   ANDEREN DIENST VERWENDEN: Jeder Dienst, der JSON annimmt, funktioniert
   genauso — Formspark, Getform, Web3Forms, Formspree. Nur ENDPOINT
   ersetzen.

   WICHTIG: FormSubmit ist ein Gratisdienst ohne Verfügbarkeitsgarantie.
   Für eine laufende Kampagne mit vielen Anmeldungen lohnt sich ein
   bezahlter Dienst oder eine eigene Datenbank.
   =================================================================== */

const ENDPOINT = "https://formsubmit.co/ajax/schulihuli@gmail.com";
const SUBJECT  = "Klimaeinkommen — neue Anmeldung";
const CONTACT  = "schulihuli@gmail.com";

(function () {
"use strict";

/* ---------- Texte ---------- */

const TEXT = {
de: {
  h:        "Als Interessentin oder Interessent eintragen",
  lede:     "Wir melden uns, sobald es konkret wird — beim Start der Unterschriftensammlung oder wenn Hilfe gebraucht wird.",
  name:     "Name",
  namePh:   "Vor- und Nachname",
  email:    "E-Mail",
  emailPh:  "name@beispiel.ch",
  comment:  "Kommentar, Frage oder wie Sie mithelfen möchten",
  commentPh:"Freiwillig",
  consent:  "Ich bin damit einverstanden, dass mein Name, meine E-Mail-Adresse und mein Kommentar gespeichert und für die Kontaktaufnahme zum Klimaeinkommen bearbeitet werden. Die Angaben werden nicht weitergegeben und nicht für Werbung verwendet. Ich kann die Einwilligung jederzeit widerrufen und die Löschung verlangen.",
  send:     "Eintragen",
  sending:  "Wird gesendet …",
  okH:      "Danke, das hat geklappt.",
  okP:      "Ihre Angaben sind angekommen. Wir melden uns, sobald es etwas zu berichten gibt. Eine automatische Bestätigungsmail gibt es nicht — wenn Sie eine Rückmeldung brauchen, schreiben Sie an " + CONTACT + ".",
  errName:  "Bitte geben Sie Ihren Namen an.",
  errEmail: "Bitte geben Sie eine gültige E-Mail-Adresse an.",
  errConsent:"Ohne Ihre Einwilligung dürfen wir die Angaben nicht speichern.",
  errSend:  "Das Senden hat nicht funktioniert. Bitte versuchen Sie es später nochmals, oder schreiben Sie direkt an " + CONTACT + ".",
  privacy:  "Die Übermittlung läuft über den Dienst FormSubmit, der die Angaben als E-Mail weiterleitet. Eine Datenbank gibt es nicht. Verantwortlich für die Bearbeitung ist die Trägerschaft des Klimaeinkommens, erreichbar unter " + CONTACT + "."
},
en: {
  h:        "Register your interest",
  lede:     "We will get in touch once things get concrete — when signature collection starts, or when help is needed.",
  name:     "Name",
  namePh:   "First and last name",
  email:    "Email",
  emailPh:  "name@example.com",
  comment:  "Comment, question, or how you would like to help",
  commentPh:"Optional",
  consent:  "I agree that my name, email address and comment may be stored and processed in order to contact me about the climate income. The details will not be passed on and will not be used for advertising. I can withdraw my consent at any time and ask for deletion.",
  send:     "Register",
  sending:  "Sending …",
  okH:      "Thank you, that worked.",
  okP:      "Your details have arrived. We will get in touch once there is something to report. There is no automatic confirmation email — if you need a reply, write to " + CONTACT + ".",
  errName:  "Please enter your name.",
  errEmail: "Please enter a valid email address.",
  errConsent:"Without your consent we are not allowed to store the details.",
  errSend:  "Sending did not work. Please try again later, or write directly to " + CONTACT + ".",
  privacy:  "Submission runs through the FormSubmit service, which forwards the details as an email. There is no database. Responsible for processing is the body behind the climate income, reachable at " + CONTACT + "."
}
};

// Die Sprache steht im lang-Attribut, das app.js setzt. So bleibt dieses
// Modul von der Sprachlogik der übrigen Seite unabhängig.
const lang = () =>
  (document.documentElement.lang || "de").toLowerCase().indexOf("en") === 0 ? "en" : "de";
const t = k => TEXT[lang()][k];

/* ---------- Elemente ---------- */

const form = document.getElementById("reg");
if (!form) return;

const $ = id => document.getElementById(id);
const el = {
  h: $("rf-h"), lede: $("rf-lede"),
  lName: $("rf-lname"), name: $("rf-name"),
  lEmail: $("rf-lemail"), email: $("rf-email"),
  lComment: $("rf-lcomment"), comment: $("rf-comment"),
  lConsent: $("rf-lconsent"), consent: $("rf-consent"),
  honey: $("rf-honey"), send: $("rf-send"), err: $("rf-err"),
  privacy: $("rf-privacy"), ok: $("regOk"), okH: $("rf-okh"), okP: $("rf-okp")
};

let sending = false;

/* ---------- Beschriftung ---------- */

function paint() {
  el.h.textContent        = t("h");
  el.lede.textContent     = t("lede");
  el.lName.textContent    = t("name");
  el.name.placeholder     = t("namePh");
  el.lEmail.textContent   = t("email");
  el.email.placeholder    = t("emailPh");
  el.lComment.textContent = t("comment");
  el.comment.placeholder  = t("commentPh");
  el.lConsent.textContent = t("consent");
  el.privacy.textContent  = t("privacy");
  el.okH.textContent      = t("okH");
  el.okP.textContent      = t("okP");
  if (!sending) el.send.textContent = t("send");
  if (el.err.textContent) clearError();
}

/* ---------- Prüfen ---------- */

function showError(msg, field) {
  el.err.textContent = msg;
  el.err.hidden = false;
  if (field) { field.setAttribute("aria-invalid", "true"); field.focus(); }
}

function clearError() {
  el.err.textContent = "";
  el.err.hidden = true;
  [el.name, el.email, el.consent].forEach(f => f.removeAttribute("aria-invalid"));
}

// Absichtlich nachsichtig: Diese Prüfung soll Tippfehler abfangen,
// nicht gültige Adressen abweisen.
const looksLikeEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

function validate() {
  clearError();
  if (!el.name.value.trim()) { showError(t("errName"), el.name); return false; }
  if (!looksLikeEmail(el.email.value.trim())) { showError(t("errEmail"), el.email); return false; }
  if (!el.consent.checked) { showError(t("errConsent"), el.consent); return false; }
  return true;
}

/* ---------- Senden ---------- */

function setSending(on) {
  sending = on;
  el.send.disabled = on;
  el.send.textContent = on ? t("sending") : t("send");
}

function succeed() {
  form.hidden = true;
  el.ok.hidden = false;
  el.ok.setAttribute("tabindex", "-1");
  el.ok.focus();
}

form.addEventListener("submit", async function (e) {
  e.preventDefault();
  if (sending) return;

  // Ins Köderfeld schreiben nur Roboter. Wir tun, als wäre alles gut,
  // und senden nichts.
  if (el.honey && el.honey.value) { succeed(); return; }

  if (!validate()) return;
  setSending(true);

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        Name:         el.name.value.trim(),
        "E-Mail":     el.email.value.trim(),
        Kommentar:    el.comment.value.trim() || "—",
        Einwilligung: "ja, erteilt am " + new Date().toISOString().slice(0, 10),
        Sprache:      lang(),
        _subject:     SUBJECT,
        _template:    "table",
        _captcha:     "false"
      })
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    succeed();
  } catch (err) {
    setSending(false);
    showError(t("errSend"));
  }
});

// Sobald jemand etwas korrigiert, verschwindet die Fehlermeldung
[el.name, el.email, el.consent].forEach(f =>
  f.addEventListener("input", () => { if (el.err.textContent) clearError(); }));

// Beim Sprachwechsel ändert app.js das lang-Attribut. Darauf hören wir,
// statt uns in die Sprachlogik der Seite einzuklinken.
new MutationObserver(paint).observe(document.documentElement,
  { attributes: true, attributeFilter: ["lang"] });

paint();
clearError();

})();
