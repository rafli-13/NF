// ====================
// NUEFINANCE v11.3 - ENGINE UPDATED WITH REAL-TIME MASKING & BRANDING
// ====================
/* global Chart */

let transactions = JSON.parse(localStorage.getItem("nf_transactions")) || [];
let categories = JSON.parse(localStorage.getItem("nf_categories")) || ["Makan", "Bensin", "Transportasi", "Listrik", "Internet", "Hiburan", "Tabungan", "Investasi", "Lainnya"];
let chart;
let trendChartInstance;
let targetCelebrated = false;
let isBlurred = localStorage.getItem("nf_is_blurred") === "true";
let confirmCallback = null;

window.onload = () => {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js")
      .then(() => console.log("⚙️ PWA Active v3."))
      .catch(err => console.log("⚠️ SW Error:", err));
  }

  let storedName = localStorage.getItem("nf_user_name") || "User";
  document.getElementById("welcomeName").innerText = storedName;

  loadInputsFromStorage();
  renderCategoryDropdowns();
  renderModalCategoryList();

  document.getElementById("date").value = new Date().toISOString().split('T')[0];

  setTimeout(() => {
    document.getElementById("splash-screen").style.display = "none";
    showPinScreen();
  }, 1200);
  
  setupMasking("initCash");
  setupMasking("initBank");
  setupMasking("initEWallet");
  setupMasking("target");
  
  // Fitur Titik Otomatis Real-time Saat Mengetik Nominal
  setupRealTimeAmountMasking();

  const yesBtn = document.getElementById("btnConfirmYes");
  if (yesBtn) {
    yesBtn.addEventListener("click", () => {
      if (confirmCallback) confirmCallback();
      closeCustomConfirm();
    });
  }
};

function showToast(message) {
  const toast = document.getElementById("customToast");
  toast.innerText = message;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("show"), 50);
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.classList.add("hidden"), 400);
  }, 2500);
}

function openCustomConfirm(title, message, onYesClick, yesButtonText = "Ya, Hapus", yesButtonBg = "#e74c3c") {
  document.getElementById("confirmTitle").innerText = title;
  document.getElementById("confirmMessage").innerText = message;
  const yesBtn = document.getElementById("btnConfirmYes");
  yesBtn.innerText = yesButtonText;
  yesBtn.style.background = yesButtonBg;
  confirmCallback = onYesClick;
  document.getElementById("confirmModal").classList.remove("hidden");
}

function closeCustomConfirm() {
  document.getElementById("confirmModal").classList.add("hidden");
  confirmCallback = null;
}

function setupMasking(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener("input", function() {
    let val = this.value.replace(/\D/g, "");
    this.value = val ? parseInt(val).toLocaleString("id-ID") : "";
  });
}

// LOGIKA TITIK OTOMATIS SAAT DIKETIK
function setupRealTimeAmountMasking() {
  const amountEl = document.getElementById("amount");
  if (!amountEl) return;

  // 1. Langsung memberikan titik pemisah ribuan secara real-time saat diketik jika angka biasa
  amountEl.addEventListener("input", function() {
    let raw = this.value.replace(/\./g, ""); 
    if (/^\d+$/.test(raw)) {
      this.value = parseInt(raw).toLocaleString("id-ID");
    }
  });

  // 2. Jika diinput rumus matematika (misal: 50000+25000), akan dikalkulasi otomatis saat klik di luar kolom
  amountEl.addEventListener("blur", function() {
    let raw = this.value.trim();
    if (!raw) return;
    if (/^[0-9\+\-\*\/\(\)\. ]+$/.test(raw)) {
      try {
        let cleanExpr = raw.replace(/\./g, ""); 
        let result = Function('"use strict"; return (' + cleanExpr + ')')();
        if (!isNaN(result) && isFinite(result) && result >= 0) {
          this.value = Math.round(result).toLocaleString("id-ID");
        }
      } catch (e) {}
    }
  });
}

function parseNumber(str) {
  if(!str) return 0;
  let cleanStr = str.toString().replace(/\./g, "").trim();
  if (/^[0-9\+\-\*\/\(\) ]+$/.test(cleanStr)) {
    try { return Math.round(Function('"use strict"; return (' + cleanStr + ')')()) || 0; } catch(e) { return 0; }
  }
  return parseInt(cleanStr) || 0;
}

