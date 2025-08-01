const form = document.getElementById('transaction-form');
const list = document.getElementById('transaction-list');
const totalIncome = document.getElementById('total-income');
const totalExpense = document.getElementById('total-expense');
const netBalance = document.getElementById('net-balance');
const importFile = document.getElementById('import-file');
const chartCanvas = document.getElementById('expense-chart');

let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let chart;

// ========== UI & Data Functions ==========

function updateSummary() {
  const income = transactions
    .filter(t => t.category === 'Income')
    .reduce((acc, curr) => acc + curr.amount, 0);

  const expense = transactions
    .filter(t => t.category !== 'Income')
    .reduce((acc, curr) => acc + curr.amount, 0);

  totalIncome.textContent = income;
  totalExpense.textContent = expense;
  netBalance.textContent = income - expense;

  updateChart();
}

function addTransactionDOM(transaction) {
  const li = document.createElement('li');
  li.innerHTML = `
    <div>
      <strong>${transaction.description}</strong><br/>
      ₹${transaction.amount} - ${transaction.category} <small>(${transaction.date})</small>
    </div>
    <div>
      <button class="delete-btn" onclick="deleteTransaction(${transaction.id})">X</button>
      <button class="delete-btn" style="background:#f39c12" onclick="editTransaction(${transaction.id})">Edit</button>
    </div>
  `;
  list.appendChild(li);
}

function updateLocalStorage() {
  localStorage.setItem('transactions', JSON.stringify(transactions));
}

function init() {
  list.innerHTML = '';
  transactions.forEach(addTransactionDOM);
  updateSummary();
}

// ========== Transaction Actions ==========

form.addEventListener('submit', function (e) {
  e.preventDefault();

  const date = document.getElementById('date').value;
  const description = document.getElementById('description').value.trim();
  const amount = parseFloat(document.getElementById('amount').value);
  const category = document.getElementById('category').value;
  const editId = document.getElementById('edit-id').value;

  if (!date || !description || !amount || !category) {
    alert('Please fill all fields');
    return;
  }

  if (editId) {
    // Update
    const index = transactions.findIndex(t => t.id == editId);
    transactions[index] = { id: +editId, date, description, amount, category };
    document.getElementById('edit-id').value = '';
  } else {
    // Add
    const transaction = {
      id: Date.now(),
      date,
      description,
      amount,
      category,
    };
    transactions.push(transaction);
  }

  updateLocalStorage();
  init();
  form.reset();
});

function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  updateLocalStorage();
  init();
}

function editTransaction(id) {
  const t = transactions.find(t => t.id === id);
  document.getElementById('date').value = t.date;
  document.getElementById('description').value = t.description;
  document.getElementById('amount').value = t.amount;
  document.getElementById('category').value = t.category;
  document.getElementById('edit-id').value = t.id;
}

// ========== Chart Visualization ==========

function updateChart() {
  const expenseCategories = {};
  transactions
    .filter(t => t.category !== 'Income')
    .forEach(t => {
      expenseCategories[t.category] = (expenseCategories[t.category] || 0) + t.amount;
    });

  const data = {
    labels: Object.keys(expenseCategories),
    datasets: [{
      data: Object.values(expenseCategories),
      backgroundColor: ['#e74c3c', '#f39c12', '#8e44ad', '#3498db', '#2ecc71']
    }]
  };

  if (chart) chart.destroy();

  chart = new Chart(chartCanvas, {
    type: 'pie',
    data: data
  });
}

// ========== Export / Import ==========

function exportJSON() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(transactions));
  const a = document.createElement('a');
  a.href = dataStr;
  a.download = "transactions.json";
  a.click();
}

function exportCSV() {
  let csv = "Date,Description,Amount,Category\n";
  transactions.forEach(t => {
    csv += `${t.date},${t.description},${t.amount},${t.category}\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = "transactions.csv";
  a.click();
}

importFile.addEventListener('change', function (e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (event) {
    try {
      const imported = JSON.parse(event.target.result);
      if (Array.isArray(imported)) {
        transactions = imported;
        updateLocalStorage();
        init();
      } else {
        alert("Invalid JSON file");
      }
    } catch {
      alert("Error reading JSON");
    }
  };
  reader.readAsText(file);
});

init();
