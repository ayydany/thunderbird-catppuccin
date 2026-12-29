"use strict";

const { MailServices } = ChromeUtils.importESModule(
  "resource:///modules/MailServices.sys.mjs"
);

const MESSAGE_URL = "about:message";
const HEADERS_PREF = "mailnews.headers.extraAddonHeaders";
const DOMAINS_PREF = "extensions.catppuccin-tweaks.addyDomains";

// addy.io's description of the sender, before it rewrote the From header.
const ORIGINAL_FROM = "x-anonaddy-original-from-header";

// Alias domains anyone can get from addy.io. Custom ones go in DOMAINS_PREF.
const SHARED_DOMAINS = ["anonaddy.com", "anonaddy.me", "addymail.com"];

function parseAddress(value) {
  const addresses = value ? MailServices.headerParser.parseEncodedHeaderW(value) : [];
  return addresses.length == 1 && addresses[0].email.includes("@")
    ? addresses[0]
    : null;
}

/** Any sender can add addy.io's headers, so only believe them on alias domains. */
function isAliasDomain(domain) {
  const custom = Services.prefs.getStringPref(DOMAINS_PREF, "").toLowerCase();
  return [...SHARED_DOMAINS, ...custom.split(/[\s,]+/).filter(Boolean)].some(
    known => domain == known || domain.endsWith(`.${known}`)
  );
}

/** Returns the original sender and the alias, or null for any other mail. */
function readForwarded(headers) {
  const from = parseAddress(headers.from?.headerValue);
  const sender = parseAddress(headers[ORIGINAL_FROM]?.headerValue);
  if (!from || !sender) {
    return null;
  }
  const at = from.email.lastIndexOf("@");
  const domain = from.email.slice(at + 1).toLowerCase();
  if (!isAliasDomain(domain)) {
    return null;
  }
  // Without "Use Reply-To", From is alias+sender=example.com@domain.
  let local = from.email.slice(0, at);
  const suffix = `+${sender.email.replace("@", "=")}`.toLowerCase();
  if (local.toLowerCase().endsWith(suffix)) {
    local = local.slice(0, -suffix.length);
  }
  return {
    name: sender.name,
    email: sender.email,
    alias: `${local}@${domain}`,
    replyTo: `${local}${suffix}@${domain}`.toLowerCase(),
  };
}

/**
 * Only the visible text changes. The recipient keeps the alias address, so its
 * menu never offers to write to the sender directly and expose the real address.
 */
function showSender(document, item, { name, email, alias }) {
  const chip = () => {
    const element = document.createElement("span");
    element.className = "addy-alias";
    element.textContent = `via ${alias}`;
    return element;
  };
  // A name saved in the address book wins.
  const shownName = item.cardDetails.card ? item.nameLine.textContent : name;

  item.nameLine.textContent = shownName || email;
  item.addressLine.replaceChildren(email, " ", chip());
  item.email.replaceChildren(shownName ? `${shownName} <${email}>` : email, " ", chip());
  item.email.removeAttribute("title");
  item._updateAvatar();
}

function updateHeader(window) {
  if (Services.prefs.getIntPref("mail.show_headers") == 2) {
    return; // "All headers" shows the message as it is.
  }
  const { document, currentHeaderData } = window;
  const items = document.querySelectorAll("#expandedfromBox .header-recipient");
  const forwarded = readForwarded(currentHeaderData);
  if (!forwarded || items.length != 1) {
    return;
  }

  // Thunderbird redraws the sender when its contact changes.
  const [item] = items;
  const redraw = item.updateRecipient;
  item.updateRecipient = () => {
    redraw.call(item);
    showSender(document, item, forwarded);
  };
  showSender(document, item, forwarded);

  // Keep Reply-To when it points at someone other than the sender.
  const replyTo = parseAddress(currentHeaderData["reply-to"]?.headerValue);
  if (replyTo?.email.toLowerCase() == forwarded.replyTo) {
    document.getElementById("expandedreply-toRow").hidden = true;
  }
}

this.addyHeader = class extends ExtensionAPI {
  onStartup() {
    this.listeners = new Map();
    this.setHeaderRequested(true);
    Services.obs.addObserver(this, "chrome-document-loaded");
    for (const window of Services.wm.getEnumerator(null)) {
      for (const context of window.browsingContext.getAllBrowsingContextsInSubtree()) {
        if (context.window) {
          this.attach(context.window);
        }
      }
    }
  }

  observe(document) {
    if (document.defaultView) {
      this.attach(document.defaultView);
    }
  }

  attach(window) {
    if (
      window.document.documentURI.split(/[?#]/)[0] != MESSAGE_URL ||
      !window.gMessageListeners ||
      this.listeners.has(window)
    ) {
      return;
    }
    const listener = {
      onStartHeaders() {},
      onEndHeaders() {
        try {
          updateHeader(window);
        } catch (error) {
          Cu.reportError(error);
        }
      },
      onEndAttachments() {},
    };
    window.gMessageListeners.push(listener);
    this.listeners.set(window, listener);
    window.addEventListener("unload", () => this.listeners?.delete(window), {
      once: true,
    });
  }

  /** Thunderbird only passes on uncommon headers that are listed in this pref. */
  setHeaderRequested(requested) {
    const headers = Services.prefs.getCharPref(HEADERS_PREF, "").trim();
    if (headers == "*") {
      return;
    }
    const others = headers.split(/\s+/).filter(name => name && name != ORIGINAL_FROM);
    Services.prefs.setCharPref(
      HEADERS_PREF,
      (requested ? [...others, ORIGINAL_FROM] : others).join(" ")
    );
  }

  onShutdown(isAppShutdown) {
    if (isAppShutdown || !this.listeners) {
      return;
    }
    Services.obs.removeObserver(this, "chrome-document-loaded");
    for (const [window, listener] of this.listeners) {
      const index = window.gMessageListeners.indexOf(listener);
      if (index >= 0) {
        window.gMessageListeners.splice(index, 1);
      }
    }
    this.listeners = null;
    this.setHeaderRequested(false);
  }

  getAPI() {
    return { addyHeader: {} };
  }
};
