
var API_KEY = "070cedd690dcaab26a38c30f88ea6e74";
var BASE    = "https://api.openweathermap.org/data/2.5";

// ── 1. THEME TOGGLE (dark / light) ──────────────────────────
var isDark = localStorage.getItem("theme") === "dark";

function applyTheme() {
  if (isDark) {
    document.body.classList.add("dark");
    document.getElementById("themeIcon").setAttribute("data-lucide", "moon");
  } else {
    document.body.classList.remove("dark");
    document.getElementById("themeIcon").setAttribute("data-lucide", "sun");
  }
  lucide.createIcons(); // redraw icons
}

document.getElementById("themeToggle").onclick = function () {
  isDark = !isDark;
  localStorage.setItem("theme", isDark ? "dark" : "light");
  applyTheme();
};

// ── 2. SEARCH HISTORY (localStorage) ────────────────────────
function getHistory() {
  return JSON.parse(localStorage.getItem("history") || "[]");
}

function saveToHistory(city) {
  var list = getHistory().filter(function (c) { return c !== city; });
  list.unshift(city);                          // add at the top
  if (list.length > 6) list = list.slice(0, 6); // keep only 6
  localStorage.setItem("history", JSON.stringify(list));
  showHistory();
}

function showHistory() {
  var list    = getHistory();
  var section = document.getElementById("historySection");
  var chips   = document.getElementById("historyChips");
  if (list.length === 0) { section.classList.remove("visible"); return; }
  section.classList.add("visible");
  chips.innerHTML = "";
  list.forEach(function (city) {
    var btn = document.createElement("button");
    btn.className   = "chip";
    btn.textContent = city;
    btn.onclick = function () { getWeather(city); };
    chips.appendChild(btn);
  });
}

document.getElementById("clearBtn").onclick = function () {
  localStorage.removeItem("history");
  showHistory();
};

// ── 3. SHOW / HIDE PANELS ────────────────────────────────────
function showLoading() {
  document.getElementById("loadingContainer").classList.add("visible");
  document.getElementById("errorCard").classList.remove("visible");
  document.getElementById("weatherSection").classList.remove("visible");
}
function showError(msg) {
  document.getElementById("loadingContainer").classList.remove("visible");
  document.getElementById("errorCard").classList.add("visible");
  document.getElementById("errorMsg").textContent = msg;
}
function showWeather() {
  document.getElementById("loadingContainer").classList.remove("visible");
  document.getElementById("weatherSection").classList.add("visible");
}

// ── 4. FETCH WEATHER FROM API ────────────────────────────────
function getWeather(city) {
  if (!city) return;
  showLoading();
  document.getElementById("cityInput").value = city;

  fetch(BASE + "/weather?q=" + city + "&appid=" + API_KEY + "&units=metric")
    .then(function (res) {
      if (res.status === 404) throw new Error("City not found. Try another name.");
      if (res.status === 401) throw new Error("Invalid API key.");
      return res.json();
    })
    .then(function (w) {
      // Also fetch AQI using the city's lat/lon
      fetch(BASE + "/air_pollution?lat=" + w.coord.lat + "&lon=" + w.coord.lon + "&appid=" + API_KEY)
        .then(function (r) { return r.json(); })
        .then(function (aqi) { fillUI(w, aqi); saveToHistory(w.name); showWeather(); });
    })
    .catch(function (err) { showError(err.message); });
}

// ── 5. FILL THE UI WITH DATA ─────────────────────────────────
function fillUI(w, aqiData) {
  // Main card
  document.getElementById("cityName").textContent     = w.name;
  document.getElementById("countryBadge").textContent = w.sys.country;
  document.getElementById("conditionText").textContent = w.weather[0].description;
  document.getElementById("tempValue").textContent    = Math.round(w.main.temp);
  document.getElementById("feelsLike").textContent    = Math.round(w.main.feels_like);
  document.getElementById("weatherIcon").src = "https://openweathermap.org/img/wn/" + w.weather[0].icon + "@4x.png";
  document.getElementById("dateTime").textContent     = new Date().toDateString();

  // Humidity + animated bar
  document.getElementById("humidityVal").textContent = w.main.humidity;
  setTimeout(function () { document.getElementById("humidityBar").style.width = w.main.humidity + "%"; }, 100);

  // Wind
  document.getElementById("windVal").textContent = Math.round(w.wind.speed * 3.6);
  document.getElementById("compassNeedle").style.transform = "rotate(" + (w.wind.deg || 0) + "deg)";

  // Visibility & Pressure
  document.getElementById("visVal").textContent   = (w.visibility / 1000).toFixed(1);
  document.getElementById("pressVal").textContent = w.main.pressure;

  // Sunrise / Sunset
  var sr = new Date(w.sys.sunrise * 1000);
  var ss = new Date(w.sys.sunset  * 1000);
  document.getElementById("sunriseVal").textContent = sr.getHours() + ":" + String(sr.getMinutes()).padStart(2, "0");
  document.getElementById("sunsetVal").textContent  = ss.getHours() + ":" + String(ss.getMinutes()).padStart(2, "0");

  // AQI
  var aqiLabels = ["", "Good", "Fair", "Moderate", "Poor", "Very Poor"];
  var aqiColors = ["", "#6abd6a", "#a0d060", "#f0c040", "#f08030", "#d04040"];
  var aqiIndex  = aqiData.list[0].main.aqi;
  document.getElementById("aqiVal").textContent   = aqiIndex;
  document.getElementById("aqiBadge").textContent = aqiLabels[aqiIndex];
  document.getElementById("aqiBadge").style.color = aqiColors[aqiIndex];
  document.querySelectorAll("#aqiDots .dot").forEach(function (dot, i) {
    dot.style.background = i < aqiIndex ? aqiColors[aqiIndex] : "rgba(0,0,0,0.08)";
  });
}

// ── 6. SEARCH BUTTON & ENTER KEY ────────────────────────────
document.getElementById("searchBtn").onclick = function () {
  getWeather(document.getElementById("cityInput").value.trim());
};
document.getElementById("cityInput").onkeydown = function (e) {
  if (e.key === "Enter") getWeather(this.value.trim());
};

// ── 7. START THE APP ─────────────────────────────────────────
applyTheme();
showHistory();
lucide.createIcons();
getWeather("New Delhi"); // default city on load