"use strict";

const SHEETS = ["styles/window.css", "styles/settings.css"];

const styleService = Cc["@mozilla.org/content/style-sheet-service;1"].getService(
  Ci.nsIStyleSheetService
);

this.catppuccinStyles = class extends ExtensionAPI {
  onStartup() {
    this.uris = SHEETS.map(path =>
      Services.io.newURI(this.extension.rootURI.resolve(path))
    );
    for (const uri of this.uris) {
      if (!styleService.sheetRegistered(uri, styleService.USER_SHEET)) {
        styleService.loadAndRegisterSheet(uri, styleService.USER_SHEET);
      }
    }
  }

  onShutdown(isAppShutdown) {
    if (isAppShutdown) {
      return;
    }
    for (const uri of this.uris ?? []) {
      if (styleService.sheetRegistered(uri, styleService.USER_SHEET)) {
        styleService.unregisterSheet(uri, styleService.USER_SHEET);
      }
    }
    // Drop cached files so an update does not reuse the old stylesheets.
    Services.obs.notifyObservers(null, "startupcache-invalidate");
  }

  getAPI() {
    return { catppuccinStyles: {} };
  }
};
