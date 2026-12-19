// MovieSearch — script.js
// Movie searching app powered by the OMDB API.
// NOTE: OMDB_API_KEY is a shared demo key so the app works out of the box.
// Swap in your own free key from https://www.omdbapi.com/apikey.aspx anytime.

const OMDB_API_KEY = "thewdb";
const OMDB_URL = "https://www.omdbapi.com/";
const DEFAULT_QUERY = "Batman";

const form = document.getElementById("searchForm");
const input = document.getElementById("searchInput");
const grid = document.getElementById("moviesGrid");
const spinner = document.getElementById("spinner");
const stateMessage = document.getElementById("stateMessage");
const loadMoreBtn = document.getElementById("loadMoreBtn");
const resultsTitle = document.getElementById("resultsTitle");
const resultsCount = document.getElementById("resultsCount");
const sortSelect = document.getElementById("sortSelect");
const chips = document.querySelectorAll(".chip");

let currentQuery = "";
let currentPage = 1;
let totalResults = 0;
let loadedMovies = [];
let isLoading = false;

async function fetchMovies(query, page) {
  const url = `${OMDB_URL}?apikey=${OMDB_API_KEY}&s=${encodeURIComponent(query)}&page=${page}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }
  return response.json();
}

function escapeHTML(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function posterHTML(movie) {
  if (movie.Poster && movie.Poster !== "N/A") {
    return `<img class="movie__poster" src="${movie.Poster}" alt="${escapeHTML(movie.Title)} poster" loading="lazy" />`;
  }
  return `<div class="movie__poster movie__poster--empty"><i class="fa-solid fa-film"></i></div>`;
}

function movieCard(movie) {
  const card = document.createElement("article");
  card.className = "movie";
  card.innerHTML = `
    ${posterHTML(movie)}
    <div class="movie__body">
      <h3 class="movie__title">${escapeHTML(movie.Title)}</h3>
      <p class="movie__meta">
        <span>${escapeHTML(movie.Year)}</span>
        <span class="movie__type">${escapeHTML(movie.Type)}</span>
      </p>
    </div>
  `;
  return card;
}

function sortMovies(movies) {
  const mode = sortSelect.value;
  const yearOf = (m) => parseInt(String(m.Year).slice(0, 4), 10) || 0;
  switch (mode) {
    case "year-desc":
      return movies.sort((a, b) => yearOf(b) - yearOf(a));
    case "year-asc":
      return movies.sort((a, b) => yearOf(a) - yearOf(b));
    case "title-asc":
      return movies.sort((a, b) => a.Title.localeCompare(b.Title));
    case "title-desc":
      return movies.sort((a, b) => b.Title.localeCompare(a.Title));
    default:
      return movies;
  }
}

function renderMovies() {
  const sorted = sortMovies([...loadedMovies]);
  grid.innerHTML = "";
  sorted.forEach((movie) => grid.appendChild(movieCard(movie)));
}

function setLoading(loading) {
  isLoading = loading;
  spinner.hidden = !loading;
  loadMoreBtn.disabled = loading;
}

function showState(message) {
  stateMessage.textContent = message;
  stateMessage.hidden = !message;
}

function updateLoadMore() {
  const hasMore = loadedMovies.length < totalResults;
  loadMoreBtn.hidden = !hasMore || isLoading;
}

function updateCount() {
  if (!currentQuery) {
    resultsCount.textContent = "";
    return;
  }
  resultsCount.textContent = `Showing ${loadedMovies.length} of ${totalResults} results for "${currentQuery}"`;
}

async function search(query, { append = false } = {}) {
  const trimmed = query.trim();
  if (!trimmed || isLoading) return;

  if (!append) {
    currentQuery = trimmed;
    currentPage = 1;
    loadedMovies = [];
    totalResults = 0;
    grid.innerHTML = "";
    resultsTitle.textContent = `Results for "${trimmed}"`;
  }

  setLoading(true);
  showState("");
  loadMoreBtn.hidden = true;

  try {
    const data = await fetchMovies(currentQuery, currentPage);

    if (data.Response === "False") {
      if (!append) {
        showState(
          data.Error === "Movie not found!"
            ? `No movies found for "${currentQuery}". Try another title.`
            : `Something went wrong: ${data.Error}`
        );
        resultsCount.textContent = "";
      }
      return;
    }

    totalResults = parseInt(data.totalResults, 10) || 0;
    loadedMovies = append ? [...loadedMovies, ...data.Search] : data.Search;
    renderMovies();
    updateCount();
  } catch (error) {
    console.error(error);
    if (!append) {
      showState("Could not reach the movie database. Check your connection and try again.");
    }
  } finally {
    setLoading(false);
    updateLoadMore();
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  search(input.value);
});

chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    input.value = chip.dataset.query;
    search(chip.dataset.query);
    document.getElementById("results").scrollIntoView({ behavior: "smooth" });
  });
});

loadMoreBtn.addEventListener("click", () => {
  currentPage += 1;
  search(currentQuery, { append: true });
});

sortSelect.addEventListener("change", renderMovies);

search(DEFAULT_QUERY);
