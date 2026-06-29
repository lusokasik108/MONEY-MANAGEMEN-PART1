// REVISI: Set anggaran awal dan target menjadi 0 semua untuk user baru
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let loans = JSON.parse(localStorage.getItem('loans')) || [];
let budgets = JSON.parse(localStorage.getItem('budgets')) || { Makanan: 0, Transportasi: 0, Hiburan: 0, Tagihan: 0 };
let savingsTarget = parseFloat(localStorage.getItem('savingsTarget')) || 0;
let chartInstance = null;

const categories = {
    Pemasukan: ["Gaji", "Investasi", "Bonus", "Lainnya"],
    Pengeluaran: ["Makanan", "Transportasi", "Hiburan", "Tagihan"]
};

// Set nilai awal saat dimuat
document.getElementById('input-date').value = new Date().toISOString().split('T')[0];
if(localStorage.getItem('username')) {
    document.getElementById('display-name').innerText = localStorage.getItem('username');
    document.getElementById('username-input').value = localStorage.getItem('username');
}

function formatRupiah(angka) { return "Rp " + parseFloat(angka).toLocaleString('id-ID'); }

// Buka/Tutup Pop-up Input modal (+)
function toggleModal() {
    const modal = document.getElementById('input-modal');
    modal.classList.toggle('hidden');
}

function switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
    const targetTab = document.getElementById(`tab-${tabName}`);
    if (targetTab) targetTab.classList.remove('hidden');
    
    const menuItems = ['dashboard', 'analisis', 'anggaran', 'utang', 'pengaturan'];
    menuItems.forEach(item => {
        const navPC = document.getElementById(`nav-${item}`);
        if (navPC) navPC.className = "w-full text-left py-2 px-4 text-gray-400 hover:bg-[#1c1d2a] hover:text-white rounded-xl transition flex items-center gap-2";
        
        const navHP = document.getElementById(`mobile-nav-${item}`);
        if (navHP) navHP.className = "flex flex-col items-center text-gray-500";
    });
    
    const activePC = document.getElementById(`nav-${tabName}`);
    if (activePC) activePC.className = "w-full text-left py-2 px-4 bg-purple-600 text-white rounded-xl shadow transition flex items-center gap-2";
    
    const activeHP = document.getElementById(`mobile-nav-${tabName}`);
    if (activeHP) activeHP.className = "flex flex-col items-center text-purple-400 font-bold";
    
    if(tabName === 'analisis') renderAnalysis();
    if(tabName === 'anggaran') renderBudgets();
    if(tabName === 'utang') renderLoans();
}

function changeTarget() {
    const newTarget = prompt("Masukkan target tabungan baru (Rp):", savingsTarget);
    if (newTarget !== null && !isNaN(newTarget) && parseFloat(newTarget) > 0) {
        savingsTarget = parseFloat(newTarget);
        localStorage.setItem('savingsTarget', savingsTarget);
        render();
    }
}

function updateCategories() {
    const type = document.getElementById('input-type').value;
    const categorySelect = document.getElementById('input-category');
    categorySelect.innerHTML = '';
    categories[type].forEach(cat => {
        let opt = document.createElement('option');
        opt.value = cat; opt.innerText = cat;
        categorySelect.appendChild(opt);
    });
}

function addTransaction() {
    const dateInput = document.getElementById('input-date').value;
    const descInput = document.getElementById('input-desc').value.trim();
    const amount = parseFloat(document.getElementById('input-amount').value);
    const type = document.getElementById('input-type').value;
    const category = document.getElementById('input-category').value;

    if (!dateInput || !descInput || isNaN(amount) || amount <= 0) return alert("Data tidak valid!");

    transactions.push({ id: Date.now(), date: dateInput, desc: descInput, type, category, amount });
    localStorage.setItem('transactions', JSON.stringify(transactions));
    document.getElementById('input-desc').value = '';
    document.getElementById('input-amount').value = '';
    render();
}