function renderCategoryDropdowns() {
  const catSel = document.getElementById("category");
  const filterSel = document.getElementById("filterCategory");
  if(catSel) {
    catSel.innerHTML = categories.map(c => `<option value="${c}">${c}</option>`).join("");
  }
  if(filterSel) {
    filterSel.innerHTML = `<option value="all">Semua Kategori</option>` + 
      categories.map(c => `<option value="${c}">${c}</option>`).join("") + 
      `<option value="Transfer Internal">Transfer Internal</option>` +
      `<option value="Utang">Utang</option>` +
      `<option value="Piutang">Piutang</option>`;
  }
}

function renderModalCategoryList() {
  const container = document.getElementById("modalCategoryContainer");
  if(!container) return;
  container.innerHTML = categories.map((c, i) => `
    <div class="tag-category">${c} <span onclick="deleteCategory(${i})">×</span></div>
  `).join("");
}

function addNewCategoryFromModal() {
  const input = document.getElementById("newCategoryInput");
  const val = input.value.trim();
  if(!val) return;
  if(categories.includes(val) || ["Transfer Internal", "Utang", "Piutang"].includes(val)) {
    showToast("⚠️ Kategori sudah terdaftar!");
    return;
  }
  categories.push(val);
  localStorage.setItem("nf_categories", JSON.stringify(categories));
  input.value = "";
  renderModalCategoryList();
  renderCategoryDropdowns();
  showToast("🏷️ Kategori baru ditambahkan!");
}

function deleteCategory(index) {
  if(categories.length <= 1) {
    showToast("⚠️ Minimal harus menyisakan 1 kategori!");
    return;
  }
  categories.splice(index, 1);
  localStorage.setItem("nf_categories", JSON.stringify(categories));
  renderModalCategoryList();
  renderCategoryDropdowns();
  updateUI();
}

function showPinScreen(){
  document.getElementById("pin-screen").classList.remove("hidden");
  if(localStorage.getItem("nf_pin")){
    document.getElementById("createPinBtn").style.display = "none";
  }
}

function toggleRegisterModal(show) {
  const modal = document.getElementById("registerModal");
  if(show) {
    document.getElementById("regNameInput").value = "";
    document.getElementById("regPinInput").value = "";
    modal.classList.remove("hidden");
  } else {
    modal.classList.add("hidden");
  }
}

function executeCreateAccount() {
  let name = document.getElementById("regNameInput").value.trim();
  let pin = document.getElementById("regPinInput").value.trim();
  if(!name) { showToast("⚠️ Nama tidak boleh kosong!"); return; }
  if(!pin || pin.length !== 4 || isNaN(pin)){ showToast("⚠️ PIN harus 4 angka!"); return; }
  
  localStorage.setItem("nf_user_name", name);
  localStorage.setItem("nf_pin", pin);
  toggleRegisterModal(false);
  showToast("✅ Akun & PIN Berhasil dibuat!");
  setTimeout(() => { location.reload(); }, 800);
}

function checkPin(){
  let pin = document.getElementById("pinInput").value;
  if(pin === localStorage.getItem("nf_pin")){
    document.getElementById("pin-screen").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");
    applyBlurUI();
    updateUI();
  } else {
    showToast("❌ PIN Anda Salah!");
  }
}

function toggleSettingsModal() {
  loadInputsFromStorage();
  renderModalCategoryList();
  document.getElementById("settingsModal").classList.toggle("hidden");
}

function loadInputsFromStorage() {
  document.getElementById("userName").value = localStorage.getItem("nf_user_name") || "";
  document.getElementById("initCash").value = localStorage.getItem("nf_init_cash") || "0";
  document.getElementById("initBank").value = localStorage.getItem("nf_init_bank") || "0";
  document.getElementById("initEWallet").value = localStorage.getItem("nf_init_ewallet") || "0";
  document.getElementById("target").value = localStorage.getItem("nf_target") || "1.000.000";
}

function saveSettingsFromModal() {
  localStorage.setItem("nf_user_name", document.getElementById("userName").value);
  localStorage.setItem("nf_init_cash", document.getElementById("initCash").value);
  localStorage.setItem("nf_init_bank", document.getElementById("initBank").value);
  localStorage.setItem("nf_init_ewallet", document.getElementById("initEWallet").value);
  localStorage.setItem("nf_target", document.getElementById("target").value);
  updateUI();
  toggleSettingsModal();
  showToast("⚙️ Konfigurasi Saldo Disimpan!");
}

function toggleBlurBalance() {
  isBlurred = !isBlurred;
  localStorage.setItem("nf_is_blurred", isBlurred);
  applyBlurUI();
}

