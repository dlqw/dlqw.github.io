const root = document.documentElement;
const theme = document.querySelector("#theme");
theme.setAttribute("aria-pressed", root.dataset.theme === "dark");
theme.addEventListener("click", () => {
  const dark = root.dataset.theme !== "dark";
  root.dataset.theme = dark ? "dark" : "light";
  theme.setAttribute("aria-pressed", dark);
  try { localStorage.setItem("theme", root.dataset.theme); } catch {}
});

const dialog = document.querySelector("#search");
if (dialog) {
  const field = dialog.querySelector("input");
  const results = dialog.querySelector("#results");
  let pages;

  function filter() {
    if (!pages) return;
    const term = field.value.trim().toLowerCase();
    const hits = pages.map(page => {
      const rank = page.title.toLowerCase().includes(term) ? 3
        : page.tags?.some(tag => tag.toLowerCase().includes(term)) ? 2
        : page.body.toLowerCase().includes(term) ? 1 : 0;
      return {page, rank};
    }).filter(hit => hit.rank).sort((a, b) => b.rank - a.rank);
    results.replaceChildren();
    for (const {page} of hits) {
      const link = document.createElement("a");
      link.href = page.url;
      link.textContent = page.title;
      results.append(link);
    }
    if (!hits.length) results.textContent = "No results found.";
    results.scrollTop = 0;
  }

  async function showSearch() {
    dialog.showModal();
    field.select();
    if (!pages) {
      results.textContent = "Loading…";
      try {
        const response = await fetch(dialog.dataset.index);
        if (!response.ok) throw new Error();
        pages = await response.json();
      } catch {
        results.textContent = "Could not load the search index. Please reopen search to retry.";
        return;
      }
    }
    filter();
  }

  document.querySelector("#find").addEventListener("click", showSearch);
  field.addEventListener("input", filter);
  dialog.querySelector("button").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("keydown", event => {
    if (event.isComposing) return;
    if (event.key === "Enter" && event.target === field) results.firstElementChild?.click();
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (event.target === field) results.firstElementChild?.focus();
      else if (event.key === "ArrowDown") event.target.nextElementSibling?.focus();
      else (event.target.previousElementSibling || field).focus();
    }
  });
  document.addEventListener("keydown", event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (dialog.open) dialog.close();
      else showSearch();
    }
  });
}

const contents = document.querySelector(".toc details");
if (contents) {
  const narrow = matchMedia("(max-width: 860px)");
  const adjust = () => { contents.open = !narrow.matches; };
  adjust();
  narrow.addEventListener("change", adjust);
  contents.addEventListener("click", event => {
    if (narrow.matches && event.target.closest("a")) contents.open = false;
  });
}

for (const block of document.querySelectorAll(".highlight")) {
  const code = block.querySelector("code");
  if (!code || !navigator.clipboard) continue;
  const button = document.createElement("button");
  button.textContent = "Copy";
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Copy failed";
    }
    setTimeout(() => { button.textContent = "Copy"; }, 1600);
  });
  block.prepend(button);
}
