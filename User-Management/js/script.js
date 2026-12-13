/* User Management Dashboard – Vanilla JS + DummyJSON API
 *
 * How data is loaded:
 *  - Default view (no search / filter / sort): uses the API's own pagination
 *      https://dummyjson.com/users?limit=10&skip=0
 *  - When search / filter / sort is active: all users are fetched once
 *      (limit=0) and processed in the browser, then paginated 10 per page.
 */

const API_URL = "https://dummyjson.com/users";
const PAGE_SIZE = 10;

// ---------- State ----------
const state = {
  page: 1,
  totalPages: 1,
  allUsers: [],      // full list, used for stats / filters / search
  allLoaded: false,
  search: "",
  gender: "",
  age: "",
  department: "",
  sort: "",
};

// ---------- DOM references ----------
const container = document.querySelector("#userContainer");
const statusBox = document.querySelector("#statusBox");
const resultInfo = document.querySelector("#resultInfo");
const searchInput = document.querySelector("#searchInput");
const genderFilter = document.querySelector("#genderFilter");
const ageFilter = document.querySelector("#ageFilter");
const deptFilter = document.querySelector("#deptFilter");
const sortSelect = document.querySelector("#sortSelect");
const resetBtn = document.querySelector("#resetBtn");
const refreshBtn = document.querySelector("#refreshBtn");
const prevBtn = document.querySelector("#prevBtn");
const nextBtn = document.querySelector("#nextBtn");
const pageInfo = document.querySelector("#pageInfo");
const totalCount = document.querySelector("#totalCount");
const genderCounts = document.querySelector("#genderCounts");
const deptCounts = document.querySelector("#deptCounts");
const modal = document.querySelector("#modal");
const modalBody = document.querySelector("#modalBody");