function applyBlurUI() {
  const targetFields = [
    document.getElementById("balance"),
    document.getElementById("wCash"),
    document.getElementById("wBank"),
    document.getElementById("wEWallet")
  ];
  const btn = document.getElementById("blindBtn");
  targetFields.forEach(field => {
    if (field) {
      if (isBlurred) field.classList.add("blur-active");
      else field.classList.remove("blur-active");
    }
  });
  if(btn) btn.innerText = isBlurred ? "🙈" : "👁️";
}

function handleTransactionTypeChange() {
  const type = document.getElementById("type").value;
  const transferTargetArea = document.getElementById("transferTargetArea");
  const categoryArea = document.getElementById("categoryArea");
  const walletLabel = document.getElementById("walletLabel");

  if (type === "transfer") {
    transferTargetArea.classList.remove("hidden");
    categoryArea.classList.add("hidden");
    walletLabel.innerText = "Dari Dompet Asal:";
  } else if (type === "utang" || type === "piutang") {
    transferTargetArea.classList.add("hidden");
    categoryArea.classList.add("hidden");
    walletLabel.innerText = "Gunakan Dompet:";
  } else {
    transferTargetArea.classList.add("hidden");
    categoryArea.classList.remove("hidden");
    walletLabel.innerText = "Dari Dompet / Akun:";
  }
}

function getCurrentWalletBalance(walletKey) {
  let balance = parseNumber(localStorage.getItem("nf_init_" + walletKey) || "0");
  transactions.forEach(t => {
    if (t.type === "transfer") {
      if (t.wallet === walletKey) balance -= t.amount;
      if (t.walletTarget === walletKey) balance += t.amount;
    } else if (t.type === "utang") {
      if (t.wallet === walletKey) balance += t.amount;
    } else if (t.type === "piutang") {
      if (t.wallet === walletKey) balance -= t.amount;
    } else {
      if (t.wallet === walletKey) {
        if (t.type === "income") balance += t.amount;
        else balance -= t.amount;
      }
    }
  });
  return balance;
}

function addTransaction(){
  let type = document.getElementById("type").value;
  let wallet = document.getElementById("wallet").value;
  let amount = parseNumber(document.getElementById("amount").value);
  let date = document.getElementById("date").value;
  let note = document.getElementById("note").value;
  let walletTarget = document.getElementById("walletTarget").value;
  let category = document.getElementById("category").value;

  if(!amount){ showToast("⚠️ Isi nominal dahulu!"); return; }

  if (type === "expense" || type === "transfer" || type === "piutang") {
    let sisaSaldo = getCurrentWalletBalance(wallet);
    if (amount > sisaSaldo) {
      let labelDompet = wallet === "cash" ? "Tunai" : wallet === "bank" ? "Bank" : "E-Wallet";
      showToast(`⚠️ Saldo ${labelDompet} tidak cukup (Sisa: Rp ${sisaSaldo.toLocaleString("id-ID")})`);
      return;
    }
  }

  if (type === "transfer" && wallet === walletTarget) {
    showToast("⚠️ Dompet asal dan tujuan tidak boleh sama!");
    return;
  }

  if (type === "transfer") category = "Transfer Internal";
  if (type === "utang") category = "Utang";
  if (type === "piutang") category = "Piutang";

  transactions.push({ id: Date.now(), type, wallet, walletTarget, category, amount, date, note });
  saveData();
  updateUI();
  
  document.getElementById("amount").value = "";
  document.getElementById("note").value = "";
  document.getElementById("date").value = new Date().toISOString().split('T')[0];
  showToast("✅ Transaksi Berhasil Disimpan!");
}

function deleteTransaction(id){
  openCustomConfirm(
    "🗑️ Hapus Transaksi", 
    "Apakah Anda yakin ingin menghapus log transaksi ini? Saldo berjalan akan otomatis disesuaikan.",
    () => {
      transactions = transactions.filter(t => t.id !== id);
      saveData();
      updateUI();
      showToast("🗑️ Log transaksi dihapus");
    }
  );
}

function resetAllData() {
  openCustomConfirm(
    "⚠️ Reset Total Aplikasi", 
    "Seluruh data keuangan, riwayat mutasi, kategori, dan PIN Anda akan DIHAPUS TOTAL secara permanen. Lanjutkan?",
    () => { localStorage.clear(); location.reload(); },
    "Ya, Reset Semua",
    "#e74c3c"
  );
}

