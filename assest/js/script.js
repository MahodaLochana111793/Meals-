/* TheMealDB — script.js
   Features: bookmarks, heart icons, delete on bookmark, favorites counter
*/
const BASE = "https://www.themealdb.com/api/json/v1/1/";

const qs = (id) => document.getElementById(id);
const el = (t, o = {}) => Object.assign(document.createElement(t), o);

// DOM nodes
const hero = qs("hero");
const heroTitle = qs("heroTitle");
const heroOverview = qs("heroOverview");
const heroViewBtn = qs("heroViewBtn");
const heroBookmarkBtn = qs("heroBookmarkBtn");

const rowRandom = qs("rowRandom");
const rowCategories = qs("rowCategories");
const rowAreas = qs("rowAreas");
const rowSearch = qs("rowSearch");
const rowBookmarks = qs("rowBookmarks");

const searchInput = qs("searchInput");

const favoritesCountEl = qs("favoritesCount");

const detailsModal = new bootstrap.Modal(qs("detailsModal"));
const modalTitle = qs("modalTitle");
const modalThumb = qs("modalThumb");
const modalName = qs("modalName");
const modalCategory = qs("modalCategory");
const modalInstructions = qs("modalInstructions");
const modalIngredients = qs("modalIngredients");
const modalArea = qs("modalArea");
const modalBookmark = qs("modalBookmark");
const youtubeLink = qs("youtubeLink");

/* LocalStorage helpers */
function getBookmarks() {
  try {
    return JSON.parse(localStorage.getItem("meal_bookmarks") || "[]");
  } catch (e) {
    return [];
  }
}
function saveBookmarks(b) {
  localStorage.setItem("meal_bookmarks", JSON.stringify(b));
}
function isBookmarked(id) {
  return getBookmarks().some((m) => m.idMeal === id);
}
function updateFavoritesCount() {
  favoritesCountEl.textContent = getBookmarks().length;
}

/* Toggle bookmark and refresh UI */
function toggleBookmark(meal) {
  const arr = getBookmarks();
  const idx = arr.findIndex((m) => m.idMeal === meal.idMeal);

  if (idx >= 0) {
    arr.splice(idx, 1);
  } else {
    arr.push(meal);
  }

  saveBookmarks(arr);
  updateFavoritesCount();
  refreshHearts(); // update hearts overlay across rows
  renderBookmarks(); // update bookmarks row
}

/* Fetch wrapper */
async function mealdb(path) {
  const res = await fetch(BASE + path);
  return await res.json();
}

/* Create the card element (used in rows). The returned card DOES NOT include bookmark-delete button.
   Heart button is included on every card. */
function mealCard(item) {
  const card = el("div", {
    className: "movie-card card",
    "data-id": item.idMeal,
  });
  const img = el("img");
  img.src =
    item.strMealThumb || "https://via.placeholder.com/300x200?text=No+Image";
  const info = el("div", { className: "info" });
  const t = el("div", { className: "title" });
  t.textContent = item.strMeal;
  const s = el("div", { className: "sub" });
  s.textContent = item.strCategory ? item.strCategory : "";
  info.appendChild(t);
  info.appendChild(s);
  card.appendChild(img);
  card.appendChild(info);

  // heart overlay
  const action = el("div", { className: "card-action" });
  const heartBtn = el("button", { className: "heart-btn", title: "Save" });
  heartBtn.innerHTML = `<i class="fa-heart fa-lg ${
    isBookmarked(item.idMeal) ? "fa-solid saved" : "fa-regular"
  }"></i>`;
  if (isBookmarked(item.idMeal)) heartBtn.classList.add("saved");

  // heart click toggles bookmark (without opening modal)
  heartBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    toggleBookmark({
      idMeal: item.idMeal,
      strMeal: item.strMeal,
      strMealThumb: item.strMealThumb,
      strCategory: item.strCategory,
    });
  });

  action.appendChild(heartBtn);
  card.appendChild(action);

  // card click opens details
  card.addEventListener("click", () => loadMealDetails(item.idMeal));

  return card;
}

