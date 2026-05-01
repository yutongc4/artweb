const imagePaths = [
  "assets/934.png",
  "assets/935.png",
  "assets/936.png",
  "assets/937.png",
  "assets/938.png",
  "assets/939.png",
  "assets/940.png",
  "assets/941.png",
  "assets/942.png",
  "assets/943.png"
];

const pageSize = 12;
const fetchPoolSize = 30;
let allObjectIDs = [];
let currentPage = 1;

const mainImage = document.getElementById("main-image");
if (mainImage) {
  let slideIndex = 0;
  mainImage.src = imagePaths[slideIndex];

  setInterval(() => {
    slideIndex = (slideIndex + 1) % imagePaths.length;
    mainImage.src = imagePaths[slideIndex];
  }, 2000);
}

const artGrid = document.getElementById("art-grid");
if (artGrid) {
  document.getElementById("search-button").addEventListener("click", searchArtwork);
  document.getElementById("dept-filter").addEventListener("change", searchArtwork);
  document.getElementById("search-bar").addEventListener("keypress", (event) => {
    if (event.key === "Enter") searchArtwork();
  });

  document.getElementById("lightbox").addEventListener("click", closeLightbox);
  document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
  document.querySelector(".lightbox-content").addEventListener("click", (event) => {
    event.stopPropagation();
  });

  const defaultTerms = ["painting", "portrait", "landscape", "watercolor", "drawing"];
  const randomTerm = defaultTerms[Math.floor(Math.random() * defaultTerms.length)];
  runSearch(randomTerm, "");
}

function searchArtwork() {
  const query = document.getElementById("search-bar").value.trim();
  const departmentId = document.getElementById("dept-filter").value;
  currentPage = 1;
  runSearch(query, departmentId);
}

function runSearch(query, departmentId) {
  const grid = document.getElementById("art-grid");
  const resultsInfo = document.getElementById("results-info");
  const pagination = document.getElementById("pagination");

  grid.innerHTML = "<p>Loading artworks...</p>";
  resultsInfo.textContent = "";
  pagination.innerHTML = "";

  let url = "https://collectionapi.metmuseum.org/public/collection/v1/search" +
    "?hasImages=true&isPublicDomain=true" +
    "&q=" + encodeURIComponent(query || "art");

  if (departmentId) {
    url += "&departmentId=" + departmentId;
  }

  fetch(url)
    .then((response) => response.json())
    .then((data) => {
      if (!data.objectIDs || data.objectIDs.length === 0) {
        grid.innerHTML = "<p>No artworks found. Try a different search!</p>";
        return;
      }

      allObjectIDs = data.objectIDs;
      const totalPages = Math.min(Math.ceil(allObjectIDs.length / pageSize), 10);
      resultsInfo.textContent = "Found " + allObjectIDs.length + " artworks — Page 1 of " + totalPages;
      loadPage(1);
    })
    .catch(() => {
      grid.innerHTML = "<p>Could not load artworks. Please try again.</p>";
    });
}

function loadPage(page) {
  currentPage = page;

  const grid = document.getElementById("art-grid");
  grid.innerHTML = "<p>Loading artworks...</p>";

  const totalPages = Math.min(Math.ceil(allObjectIDs.length / pageSize), 10);
  const start = (page - 1) * pageSize;
  const poolIDs = allObjectIDs.slice(start, start + fetchPoolSize);

  Promise.all(poolIDs.map((id) => {
    return fetch("https://collectionapi.metmuseum.org/public/collection/v1/objects/" + id)
      .then((response) => response.json())
      .catch(() => null);
  }))
    .then((objects) => {
      const artworks = objects
        .filter((object) => object && object.primaryImageSmall && object.isPublicDomain)
        .slice(0, pageSize);

      renderArtCards(artworks, totalPages);
    });
}

function renderArtCards(artworks, totalPages) {
  const grid = document.getElementById("art-grid");
  const resultsInfo = document.getElementById("results-info");
  grid.innerHTML = "";

  if (artworks.length === 0) {
    grid.innerHTML = "<p>No images on this page. Try the next page or a different search.</p>";
    renderPagination(currentPage, totalPages);
    return;
  }

  resultsInfo.textContent = "Found " + allObjectIDs.length + " artworks — Page " + currentPage + " of " + totalPages;

  artworks.forEach((artwork) => {
    const card = document.createElement("div");
    card.className = "art-card";

    const image = document.createElement("img");
    image.src = artwork.primaryImageSmall;
    image.alt = artwork.title || "Artwork image";
    image.addEventListener("error", () => {
      card.style.display = "none";
    });
    image.addEventListener("click", () => openLightbox(artwork));

    const info = document.createElement("div");
    info.className = "art-card-info";

    const title = document.createElement("p");
    title.className = "art-card-title";
    title.textContent = artwork.title || "Untitled";

    const artist = document.createElement("p");
    artist.className = "art-card-artist";
    artist.textContent = artwork.artistDisplayName || "Unknown";

    const date = document.createElement("p");
    date.className = "art-card-date";
    date.textContent = artwork.objectDate || "";

    info.append(title, artist, date);
    card.append(image, info);
    grid.appendChild(card);
  });

  renderPagination(currentPage, totalPages);
}

function renderPagination(current, totalPages) {
  const pagination = document.getElementById("pagination");
  pagination.innerHTML = "";

  if (totalPages <= 1) return;

  if (current > 1) {
    pagination.appendChild(createPageButton("← Prev", current - 1));
  }

  for (let page = 1; page <= totalPages; page++) {
    const button = createPageButton(page, page);
    if (page === current) button.className = "active-page";
    pagination.appendChild(button);
  }

  if (current < totalPages) {
    pagination.appendChild(createPageButton("Next →", current + 1));
  }
}

function createPageButton(text, page) {
  const button = document.createElement("button");
  button.textContent = text;
  button.addEventListener("click", () => {
    loadPage(page);
    window.scrollTo(0, 0);
  });
  return button;
}

function openLightbox(artwork) {
  document.getElementById("lightbox-img").src = artwork.primaryImage;
  document.getElementById("lightbox-title").textContent = artwork.title || "Untitled";
  document.getElementById("lightbox-artist").textContent = artwork.artistDisplayName ? "Artist: " + artwork.artistDisplayName : "";
  document.getElementById("lightbox-date").textContent = artwork.objectDate ? "Date: " + artwork.objectDate : "";
  document.getElementById("lightbox-medium").textContent = artwork.medium ? "Medium: " + artwork.medium : "";

  const link = document.getElementById("lightbox-link");
  link.href = artwork.objectURL || "#";
  link.style.display = artwork.objectURL ? "inline-block" : "none";

  document.getElementById("lightbox").style.display = "flex";
}

function closeLightbox() {
  document.getElementById("lightbox").style.display = "none";
}
