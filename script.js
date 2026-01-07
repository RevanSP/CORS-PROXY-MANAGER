lucide.createIcons();
const API_BASE = "https://cors-proxy-manager-backend.revanspstudy28.workers.dev/api",
  PIN_API = `${API_BASE}/validate-pin`;
let allDomains = [],
  filteredDomains = [],
  currentPage = 1,
  itemsPerPage = 5,
  selectedDomainId = null,
  isPinValid = !1;

const debounce = (f, d) => {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => f(...a), d);
  };
};

const validatePin = async () => {
  const pin = document.getElementById("pinInput").value.trim(),
    btn = document.getElementById("submitBtn");
  if (pin.length !== 4) return (btn.disabled = !0), (isPinValid = !1);
  try {
    const r = await fetch(PIN_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    const j = await r.json();
    btn.disabled = !j.success;
    isPinValid = j.success;
  } catch (e) {
    console.error("PIN validation error:", e);
    btn.disabled = !0;
    isPinValid = !1;
  }
};
document
  .getElementById("pinInput")
  .addEventListener("input", debounce(validatePin, 500));

const validatePinInput = async (id, btnId) => {
  const pin = document.getElementById(id).value.trim(),
    btn = document.getElementById(btnId);
  if (pin.length !== 4) return (btn.disabled = !0);
  try {
    const r = await fetch(PIN_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    const j = await r.json();
    btn.disabled = !j.success;
  } catch (e) {
    console.error("PIN validation error:", e);
    btn.disabled = !0;
  }
};
document.getElementById("updatePinInput").addEventListener(
  "input",
  debounce(() => validatePinInput("updatePinInput", "updateBtn"), 500)
);
document.getElementById("deletePinInput").addEventListener(
  "input",
  debounce(() => validatePinInput("deletePinInput", "deleteBtn"), 500)
);

const loadDomains = async () => {
  const load = document.getElementById("loadingIndicator"),
    body = document.getElementById("domainTableBody"),
    empty = document.getElementById("emptyState");
  try {
    body
      .querySelectorAll("tr:not(#loadingIndicator)")
      .forEach((tr) => tr.remove());
    empty.classList.add("hidden");
    load.classList.remove("hidden");
    const r = await fetch(`${API_BASE}/allowed`),
      j = await r.json();
    allDomains = j.allowed || [];
    filteredDomains = [...allDomains];
    renderPage();
  } catch (e) {
    console.error("Error loading domains:", e);
    showToast("Failed to load domains. Check console for details.", "error");
  } finally {
    load.classList.add("hidden");
  }
};

function renderPage() {
  const table = document.querySelector("table"),
    body = document.getElementById("domainTableBody"),
    empty = document.getElementById("emptyState"),
    pageInfo = document.getElementById("pageInfo"),
    load = document.getElementById("loadingIndicator");
  body
    .querySelectorAll("tr:not(#loadingIndicator)")
    .forEach((tr) => tr.remove());
  if (!filteredDomains.length) {
    empty.classList.remove("hidden");
    table?.classList.add("hidden");
    pageInfo && (pageInfo.textContent = "Page 0");
    return;
  }
  empty.classList.add("hidden");
  table?.classList.remove("hidden");
  const totalPages = Math.ceil(filteredDomains.length / itemsPerPage),
    start = (currentPage - 1) * itemsPerPage,
    end = start + itemsPerPage;
  filteredDomains.slice(start, end).forEach((item) => {
    const tr = document.createElement("tr");
    tr.className =
      "transition-colors duration-300 ease-in-out hover:bg-cyan-100";
    const d = item.domain.replace(/^https?:\/\//, "").replace(/\/$/, "");
    tr.innerHTML = `<td class="truncate max-w-xs">${d}</td>
    <td><div class="join rounded-md">
      <button onclick="openUpdateModal('${item.id}','${item.domain}')" class="btn join-item btn-sm bg-cyan-200 text-cyan-600 btn-square border-2 border-cyan-800 hover:bg-cyan-300">
      <i data-lucide='pen' class='w-4'></i></button>
      <button onclick="openDeleteModal('${item.id}')" class="btn join-item btn-sm bg-cyan-200 text-cyan-600 btn-square border-2 border-cyan-800 hover:bg-cyan-300">
      <i data-lucide='trash' class='w-4'></i></button></div></td>`;
    body.insertBefore(tr, load);
  });
  pageInfo && (pageInfo.textContent = `Page ${currentPage} of ${totalPages}`);
  const p = document.getElementById("prevBtn"),
    n = document.getElementById("nextBtn");
  if (p && n) {
    p.disabled = currentPage === 1;
    n.disabled = currentPage === totalPages;
  }
  lucide.createIcons();
}

const changePage = (d) => {
  const t = Math.ceil(filteredDomains.length / itemsPerPage),
    n = currentPage + d;
  if (n >= 1 && n <= t) {
    currentPage = n;
    renderPage();
  }
};

const handleSearch = (e) => {
  const q = e.target.value.trim().toLowerCase();
  filteredDomains = q
    ? allDomains.filter((i) => i.domain.toLowerCase().includes(q))
    : [...allDomains];
  currentPage = 1;
  renderPage();
};
document
  .getElementById("searchInput")
  .addEventListener("input", debounce(handleSearch, 300));

const addDomain = async () => {
  const u = document.getElementById("urlInput"),
    p = document.getElementById("pinInput"),
    d = u.value.trim();
  if (!d) return showToast("Please enter a domain!");
  if (!isPinValid) return showToast("Please enter a valid PIN!");
  try {
    const r = await fetch(`${API_BASE}/allowed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: d }),
    });
    if (!r.ok) throw new Error("Failed to add domain");
    u.value = p.value = "";
    document.getElementById("submitBtn").disabled = !0;
    const b = document.getElementById("submitBtn");
    b.classList.remove("bg-green-500", "text-white");
    b.classList.add("bg-cyan-200", "text-cyan-600");
    isPinValid = !1;
    await loadDomains();
    showToast("Domain added successfully!");
  } catch (e) {
    console.error("Error adding domain:", e);
    showToast("Failed to add domain. Check console for details.");
  }
};

const openUpdateModal = (id, d) => {
  selectedDomainId = id;
  document.getElementById("updateUrlInput").value = d;
  document.getElementById("update").showModal();
};
const updateDomain = async () => {
  const d = document.getElementById("updateUrlInput").value.trim();
  if (!d) return showToast("Please enter a domain!");
  try {
    await fetch(`${API_BASE}/allowed/${selectedDomainId}`, {
      method: "DELETE",
    });
    await fetch(`${API_BASE}/allowed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: d }),
    });
    document.getElementById("update").close();
    await loadDomains();
    showToast("Domain updated successfully!");
  } catch (e) {
    console.error("Error updating domain:", e);
    showToast("Failed to update domain. Check console for details.");
  }
};
const openDeleteModal = (id) => {
  selectedDomainId = id;
  document.getElementById("delete_confirm").showModal();
};
const confirmDelete = async () => {
  try {
    const r = await fetch(`${API_BASE}/allowed/${selectedDomainId}`, {
      method: "DELETE",
    });
    if (!r.ok) throw new Error("Failed to delete domain");
    document.getElementById("delete_confirm").close();
    const t = Math.ceil((filteredDomains.length - 1) / itemsPerPage);
    if (currentPage > t && currentPage > 1) currentPage--;
    await loadDomains();
    showToast("Domain deleted successfully!");
  } catch (e) {
    console.error("Error deleting domain:", e);
    showToast("Failed to delete domain. Check console for details.");
  }
};

const showToast = (m, t = "info") => {
  const toast = document.getElementById("toast"),
    a = document.getElementById("toastAlert"),
    msg = document.getElementById("toastMessage");
  msg.textContent = m;
  a.className = `alert border-2 border-black rounded-xs shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] bg-cyan-400 text-black`;
  toast.classList.remove("opacity-0", "pointer-events-none");
  toast.classList.add("opacity-100");
  setTimeout(() => {
    toast.classList.remove("opacity-100");
    toast.classList.add("opacity-0", "pointer-events-none");
  }, 3e3);
};

loadDomains();