// ---------- API helpers ----------
async function fetchJSON(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Server responded with ${response.status} ${response.statusText}`);
  }
  return await response.json();
}

async function fetchPage(page) {
  const skip = (page - 1) * PAGE_SIZE;
  return fetchJSON(`${API_URL}?limit=${PAGE_SIZE}&skip=${skip}`);
}

async function fetchAllUsers() {
  const data = await fetchJSON(`${API_URL}?limit=0`);
  state.allUsers = data.users;
  state.allLoaded = true;
}

// ---------- Status messages ----------
function showLoading() {
  statusBox.className = "status";
  statusBox.innerHTML = '<div class="spinner"></div><p>Loading users…</p>';
  container.innerHTML = "";
}

function showError(message) {
  statusBox.className = "status error";
  statusBox.innerHTML = "";
  const title = document.createElement("h3");
  title.textContent = "Could not load users";
  const text = document.createElement("p");
  text.textContent = `${message}. Check your internet connection and try again.`;
  const retry = document.createElement("button");
  retry.className = "btn btn-primary";
  retry.type = "button";
  retry.textContent = "Try again";
  retry.addEventListener("click", () => loadUsers());
  statusBox.append(title, text, retry);
  container.innerHTML = "";
  resultInfo.textContent = "";
}

function showEmpty() {
  statusBox.className = "status";
  statusBox.innerHTML = "";
  const title = document.createElement("h3");
  title.textContent = "No users found";
  const text = document.createElement("p");
  text.textContent = "Try a different name or clear the filters.";
  statusBox.append(title, text);
}

function clearStatus() {
  statusBox.className = "status";
  statusBox.innerHTML = "";
}

// ---------- Filtering / sorting (client side) ----------
function isDefaultView() {
  return !state.search && !state.gender && !state.age && !state.department && !state.sort;
}

function getProcessedUsers() {
  let list = [...state.allUsers];

  const q = state.search.trim().toLowerCase();
  if (q) {
    list = list.filter((u) => {
      const first = u.firstName.toLowerCase();
      const last = u.lastName.toLowerCase();
      return first.includes(q) || last.includes(q) || `${first} ${last}`.includes(q);
    });
  }
  if (state.gender) list = list.filter((u) => u.gender === state.gender);
  // "Above 30" = older than 30, "Below 30" = 30 or younger
  if (state.age === "above") list = list.filter((u) => u.age > 30);
  if (state.age === "below") list = list.filter((u) => u.age <= 30);
  if (state.department) list = list.filter((u) => u.company.department === state.department);

  switch (state.sort) {
    case "name-asc":
      list.sort((a, b) => a.firstName.localeCompare(b.firstName));
      break;
    case "name-desc":
      list.sort((a, b) => b.firstName.localeCompare(a.firstName));
      break;
    case "age-asc":
      list.sort((a, b) => a.age - b.age);
      break;
    case "age-desc":
      list.sort((a, b) => b.age - a.age);
      break;
  }
  return list;
}

// ---------- Rendering ----------
function formatAddress(a) {
  return `${a.address}, ${a.city}, ${a.state}, ${a.country}`;
}

function addRow(dl, label, value) {
  const row = document.createElement("div");
  const dt = document.createElement("dt");
  dt.textContent = label;
  const dd = document.createElement("dd");
  dd.textContent = value;
  row.append(dt, dd);
  dl.appendChild(row);
}

function createCard(user) {
  const card = document.createElement("article");
  card.className = "card";

  // header: image + name + tags
  const head = document.createElement("div");
  head.className = "card-head";

  const img = document.createElement("img");
  img.className = "avatar";
  img.src = user.image;
  img.alt = `${user.firstName} ${user.lastName}`;
  img.loading = "lazy";

  const info = document.createElement("div");
  const name = document.createElement("h3");
  name.className = "card-name";
  name.textContent = `${user.firstName} ${user.lastName}`;
  const id = document.createElement("p");
  id.className = "card-id";
  id.textContent = `User ID: ${user.id}`;
  const tags = document.createElement("div");
  tags.className = "tags";
  const genderTag = document.createElement("span");
  genderTag.className = `tag tag-${user.gender}`;
  genderTag.textContent = user.gender === "male" ? "Male" : "Female";
  const ageTag = document.createElement("span");
  ageTag.className = "tag tag-age";
  ageTag.textContent = `${user.age} yrs`;
  tags.append(genderTag, ageTag);
  info.append(name, id, tags);
  head.append(img, info);

  // details list
  const dl = document.createElement("dl");
  dl.className = "details";
  addRow(dl, "First name", user.firstName);
  addRow(dl, "Last name", user.lastName);
  addRow(dl, "Email", user.email);
  addRow(dl, "Phone", user.phone);
  addRow(dl, "Address", formatAddress(user.address));
  addRow(dl, "Company", user.company.name);

  // bonus: view details button
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn btn-outline";
  btn.textContent = "View details";
  btn.addEventListener("click", () => openModal(user));

  card.append(head, dl, btn);
  return card;
}

function renderUsers(users) {
  container.innerHTML = ""; // clear old results first
  users.forEach((user) => container.appendChild(createCard(user)));
}

function updatePagination() {
  pageInfo.textContent = `Page ${state.page} of ${state.totalPages}`;
  prevBtn.disabled = state.page <= 1;
  nextBtn.disabled = state.page >= state.totalPages;
}

// ---------- Summary (total, gender, department) ----------
function makeChip(label, count) {
  const chip = document.createElement("span");
  chip.className = "chip";
  chip.append(`${label} `);
  const b = document.createElement("b");
  b.textContent = count;
  chip.appendChild(b);
  return chip;
}

function countBy(list, getKey) {
  const counts = {};
  list.forEach((item) => {
    const key = getKey(item);
    counts[key] = (counts[key] || 0) + 1;
  });
  return counts;
}

function renderSummary() {
  totalCount.textContent = state.allUsers.length;

  const genders = countBy(state.allUsers, (u) => u.gender);
  genderCounts.innerHTML = "";
  Object.keys(genders).sort().forEach((g) => {
    genderCounts.appendChild(makeChip(g.charAt(0).toUpperCase() + g.slice(1), genders[g]));
  });

  const depts = countBy(state.allUsers, (u) => u.company.department);
  deptCounts.innerHTML = "";
  Object.keys(depts).sort().forEach((d) => deptCounts.appendChild(makeChip(d, depts[d])));
}

function populateDepartments() {
  const current = deptFilter.value;
  const depts = [...new Set(state.allUsers.map((u) => u.company.department))].sort();
  deptFilter.innerHTML = '<option value="">All departments</option>';
  depts.forEach((d) => {
    const option = document.createElement("option");
    option.value = d;
    option.textContent = d;
    deptFilter.appendChild(option);
  });
  deptFilter.value = current;
}

// ---------- Main loader ----------
async function loadUsers() {
  showLoading();
  prevBtn.disabled = true;
  nextBtn.disabled = true;

  try {
    if (isDefaultView()) {
      // Use the API's pagination parameters
      const data = await fetchPage(state.page);
      state.totalPages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
      clearStatus();
      renderUsers(data.users);
      const from = data.skip + 1;
      const to = data.skip + data.users.length;
      resultInfo.textContent = `Showing ${from}–${to} of ${data.total} users`;
    } else {
      // Search / filter / sort need the full list
      if (!state.allLoaded) {
        await fetchAllUsers();
        populateDepartments();
        renderSummary();
      }
      const results = getProcessedUsers();
      state.totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
      if (state.page > state.totalPages) state.page = state.totalPages;

      const start = (state.page - 1) * PAGE_SIZE;
      const pageUsers = results.slice(start, start + PAGE_SIZE);

      container.innerHTML = "";
      if (results.length === 0) {
        showEmpty();
        resultInfo.textContent = "0 users match your search";
      } else {
        clearStatus();
        renderUsers(pageUsers);
        resultInfo.textContent = `Showing ${start + 1}–${start + pageUsers.length} of ${results.length} matching users`;
      }
    }
    updatePagination();
  } catch (error) {
    console.error("Failed to load users:", error);
    showError(error.message || "The API is unavailable");
    pageInfo.textContent = "Page –";
  }
}

// Loads the full list in the background for the summary + department filter
async function loadSummary() {
  try {
    await fetchAllUsers();
    populateDepartments();
    renderSummary();
  } catch (error) {
    console.error("Failed to load summary:", error);
    totalCount.textContent = "–";
  }
}

// ---------- Modal ----------
function openModal(user) {
  modalBody.innerHTML = "";

  const top = document.createElement("div");
  top.className = "modal-top";
  const img = document.createElement("img");
  img.className = "avatar";
  img.src = user.image;
  img.alt = `${user.firstName} ${user.lastName}`;
  const heading = document.createElement("div");
  const title = document.createElement("h2");
  title.id = "modalTitle";
  title.textContent = `${user.firstName} ${user.maidenName ? user.maidenName + " " : ""}${user.lastName}`;
  const sub = document.createElement("p");
  sub.textContent = `@${user.username} · User ID ${user.id}`;
  heading.append(title, sub);
  top.append(img, heading);
  modalBody.appendChild(top);

  const sections = [
    ["Personal", [
      ["Age", user.age],
      ["Gender", user.gender],
      ["Birth date", user.birthDate],
      ["Blood group", user.bloodGroup],
      ["Height / Weight", `${user.height} cm / ${user.weight} kg`],
      ["Eye / Hair colour", `${user.eyeColor} / ${user.hair.color}, ${user.hair.type}`],
    ]],
    ["Contact", [
      ["Email", user.email],
      ["Phone", user.phone],
      ["Address", formatAddress(user.address)],
      ["Postal code", user.address.postalCode],
    ]],
    ["Work", [
      ["Company", user.company.name],
      ["Department", user.company.department],
      ["Job title", user.company.title],
      ["University", user.university],
    ]],
    ["Account", [
      ["Username", user.username],
      ["Role", user.role],
      ["IP address", user.ip],
    ]],
  ];

  sections.forEach(([heading, rows]) => {
    const section = document.createElement("section");
    section.className = "modal-section";
    const h3 = document.createElement("h3");
    h3.textContent = heading;
    const dl = document.createElement("dl");
    dl.className = "details";
    rows.forEach(([label, value]) => addRow(dl, label, value ?? "—"));
    section.append(h3, dl);
    modalBody.appendChild(section);
  });

  modal.hidden = false;
  document.body.style.overflow = "hidden";
  modal.querySelector(".modal-close").focus();
}

function closeModal() {
  modal.hidden = true;
  document.body.style.overflow = "";
}

// ---------- Events ----------
function applyControls() {
  state.page = 1;
  loadUsers();
}

let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = searchInput.value;
    applyControls();
  }, 300);
});

genderFilter.addEventListener("change", () => { state.gender = genderFilter.value; applyControls(); });
ageFilter.addEventListener("change", () => { state.age = ageFilter.value; applyControls(); });
deptFilter.addEventListener("change", () => { state.department = deptFilter.value; applyControls(); });
sortSelect.addEventListener("change", () => { state.sort = sortSelect.value; applyControls(); });

resetBtn.addEventListener("click", () => {
  searchInput.value = "";
  genderFilter.value = "";
  ageFilter.value = "";
  deptFilter.value = "";
  sortSelect.value = "";
  state.search = state.gender = state.age = state.department = state.sort = "";
  applyControls();
});

prevBtn.addEventListener("click", () => {
  if (state.page > 1) { state.page--; loadUsers(); window.scrollTo({ top: 0, behavior: "smooth" }); }
});
nextBtn.addEventListener("click", () => {
  if (state.page < state.totalPages) { state.page++; loadUsers(); window.scrollTo({ top: 0, behavior: "smooth" }); }
});

refreshBtn.addEventListener("click", async () => {
  refreshBtn.disabled = true;
  refreshBtn.textContent = "Refreshing…";
  state.allLoaded = false;
  state.allUsers = [];
  await Promise.all([loadUsers(), loadSummary()]);
  refreshBtn.disabled = false;
  refreshBtn.textContent = "Refresh data";
});

modal.addEventListener("click", (e) => { if (e.target.hasAttribute("data-close")) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) closeModal(); });

// ---------- Start ----------
loadUsers();
loadSummary();