/* Create a card for the bookmarks row that includes a delete button */
function bookmarkCard(item) {
  const card = mealCard(item); // includes heart overlay and click behavior

  // left-side actions: delete
  const left = el("div", { className: "bookmark-actions" });
  const delBtn = el("button", { className: "del-btn", title: "Remove" });
  delBtn.innerHTML = `<i class="fa-solid fa-trash"></i>`;
  delBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    // remove from bookmarks
    const arr = getBookmarks();
    const idx = arr.findIndex((m) => m.idMeal === item.idMeal);
    if (idx >= 0) arr.splice(idx, 1);
    saveBookmarks(arr);
    updateFavoritesCount();
    refreshHearts();
    renderBookmarks();
  });

  left.appendChild(delBtn);
  card.appendChild(left);

  return card;
}

/* Chips */
function chip(text, onClick) {
  const c = el("div", { className: "chip" });
  c.textContent = text;
  c.onclick = onClick;
  return c;
}

/* Render rows */
async function renderRandomRow() {
  rowRandom.innerHTML = "";
  const tries = 8;
  for (let i = 0; i < tries; i++) {
    try {
      const data = await mealdb("random.php");
      if (data && data.meals && data.meals[0]) {
        rowRandom.appendChild(mealCard(data.meals[0]));
      }
    } catch (e) {}
  }
}

async function renderCategories() {
  rowCategories.innerHTML = "";
  try {
    const data = await mealdb("list.php?c=list");
    if (data && data.meals) {
      data.meals.slice(0, 20).forEach((c) => {
        rowCategories.appendChild(
          chip(c.strCategory, () => filterByCategory(c.strCategory))
        );
      });
    }
  } catch (e) {}
}

async function renderAreas() {
  rowAreas.innerHTML = "";
  try {
    const data = await mealdb("list.php?a=list");
    if (data && data.meals) {
      data.meals.slice(0, 20).forEach((a) => {
        rowAreas.appendChild(chip(a.strArea, () => filterByArea(a.strArea)));
      });
    }
  } catch (e) {}
}

async function filterByCategory(cat) {
  rowSearch.innerHTML = "";
  try {
    const data = await mealdb(`filter.php?c=${encodeURIComponent(cat)}`);
    if (data && data.meals) {
      data.meals.slice(0, 24).forEach((m) => {
        rowSearch.appendChild(mealCard(m));
      });
    } else {
      rowSearch.innerHTML = '<div class="text-muted p-3">No results</div>';
    }
  } catch (e) {
    rowSearch.innerHTML = '<div class="text-muted p-3">Error</div>';
  }
}

async function filterByArea(area) {
  rowSearch.innerHTML = "";
  try {
    const data = await mealdb(`filter.php?a=${encodeURIComponent(area)}`);
    if (data && data.meals) {
      data.meals.slice(0, 24).forEach((m) => {
        rowSearch.appendChild(mealCard(m));
      });
    } else {
      rowSearch.innerHTML = '<div class="text-muted p-3">No results</div>';
    }
  } catch (e) {
    rowSearch.innerHTML = '<div class="text-muted p-3">Error</div>';
  }
}

async function searchMeals(q) {
  rowSearch.innerHTML = "";
  try {
    const data = await mealdb(`search.php?s=${encodeURIComponent(q)}`);
    if (data && data.meals) {
      data.meals.forEach((m) => rowSearch.appendChild(mealCard(m)));
    } else {
      rowSearch.innerHTML =
        '<div class="text-muted p-3">No results found</div>';
    }
  } catch (e) {
    rowSearch.innerHTML = '<div class="text-muted p-3">Error</div>';
  }
}