function renderBudgets() {
    const container = document.getElementById('budget-settings-list');
    if(!container) return; container.innerHTML = '';
    let categoryTotals = { Makanan: 0, Transportasi: 0, Hiburan: 0, Tagihan: 0 };
    transactions.forEach(t => { if(t.type === "Pengeluaran" && categoryTotals[t.category] !== undefined) categoryTotals[t.category] += t.amount; });

    for (const [cat, bLimit] of Object.entries(budgets)) {
        let terpakai = categoryTotals[cat];
        let persen = Math.min(Math.round((terpakai / bLimit) * 100), 100);
        container.innerHTML += `<div class="p-4 bg-[#1c1d2a] rounded-2xl border border-gray-800"><div class="flex justify-between items-center mb-1"><span class="font-medium text-sm">${cat}</span><button onclick="updateBudgetLimit('${cat}')" class="text-xs text-purple-400 underline">Set</button></div><p class="text-xs text-gray-400 mb-2">Sisa: ${formatRupiah(bLimit - terpakai)}</p><div class="w-full bg-gray-800 h-2 rounded-full overflow-hidden"><div class="bg-purple-500 h-full" style="width: ${persen}%"></div></div></div>`;
    }
}

function updateBudgetLimit(category) {
    let newVal = prompt(`Batas anggaran ${category}:`, budgets[category]);
    if(newVal !== null && !isNaN(newVal) && parseFloat(newVal) >= 0) {
        budgets[category] = parseFloat(newVal);
        localStorage.setItem('budgets', JSON.stringify(budgets));
        renderBudgets();
        render();
    }
}

function addLoan() {
    const name = document.getElementById('loan-name').value.trim();
    const amount = parseFloat(document.getElementById('loan-amount').value);
    const type = document.getElementById('loan-type').value;
    const due = document.getElementById('loan-due').value;
    if(!name || isNaN(amount) || amount <= 0 || !due) return alert("Harap lengkapi data!");
    loans.push({ id: Date.now(), name, amount, type, due, status: "Belum Lunas" });
    localStorage.setItem('loans', JSON.stringify(loans));
    document.getElementById('loan-name').value = ''; document.getElementById('loan-amount').value = '';
    renderLoans();
}

function toggleLoanStatus(id) {
    loans = loans.map(l => l.id === id ? { ...l, status: l.status === "Belum Lunas" ? "Lunas" : "Belum Lunas" } : l);
    localStorage.setItem('loans', JSON.stringify(loans));
    renderLoans();
}

function renderLoans() {
    const tbody = document.getElementById('loan-table');
    if(!tbody) return; tbody.innerHTML = '';
    loans.forEach(l => {
        let statusColor = l.status === "Lunas" ? "bg-emerald-500/20 text-emerald-400" : "bg-purple-500/20 text-purple-400";
        let tr = document.createElement('tr');
        tr.innerHTML = `<td class="py-3 font-medium">${l.name}</td><td>${l.type}</td><td class="font-bold">${formatRupiah(l.amount)}</td><td class="text-gray-400">${l.due}</td><td class="text-right"><button onclick="toggleLoanStatus(${l.id})" class="px-2 py-1 rounded-lg text-[10px] font-bold ${statusColor}">${l.status}</button></td>`;
        tbody.appendChild(tr);
    });
}

function saveUsername() {
    let name = document.getElementById('username-input').value;
    localStorage.setItem('username', name);
    document.getElementById('display-name').innerText = name || 'ymori';
}
function resetData() { if(confirm("Hapus semua?")) { localStorage.clear(); location.reload(); } }
function exportToCSV() {
    let csv = "data:text/csv;charset=utf-8,Tanggal,Keterangan,Tipe,Kategori,Jumlah\n";
    transactions.forEach(t => csv += `${t.date},${t.desc},${t.type},${t.category},${t.amount}\n`);
    const link = document.createElement("a"); link.setAttribute("href", encodeURI(csv)); link.setAttribute("download", "Laporan.csv"); document.body.appendChild(link); link.click(); document.body.removeChild(link);
}