function saveData(){ localStorage.setItem("nf_transactions", JSON.stringify(transactions)); }
function rupiah(n){ return "Rp " + n.toLocaleString("id-ID"); }

function updateUI(){
  let initCash = parseNumber(localStorage.getItem("nf_init_cash") || "0");
  let initBank = parseNumber(localStorage.getItem("nf_init_bank") || "0");
  let initEWallet = parseNumber(localStorage.getItem("nf_init_ewallet") || "0");
  let target = parseNumber(localStorage.getItem("nf_target") || "1.000.000");
  let name = localStorage.getItem("nf_user_name") || "User";

  let walletBalances = { cash: initCash, bank: initBank, ewallet: initEWallet };
  let totalIncome = 0; let totalExpense = 0; 
  let totalUtang = 0; let totalPiutang = 0;
  let chartCategories = {};
  let monthlyTrendData = { "01":0, "02":0, "03":0, "04":0, "05":0, "06":0, "07":0, "08":0, "09":0, "10":0, "11":0, "12":0 };

  let filterCategory = document.getElementById("filterCategory").value;
  let filterMonth = document.getElementById("filterMonth").value;

  transactions.forEach(t => {
    let tMonth = t.date ? t.date.split("-")[1] : "";
    
    if (t.type === "transfer") {
      walletBalances[t.wallet] -= t.amount;
      walletBalances[t.walletTarget] += t.amount;
    } else if (t.type === "utang") {
      totalUtang += t.amount;
      walletBalances[t.wallet] += t.amount;
    } else if (t.type === "piutang") {
      totalPiutang += t.amount;
      walletBalances[t.wallet] -= t.amount;
    } else {
      if(t.type === "income"){
        totalIncome += t.amount;
        walletBalances[t.wallet] += t.amount;
      } else {
        totalExpense += t.amount;
        walletBalances[t.wallet] -= t.amount;
        if(tMonth && monthlyTrendData[tMonth] !== undefined) monthlyTrendData[tMonth] += t.amount;
        if (filterMonth === "all" || tMonth === filterMonth) {
          chartCategories[t.category] = (chartCategories[t.category] || 0) + t.amount;
        }
      }
    }
  });

  let totalBalance = walletBalances.cash + walletBalances.bank + walletBalances.ewallet;

  document.getElementById("income").innerText = rupiah(totalIncome);
  document.getElementById("expense").innerText = rupiah(totalExpense);
  document.getElementById("balance").innerText = rupiah(totalBalance);
  document.getElementById("wCash").innerText = rupiah(walletBalances.cash);
  document.getElementById("wBank").innerText = rupiah(walletBalances.bank);
  document.getElementById("wEWallet").innerText = rupiah(walletBalances.ewallet);
  document.getElementById("totalUtang").innerText = rupiah(totalUtang);
  document.getElementById("totalPiutang").innerText = rupiah(totalPiutang);
  document.getElementById("pdfOwnerName").innerText = name;

  let progress = target > 0 ? Math.min((totalBalance / target) * 100, 100) : 0;
  document.getElementById("progressBar").style.width = progress + "%";
  document.getElementById("progressText").innerText = progress.toFixed(0) + "%";

  if(progress >= 100 && !targetCelebrated && target > 0) {
    targetCelebrated = true;
    showToast("🎉 Target Tabungan Bulan Ini Tercapai! 🎯");
  } else if (progress < 100) { targetCelebrated = false; }

  let history = document.getElementById("history");
  history.innerHTML = "";

  transactions.slice().reverse().forEach(t => {
    let tMonth = t.date ? t.date.split("-")[1] : "";
    if (filterCategory !== "all" && t.category !== filterCategory) return;
    if (filterMonth !== "all" && tMonth !== filterMonth) return;

    let amountStyle = "color: white";
    let sign = "";
    let descriptionText = `<strong>${t.category}</strong>`;
    let walletLabel = t.wallet === "cash" ? "💵" : t.wallet === "bank" ? "🏦" : "📱";

    if (t.type === "transfer") {
      let fromLabel = t.wallet === "cash" ? "💵 Tunai" : t.wallet === "bank" ? "🏦 Bank" : "📱 E-Wallet";
      let toLabel = t.walletTarget === "cash" ? "💵 Tunai" : t.walletTarget === "bank" ? "🏦 Bank" : "📱 E-Wallet";
      amountStyle = "color: #3498db"; sign = "🔄";
      descriptionText = `<strong>Pindah Buku</strong><br><span style="font-size:11px; color:#aaa">${fromLabel} ➡️ ${toLabel}</span>`;
    } else if (t.type === "utang") {
      amountStyle = "color: #ff7675"; sign = "+";
      descriptionText = `<span class="badge-utang">🔴 UTANG</span><br><strong>${walletLabel} Masuk Pinjaman</strong>`;
    } else if (t.type === "piutang") {
      amountStyle = "color: #2ecc71"; sign = "-";
      descriptionText = `<span class="badge-piutang">🟢 PIUTANG</span><br><strong>${walletLabel} Keluar Pinjaman</strong>`;
    } else {
      amountStyle = t.type === "income" ? "color:#2ecc71" : "color:#e74c3c";
      sign = t.type === "income" ? "+" : "-";
      descriptionText = `<strong>${walletLabel} ${t.category}</strong>`;
    }
    
    let noteString = t.note ? `<span class="history-note-text">└ Catatan: ${t.note}</span>` : '';
    history.innerHTML += `
      <tr>
        <td>${t.date || "-"}</td>
        <td>${descriptionText}${noteString}</td>
        <td style="${amountStyle}; font-weight:bold;">${sign} ${rupiah(t.amount)}</td>
        <td data-print-ignore="true" style="text-align: center;">
          <button onclick="deleteTransaction(${t.id})" class="btn-delete-log" title="Hapus Log">🗑️</button>
        </td>
      </tr>`;
  });

  createCharts(chartCategories, monthlyTrendData);
}

