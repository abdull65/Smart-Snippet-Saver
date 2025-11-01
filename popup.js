// popup.js
document.addEventListener("DOMContentLoaded", () => {
  const snippetInput = document.getElementById("snippetText");
  const tagInput = document.getElementById("snippetTag");
  const saveBtn = document.getElementById("saveSnippet");
  const searchInput = document.getElementById("searchSnippet");
  const snippetsList = document.getElementById("snippetsList");
  const sortSelect = document.getElementById("sortSelect");

  // Store snippets
  let snippets = [];

  // Load snippets
  function loadSnippets() {
    chrome.storage.local.get({ snippets: [] }, (result) => {
      snippets = result.snippets || [];
      renderSnippets(snippets);
    });
  }

  // Format date for readability
  function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  // Render all snippets (list is an array which may be filtered)
  function renderSnippets(list) {
    snippetsList.innerHTML = "";

    // Sort before rendering according to selected option
    const sortBy = (sortSelect && sortSelect.value) || "newest";
    const sorted = [...list].sort((a, b) => {
      // pinned logic omitted here (add if you have pinned)
      if (sortBy === "newest") return new Date(b.date) - new Date(a.date);
      if (sortBy === "oldest") return new Date(a.date) - new Date(b.date);
      if (sortBy === "tag") return (a.tag || "").localeCompare(b.tag || "");
      return 0;
    });

    if (!sorted.length) {
      snippetsList.innerHTML = `<p class="empty">No snippets saved yet.</p>`;
      return;
    }

    sorted.forEach((s) => {
      const div = document.createElement("div");
      div.className = "snippet-card";
      div.innerHTML = `
        <p class="snippet-text">${escapeHtml(s.text)}</p>
        ${s.tag ? `<small class="snippet-tag">#${escapeHtml(s.tag)}</small>` : ""}
        <small class="snippet-date">${formatDate(s.date)}</small>
        <div class="actions">
          <button class="copy" data-text="${escapeAttr(s.text)}">Copy</button>
          <button class="delete" data-id="${s.id}">Delete</button>
        </div>
      `;
      snippetsList.appendChild(div);
    });
  }

  // Utility to avoid injection when inserting user text into HTML
  function escapeHtml(unsafe) {
    return unsafe
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  // For data-* attributes that should preserve quotes etc.
  function escapeAttr(str) {
    return str.replaceAll('"', "&quot;").replaceAll("'", "&#039;");
  }

  // Save snippet
  saveBtn.addEventListener("click", () => {
    const text = snippetInput.value.trim();
    const tag = tagInput.value.trim();

    if (!text) {
      alert("Please enter a snippet.");
      return;
    }

    const newSnippet = {
      id: Date.now(), // unique ID
      text,
      tag,
      date: new Date().toISOString(),
    };

    snippets.unshift(newSnippet); // add newest at top
    chrome.storage.local.set({ snippets }, () => {
      snippetInput.value = "";
      tagInput.value = "";
      renderSnippets(snippets);
    });
  });

  // Search snippets
  searchInput.addEventListener("input", (e) => {
    const query = e.target.value.toLowerCase();
    const filtered = snippets.filter(
      (s) =>
        s.text.toLowerCase().includes(query) ||
        (s.tag && s.tag.toLowerCase().includes(query))
    );
    renderSnippets(filtered);
  });

  // Handle copy & delete using event delegation
  snippetsList.addEventListener("click", (e) => {
    // Copy
    if (e.target.classList.contains("copy")) {
      const text = e.target.dataset.text;
      navigator.clipboard.writeText(text).then(() => {
        const old = e.target.textContent;
        e.target.textContent = "Copied!";
        setTimeout(() => (e.target.textContent = old), 1000);
      });
      return;
    }

    // Delete by id (safe across sorting/filtering)
    if (e.target.classList.contains("delete")) {
      const id = Number(e.target.dataset.id);
      snippets = snippets.filter((s) => s.id !== id);
      chrome.storage.local.set({ snippets }, () => {
        renderSnippets(snippets);
      });
    }
  });

  // Re-render when sort option changes
  if (sortSelect) {
    sortSelect.addEventListener("change", () => renderSnippets(snippets));
  }

  // Initialize
  loadSnippets();
});