function render() {
    let totalIncome = 0; let totalExpense = 0;
    const tableBody = document.getElementById('transaction-table');
    tableBody.innerHTML = '';
    const searchQuery = document.getElementById('search-bar').value.toLowerCase();

    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    transactions.forEach(t => {
        if (t.type === "Pemasukan") totalIncome += t.amount;
        else totalExpense += t.amount;

        if (t.desc.toLowerCase().includes(searchQuery) || t.category.toLowerCase().includes(searchQuery)) {
            let row = document.createElement('tr');
            let amtColor = t.type === "Pemasukan" ? "text-emerald-400" : "text-rose-400";
            row.innerHTML = `<td class="py-3 text-gray-400">${t.date}</td><td class="py-3 font-medium text-white">${t.desc}</td><td class="py-3 text-gray-400">${t.category}</td><td class="py-3 text-right font-bold ${amtColor}">${t.type === "Pemasukan" ? "+" : "-"} ${formatRupiah(t.amount)}</td>`;
            tableBody.appendChild(row);
        }
    });

    let balance = totalIncome - totalExpense;
    let totalBudgetLimit = Object.values(budgets).reduce((a, b) => a + b, 0);
    let budgetLeft = totalBudgetLimit - totalExpense;
    let targetPercent = balance > 0 ? Math.min(Math.round((balance / savingsTarget) * 100), 100) : 0;

    // Masukkan data ke UI baru
    document.getElementById('total-balance').innerText = formatRupiah(balance);
    document.getElementById('mini-income').innerText = formatRupiah(totalIncome);
    document.getElementById('mini-expense').innerText = formatRupiah(totalExpense);
    
    document.getElementById('total-income').innerText = formatRupiah(totalIncome);
    document.getElementById('total-expense').innerText = formatRupiah(totalExpense);
    document.getElementById('total-budget-left').innerText = formatRupiah(budgetLeft);
    document.getElementById('target-percentage').innerText = targetPercent + "%";
}

function renderAnalysis() {
    let totalIncome = 0; let totalExpense = 0;
    let categoryTotals = { Makanan: 0, Transportasi: 0, Hiburan: 0, Tagihan: 0 };
    transactions.forEach(t => { if (t.type === "Pemasukan") totalIncome += t.amount; else { totalExpense += t.amount; if (categoryTotals[t.category] !== undefined) categoryTotals[t.category] += t.amount; } });

    const healthReport = document.getElementById('health-report');
    if (healthReport) {
        let rasio = totalIncome > 0 ? (totalExpense / totalIncome) * 100 : 0;
        healthReport.innerHTML = `<div class="flex justify-between py-1"><span>Rasio Belanja:</span><strong>${rasio.toFixed(1)}%</strong></div>`;
    }

    const chartEl = document.getElementById('expenseChart');
    if (chartEl) {
        const ctx = chartEl.getContext('2d'); if (chartInstance) chartInstance.destroy();
        chartInstance = new Chart(ctx, { type: 'doughnut', data: { labels: Object.keys(categoryTotals), datasets: [{ data: Object.values(categoryTotals), backgroundColor: ['#a855f7', '#6366f1', '#ec4899', '#14b8a6'], borderWidth: 0 }] }, options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: '#9ca3af', font: { size: 10 } } } } } });
    }
}

// REVISI: Fungsi untuk menyimpan nama dan langsung mengubah teks sapaan secara instan
function saveUsername() {
    let name = document.getElementById('username-input').value.trim();
    
    // Jika input kosong, beri nama default "ymori"
    if (name === "") {
        name = "ymori";
    }
    
    // Simpan nama baru ke memori lokal HP (LocalStorage)
    localStorage.setItem('username', name);
    
    // Langsung ubah teks sapaan di Dashboard saat itu juga
    const displayNameEl = document.getElementById('display-name');
    if (displayNameEl) {
        displayNameEl.innerText = name;
    }
}

updateCategories();
render();