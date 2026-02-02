let currentPage = 1;
let totalPages = 0;
let currentQuery = "";
const limit = 20;

/* ================= SPINNER ================= */

function spinner(show) {
  $("#spinner").toggleClass("hidden", !show);
}

/* ================= MOVIE LIST ================= */

function getMovies(page = 1, query = "") {
  spinner(true);

  $.ajax({
    url: "https://yts.bz/api/v2/list_movies.json",
    data: { limit, page, query_term: query },
    success(res) {
      const movies = res.data.movies || [];
      totalPages = Math.ceil((res.data.movie_count || 0) / limit);
      showMovies(movies);
      renderPagination();
    },
    complete() {
      spinner(false);
    },
  });
}

function showMovies(movies) {
  const container = $(".movie-container").empty();

  movies.forEach((movie) => {
    const card = $(`
      <div class="bg-gray-800 rounded-lg overflow-hidden hover:scale-105 transition">
        <div class="group relative">
          <img src="${movie.medium_cover_image}" class="w-full h-[320px] object-cover">
          <div class="p-2">
            <h5 class="text-lg text-yellow-500">${movie.title}</h5>
          </div>
          <div class="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center">
            <div class="text-yellow-500 text-xl font-bold">⭐</div>
            <div class="text-yellow-500 text-xl font-bold">${movie.rating}/10</div>
            <p class="text-yellow-500">${movie.genres?.[0] || "N/A"}</p>
            <button 
              class="view-details bg-yellow-600 px-6 py-2 rounded mt-3"
              data-id="${movie.id}">
              View Details
            </button>
          </div>
        </div>
      </div>
    `);

    container.append(card);
  });
}

/* ================= EVENT DELEGATION (IMPORTANT FIX) ================= */

$(document).on("click", ".view-details", function () {
  const id = $(this).data("id");
  location.href = `view.html?id=${id}`;
});

/* ================= PAGINATION ================= */

function renderPagination() {
  const pagination = $("#pagination").empty();
  if (totalPages <= 1) return;

  const group = Math.floor((currentPage - 1) / 10);
  const start = group * 10 + 1;
  const end = Math.min(start + 9, totalPages);

  pagination.append(createBtn("First", currentPage === 1, () => {
    currentPage = 1;
    getMovies(currentPage, currentQuery);
  }));

  pagination.append(createBtn("Prev", currentPage === 1, () => {
    currentPage--;
    getMovies(currentPage, currentQuery);
  }));

  for (let i = start; i <= end; i++) {
    pagination.append(
      $("<button>")
        .text(i)
        .addClass(
          `px-3 py-1 rounded ${
            i === currentPage
              ? "bg-yellow-500 text-black"
              : "bg-gray-700 text-white"
          }`
        )
        .on("click", () => {
          currentPage = i;
          getMovies(currentPage, currentQuery);
        })
    );
  }

  pagination.append(createBtn("Next", currentPage === totalPages, () => {
    currentPage++;
    getMovies(currentPage, currentQuery);
  }));

  pagination.append(createBtn("Last", currentPage === totalPages, () => {
    currentPage = totalPages;
    getMovies(currentPage, currentQuery);
  }));
}

function createBtn(text, disabled, action) {
  return $("<button>")
    .text(text)
    .prop("disabled", disabled)
    .addClass("px-3 py-1 rounded bg-gray-700 text-white disabled:opacity-40")
    .on("click", action);
}

/* ================= SEARCH ================= */

$("#searchBtn").on("click", () => {
  currentQuery = $("#searchInput").val().trim();
  currentPage = 1;
  getMovies(currentPage, currentQuery);
});

/* ================= DETAILS PAGE ================= */

const params = new URLSearchParams(window.location.search);
const movieId = params.get("id");

if ($(".movie-container").length) {
  getMovies();
}

if (movieId) {
  spinner(true);

  $.ajax({
    url: "https://yts.bz/api/v2/movie_details.json",
    data: { movie_id: movieId },
    success(res) {
      const m = res.data.movie;

      $("#poster").attr("src", m.large_cover_image);
      $("#title").text(m.title);
      $("#year").text(m.year);
      $("#genre").text(m.genres?.join(", ") || "N/A");
      $("#rating").text(m.rating);
      $("#likes").text(m.like_count ? `${m.like_count} likes` : "");
      $("#summary").text(m.description_full);

      $("#tags").empty();
      m.genres?.forEach((g) =>
        $("#tags").append(`<span class="border px-3 py-1 rounded">${g}</span>`)
      );

      loadSimilar(m.id);
    },
    complete() {
      spinner(false);
    },
  });
}

function loadSimilar(id) {
  $.ajax({
    url: "https://yts.bz/api/v2/movie_suggestions.json",
    data: { movie_id: id },
    success(res) {
      $("#similarMovies").empty();
      res.data.movies.slice(0, 4).forEach((m) => {
        $("#similarMovies").append(`
          <img src="${m.medium_cover_image}"
               class="rounded cursor-pointer"
               onclick="location.href='view.html?id=${m.id}'">
        `);
      });
    },
  });
}

/* ================= FILTERS ================= */

function fetchMovies() {
  const params = {
    query_term: $("#query").val(),
    quality: $("#quality").val(),
    genre: $("#genre").val(),
    minimum_rating: $("#rating").val(),
    year: $("#year").val(),
    order_by: $("#orderBy").val(),
    limit,
  };

  Object.keys(params).forEach((k) => {
    if (!params[k] || params[k] === "all" || params[k] === "0") {
      delete params[k];
    }
  });

  $("#results").html(
    '<p class="col-span-full text-yellow-500 text-center">Loading...</p>'
  );

  $.getJSON("https://yts.bz/api/v2/list_movies.json", params, (res) => {
    const movies = res.data.movies || [];
    $("#results").empty();

    if (!movies.length) {
      $("#results").html(
        '<p class="col-span-full text-center">No results found</p>'
      );
      return;
    }

    movies.forEach((m) => {
      $("#results").append(`
        <div class="group relative bg-gray-800 rounded-lg overflow-hidden shadow">
          <img src="${m.medium_cover_image}" class="w-full h-72 object-cover">
          <div class="p-4">
            <h3 class="font-bold text-yellow-500 text-lg">${m.title}</h3>
          </div>
          <div class="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center">
            <div class="text-yellow-500 text-xl font-bold">⭐</div>
            <div class="text-yellow-500 text-xl font-bold">${m.rating}/10</div>
            <p class="text-yellow-500">${m.genres?.[0] || "N/A"}</p>
            <button 
              class="view-details bg-yellow-600 px-6 py-2 rounded mt-3"
              data-id="${m.id}">
              View Details
            </button>
          </div>
        </div>
      `);
    });
  });
}

$(".filter").on("change", fetchMovies);

/* ================= select2 ================= */

$(document).ready(function () {
  $(".js-example-basic-single").select2({
    selectionCssClass: "bg-gray-700 text-black", 
    dropdownCssClass: "bg-gray-700 text-black"  
  }).on("select2:select", fetchMovies); 
});