function createCharts(categoryData, trendData){
  const ctx = document.getElementById("expenseChart");
  if(chart) chart.destroy();
  if(Object.keys(categoryData).length === 0) { ctx.style.display = "none"; } 
  else {
    ctx.style.display = "block";
    chart = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: Object.keys(categoryData),
        datasets: [{
          data: Object.values(categoryData),
          backgroundColor: ['#ff7675', '#74b9ff', '#55efc4', '#ffeaa7', '#a29bfe', '#fd79a8'],
          borderColor: '#171717', borderWidth: 2
        }]
      },
      options: { responsive: true, plugins: { legend: { display: false } } }
    });
  }

  const ctxTrend = document.getElementById("trendChart");
  if(trendChartInstance) trendChartInstance.destroy();
  trendChartInstance = new Chart(ctxTrend, {
    type: "bar",
    data: {
      labels: ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nov", "Des"],
      datasets: [{ label: 'Pengeluaran', data: Object.values(trendData), backgroundColor: '#d4af37', borderRadius: 4 }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#888', font: { size: 9 } }, grid: { display: false } },
        y: { ticks: { color: '#888', font: { size: 9 } }, grid: { color: '#222' } }
      }
    }
  });
}

function exportToCSV() {
  if (transactions.length === 0) return;
  let csv = "data:text/csv;charset=utf-8,Tanggal,Tipe,DariDompet,KeDompet,Kategori,Jumlah,Catatan\n";
  transactions.forEach(t => { csv += `${t.date},${t.type},${t.wallet},${t.walletTarget || ""},${t.category},${t.amount},${t.note || ""}\n`; });
  const link = document.createElement("a");
  link.setAttribute("href", encodeURI(csv));
  link.setAttribute("download", "Laporan_NueFinance.csv");
  link.click();
}

function exportToPDF() {
  if (transactions.length === 0) { showToast("⚠️ Riwayat masih kosong!"); return; }
  const now = new Date();
  document.getElementById("pdfPrintDate").innerText = now.toLocaleDateString("id-ID", { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + " WIB";
  showToast("📕 Membuka Lembar Cetak PDF Bersih...");
  setTimeout(() => { window.print(); }, 400);
}

function backupData(){
  const blob = new Blob([JSON.stringify({ transactions, categories }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "nuefinance-backup.json";
  a.click();
}

function restoreData(){ document.getElementById("restoreFile").click(); }
document.getElementById("restoreFile").addEventListener("change", function(e){
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = function(event){
    try {
      const parsed = JSON.parse(event.target.result);
      transactions = parsed.transactions || [];
      if(parsed.categories) categories = parsed.categories;
      saveData();
      localStorage.setItem("nf_categories", JSON.stringify(categories));
      renderCategoryDropdowns();
      updateUI();
      showToast("📂 Berhasil Restore!");
    } catch(err) { showToast("❌ Berkas rusak!"); }
  };
  reader.readAsText(file);
});
