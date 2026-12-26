"use strict";

Cu.importGlobalProperties(["fetch"]);

// The `extensions` global here only sees this add-on's own events.
const { ExtensionParent } = ChromeUtils.importESModule(
  "resource://gre/modules/ExtensionParent.sys.mjs"
);
const { apiManager } = ExtensionParent;

const SHEETS = ["styles/window.css", "styles/settings.css"];

// Stylesheets for other extensions, by add-on ID.
const ADDON_SHEETS = {
  "quickmove@mozilla.kewis.ch": "styles/quick-folder-move.css",
};

const styleService = Cc["@mozilla.org/content/style-sheet-service;1"].getService(
  Ci.nsIStyleSheetService
);

function register(uri) {
  if (!styleService.sheetRegistered(uri, styleService.USER_SHEET)) {
    styleService.loadAndRegisterSheet(uri, styleService.USER_SHEET);
  }
}

function unregister(uri) {
  if (styleService.sheetRegistered(uri, styleService.USER_SHEET)) {
    styleService.unregisterSheet(uri, styleService.USER_SHEET);
  }
}

this.catppuccinStyles = class extends ExtensionAPI {
  onStartup() {
    this.uris = SHEETS.map(path =>
      Services.io.newURI(this.extension.rootURI.resolve(path))
    );
    this.uris.forEach(register);

    // Other extensions can start, stop or be reinstalled at any time.
    this.addonUris = new Map();
    this.onAddonStartup = (event, { id }) => this.styleAddon(id);
    this.onAddonShutdown = (event, { id }) => this.unstyleAddon(id);
    apiManager.on("startup", this.onAddonStartup);
    apiManager.on("shutdown", this.onAddonShutdown);
    for (const id of Object.keys(ADDON_SHEETS)) {
      this.styleAddon(id);
    }
  }

  async styleAddon(id) {
    if (!Object.hasOwn(ADDON_SHEETS, id)) {
      return;
    }
    try {
      const response = await fetch(this.extension.rootURI.resolve(ADDON_SHEETS[id]));
      const css = await response.text();

      // Looked up after loading, in case either extension stopped meanwhile.
      const host = WebExtensionPolicy.getByID(id)?.mozExtensionHostname;
      if (!host || !this.addonUris) {
        return;
      }
      this.unstyleAddon(id);
      const uri = Services.io.newURI(
        "data:text/css;charset=utf-8," +
          encodeURIComponent(css.replaceAll("ADDON_HOST", host))
      );
      register(uri);
      this.addonUris.set(id, uri);
    } catch (error) {
      Cu.reportError(error);
    }
  }

  unstyleAddon(id) {
    const uri = this.addonUris.get(id);
    if (uri) {
      unregister(uri);
      this.addonUris.delete(id);
    }
  }

  onShutdown(isAppShutdown) {
    if (this.addonUris) {
      apiManager.off("startup", this.onAddonStartup);
      apiManager.off("shutdown", this.onAddonShutdown);
    }
    if (isAppShutdown) {
      return;
    }
    this.uris?.forEach(unregister);
    this.addonUris?.forEach(unregister);
    this.addonUris = null;
    // Drop cached files so an update does not reuse the old stylesheets.
    Services.obs.notifyObservers(null, "startupcache-invalidate");
  }

  getAPI() {
    return { catppuccinStyles: {} };
  }
};
