chrome.runtime.onInstalled.addListener(() => {
  console.log("Smart Snippet installed 🚀");

  chrome.contextMenus.create({
    id: "saveSnippet",
    title: "Save selection as snippet",
    contexts: ["selection"]
  });
});

// Handle menu click
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "saveSnippet" && info.selectionText) {
    const snippet = {
      text: info.selectionText.trim(),
      tag: tab.title || '',
      date: new Date().toLocaleString(),
    };

    chrome.storage.local.get("snippets", data => {
      const snippets = data.snippets || [];
      snippets.push(snippet);
      chrome.storage.local.set({ snippets }, () => {
        console.log("Snippet saved:", snippet);
      });
    });
  }
});