/* Load meal details */
async function loadMealDetails(id) {
  try {
    const data = await mealdb(`lookup.php?i=${id}`);
    if (!data || !data.meals) return;
    const meal = data.meals[0];

    modalTitle.textContent = meal.strMeal;
    modalThumb.src = meal.strMealThumb || "";
    modalName.textContent = `${meal.strMeal} (${meal.strCategory || ""})`;
    modalCategory.textContent = meal.strCategory || "";
    modalInstructions.textContent = meal.strInstructions || "";
    modalArea.textContent = meal.strArea || "";

    modalIngredients.innerHTML = "";
    for (let i = 1; i <= 20; i++) {
      const ing = meal[`strIngredient${i}`];
      const measure = meal[`strMeasure${i}`];
      if (ing && ing.trim()) {
        const li = document.createElement("li");
        li.textContent = `${ing} — ${measure || ""}`;
        modalIngredients.appendChild(li);
      }
    }

    if (meal.strYoutube) {
      youtubeLink.href = meal.strYoutube;
      youtubeLink.style.display = "inline-block";
    } else {
      youtubeLink.style.display = "none";
    }

    modalBookmark.onclick = () =>
      toggleBookmark({
        idMeal: meal.idMeal,
        strMeal: meal.strMeal,
        strMealThumb: meal.strMealThumb,
        strCategory: meal.strCategory,
      });

    detailsModal.show();

    // update hero
    if (meal.strMealThumb) {
      hero.style.backgroundImage = `linear-gradient(180deg, rgba(5,10,15,0.35), rgba(5,10,15,0.7)), url('${meal.strMealThumb}')`;
    }
    heroTitle.textContent = meal.strMeal;
    heroOverview.textContent =
      (meal.strInstructions || "").slice(0, 160) + "...";
    heroViewBtn.onclick = () => loadMealDetails(meal.idMeal);
    heroBookmarkBtn.onclick = () =>
      toggleBookmark({
        idMeal: meal.idMeal,
        strMeal: meal.strMeal,
        strMealThumb: meal.strMealThumb,
        strCategory: meal.strCategory,
      });
  } catch (e) {
    console.error(e);
  }
}

/* BOOKMARKS: render bookmarks with delete buttons */
function renderBookmarks() {
  rowBookmarks.innerHTML = "";
  const list = getBookmarks();
  if (list.length === 0) {
    rowBookmarks.innerHTML =
      '<div class="text-muted p-3">No saved meals yet</div>';
    updateFavoritesCount();
    return;
  }

  list.forEach((m) => {
    rowBookmarks.appendChild(bookmarkCard(m));
  });

  updateFavoritesCount();
}

/* Update heart buttons across all rows to reflect bookmark state */
function refreshHearts() {
  const cards = document.querySelectorAll(".movie-card");
  cards.forEach((card) => {
    const id = card.getAttribute("data-id");
    if (!id) return;
    const heart = card.querySelector(".heart-btn");
    if (!heart) return;
    if (isBookmarked(id)) {
      heart.classList.add("saved");
      const i = heart.querySelector("i.fa-heart");
      if (i) {
        i.classList.remove("fa-regular");
        i.classList.add("fa-solid");
      }
    } else {
      heart.classList.remove("saved");
      const i = heart.querySelector("i.fa-heart");
      if (i) {
        i.classList.remove("fa-solid");
        i.classList.add("fa-regular");
      }
    }
  });
}

/* Search input */
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const q = searchInput.value.trim();
    if (q) searchMeals(q);
  }
});

/* Discover button behavior */
qs("discoverBtn").addEventListener("click", async () => {
  rowRandom.innerHTML = "";
  await renderRandomRow();
  // ensure hearts are updated after new cards
  setTimeout(refreshHearts, 300);
});

/* Init */
(async function init() {
  await renderRandomRow();
  await renderCategories();
  await renderAreas();
  await setRandomHero();
  renderBookmarks();
  // after initial render ensure heart icons are correct
  setTimeout(refreshHearts, 200);
})();

/* set random hero */
async function setRandomHero() {
  try {
    const data = await mealdb("random.php");
    if (!data || !data.meals) return;
    const meal = data.meals[0];
    if (meal.strMealThumb) {
      hero.style.backgroundImage = `linear-gradient(180deg, rgba(5,10,15,0.35), rgba(5,10,15,0.7)), url('${meal.strMealThumb}')`;
    }
    heroTitle.textContent = meal.strMeal;
    heroOverview.textContent =
      (meal.strInstructions || "").slice(0, 160) + "...";
    heroViewBtn.onclick = () => loadMealDetails(meal.idMeal);
    heroBookmarkBtn.onclick = () =>
      toggleBookmark({
        idMeal: meal.idMeal,
        strMeal: meal.strMeal,
        strMealThumb: meal.strMealThumb,
        strCategory: meal.strCategory,
      });
  } catch (e) {}
}
