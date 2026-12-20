const state = {
  balance: Number(localStorage.getItem("earnlyBalance")) || 284.50,
  month: Number(localStorage.getItem("earnlyMonth")) || 426.80,
  transactions: JSON.parse(localStorage.getItem("earnlyTransactions") || "[]"),
  investments: JSON.parse(localStorage.getItem("earnlyInvestments") || "[]")
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const money = (value) => `₦${Number(value).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const savedBankKey = "earnlyBankAccount";

function saveState() {
  localStorage.setItem("earnlyBalance", state.balance);
  localStorage.setItem("earnlyMonth", state.month);
  localStorage.setItem("earnlyTransactions", JSON.stringify(state.transactions));
  localStorage.setItem("earnlyInvestments", JSON.stringify(state.investments));
}

function refreshBalances() {
  $("#balance").textContent = money(state.balance);
  $("#walletBalance").textContent = money(state.balance);
}

function addTransaction(title, amount, positive, type) {
  state.transactions.unshift({
    title,
    amount,
    positive,
    type: type || (title.toLowerCase().includes("deposit") ? "deposit" : title.toLowerCase().includes("withdrawal") ? "withdrawal" : "earnings"),
    date: new Date().toLocaleDateString(undefined, { month:"short", day:"numeric" })
  });
  state.transactions = state.transactions.slice(0, 8);
  renderTransactions();
  saveState();
  if (typeof renderMeHistory === "function") {
    const activeHistory = $(".me-history-tab.active");
    renderMeHistory(activeHistory?.dataset.history || "deposit");
  }
}

function renderTransactions() {
  const list = $("#transactionList");
  const items = state.transactions.length ? state.transactions : [
    { title:"Task reward", amount:12.50, positive:true, date:"Today" },
    { title:"Wallet withdrawal", amount:-25, positive:false, date:"Yesterday" }
  ];
  list.innerHTML = items.map(item => `
    <div class="transaction-row">
      <span>${item.positive ? "↗" : "↘"}</span>
      <div><strong>${item.title}</strong><small>${item.date}</small></div>
      <strong style="color:${item.positive ? "var(--green)" : "var(--ink)"}">${item.positive ? "+" : "-"}${money(Math.abs(item.amount))}</strong>
    </div>
  `).join("");
}

function showView(view) {
  $$(".view-panel").forEach(panel => panel.classList.add("hidden"));
  $("#homeView").classList.toggle("hidden", view !== "home");
  if (view !== "home") $(`#${view}View`)?.classList.remove("hidden");
  $$(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.view === view));
  const names = { home:["Home","Welcome back, Jordan"], tasks:["Earn Tasks","Choose a task and complete it"], wallet:["Wallet","Manage your balance"], investments:["Investments","Choose a demo package"], referrals:["Referrals","Grow your earnings"], settings:["Settings","Manage your preferences"] };
  $("#pageTitle").textContent = names[view][0];
  $("#pageSubtitle").textContent = names[view][1];
  $("#sidebar").classList.remove("open");
}

let modalMode = "deposit";
function openModal(mode) {
  modalMode = mode;
  $("#modalEyebrow").textContent = mode === "deposit" ? "ADD MONEY" : "SEND MONEY";
  $("#modalTitle").textContent = mode === "deposit" ? "Make a deposit" : "Make a withdrawal";
  $("#submitButton").textContent = mode === "deposit" ? "Confirm deposit" : "Confirm withdrawal";
  $("#amount").value = "";
  $("#withdrawBankSection").classList.toggle("visible", mode === "withdraw");
  if (mode === "withdraw") renderWithdrawalBankOptions();
  $("#overlay").classList.add("open");
  $("#modal").classList.add("open");
  setTimeout(() => $("#amount").focus(), 220);
}
function closeModal() {
  $("#overlay").classList.remove("open");
  $("#modal").classList.remove("open");
}
function renderWithdrawalBankOptions() {
  const select = $("#withdrawBank");
  const account = JSON.parse(localStorage.getItem(savedBankKey) || "null");
  select.innerHTML = `<option value="">Select Nigerian bank account</option>`;
  if (account) {
    select.innerHTML += `<option value="saved">${account.bank} • ${account.number} • ${account.name}</option>`;
    select.value = "saved";
  }
  $("#openMeBankAccount").textContent = account ? "Edit bank account" : "Add bank account";
}
function toast(title, message) {
  $("#toastTitle").textContent = title;
  $("#toastMessage").textContent = message;
  $("#toast").classList.add("open");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("#toast").classList.remove("open"), 2800);
}

$$(".nav-item[data-view]").forEach(item => item.addEventListener("click", () => showView(item.dataset.view)));
$$("[data-view-link]").forEach(button => button.addEventListener("click", () => showView(button.dataset.viewLink)));
$$("[data-action]").forEach(button => button.addEventListener("click", () => openModal(button.dataset.action)));
$("#closeModal").addEventListener("click", closeModal);
$("#overlay").addEventListener("click", closeModal);

$$(".quick-amounts button").forEach(button => button.addEventListener("click", () => {
  $("#amount").value = button.dataset.amount;
}));

$("#moneyForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = Number($("#amount").value);
  if (!Number.isFinite(amount) || amount <= 0) return;
  if (modalMode === "withdraw" && amount > state.balance) {
    toast("Insufficient balance", "Enter an amount within your available balance.");
    return;
  }
  if (modalMode === "withdraw" && !$("#withdrawBank").value) {
    toast("Bank account required", "Add or select a Nigerian bank account.");
    return;
  }
  if (modalMode === "deposit") {
    state.balance += amount;
    state.month += amount;
    addTransaction("Deposit", amount, true, "deposit");
    toast("Deposit complete", `${money(amount)} was added to your balance.`);
  } else {
    state.balance -= amount;
    addTransaction("Withdrawal", amount, false, "withdrawal");
    toast("Withdrawal requested", `${money(amount)} was sent to your demo account.`);
  }
  refreshBalances();
  saveState();
  closeModal();
});

const taskTemplate = (title, description, reward) => `
  <button class="task-row" data-task="${title}" data-reward="${reward}">
    <span class="task-symbol">◎</span>
    <span class="task-copy"><strong>${title}</strong><small>${description}</small></span>
    <strong class="task-reward">+${money(reward)}</strong><span class="task-arrow">›</span>
  </button>`;
$("#allTasks").innerHTML =
  taskTemplate("Complete a quick survey","Share your opinion on everyday products.","12.50") +
  taskTemplate("Review a mobile app","Test a new app and submit your feedback.","8.75") +
  taskTemplate("Watch & rate videos","Watch short clips and rate what you see.","5.25") +
  taskTemplate("Try a demo service","Explore a demo offer and answer questions.","15.00");

function wireTaskButtons() {
  $$(".task-row").forEach(button => button.addEventListener("click", () => {
    const reward = Number(button.dataset.reward);
    const title = button.dataset.task;
    if (button.disabled) return;
    button.disabled = true;
    button.classList.add("completed");
    state.balance += reward;
    state.month += reward;
    addTransaction(title, reward, true);
    refreshBalances();
    saveState();
    toast("Task completed", `${money(reward)} was added to your balance.`);
  }));
}

$("#copyCode").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("#referralCode").textContent);
    toast("Code copied", "Your referral code is ready to share.");
  } catch {
    toast("Referral code", $("#referralCode").textContent);
  }
});

const investmentPlans = [
  { name:"Starter", amount:3000, icon:"S" },
  { name:"Silver", amount:5000, icon:"V" },
  { name:"Gold", amount:10000, icon:"G" },
  { name:"Platinum", amount:20000, icon:"P" },
  { name:"Premium", amount:50000, icon:"★" }
];

function planTemplate(plan, featured = false) {
  return `
    <article class="card investment-plan${featured ? " featured" : ""}">
      <span class="investment-plan-icon">${plan.icon}</span>
      <h3>${plan.name} Plan</h3>
      <strong class="plan-price">${money(plan.amount)}</strong>
      <button type="button" data-investment="${plan.amount}">Invest</button>
    </article>`;
}

$("#homeInvestments").innerHTML = investmentPlans.slice(0, 3).map(plan => planTemplate(plan, plan.amount === 5000)).join("");
$("#investmentPlans").innerHTML = investmentPlans.map(plan => planTemplate(plan, plan.amount === 10000)).join("");

$$("[data-investment]").forEach(button => button.addEventListener("click", () => {
  const amount = Number(button.dataset.investment);
  if (amount > state.balance) {
    toast("Insufficient balance", "Deposit more funds before investing in this demo plan.");
    return;
  }
  state.balance -= amount;
  state.investments.unshift({ amount, date: new Date().toISOString() });
  addTransaction(`Investment - ${money(amount)}`, amount, false);
  refreshBalances();
  saveState();
  toast("Investment started", `${money(amount)} was invested in the demo plan.`);
}));

wireTaskButtons();
renderTransactions();
refreshBalances();

$$(".category-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    $$(".category-tab").forEach(item => {
      const active = item === tab;
      item.classList.toggle("active", active);
      item.setAttribute("aria-selected", String(active));
    });
    $$(".category-pane").forEach(pane => {
      pane.classList.toggle("active", pane.dataset.bottomPane === tab.dataset.bottomCategory);
    });
    if (tab.dataset.bottomCategory === "me") {
      const activeHistory = $(".me-history-tab.active");
      renderMeHistory(activeHistory?.dataset.history || "deposit");
    }
  });

  function renderMeHistory(type = "deposit") {
    const list = $("#meHistoryList");
    const filtered = state.transactions.filter(item => (item.type || (
      item.title.toLowerCase().includes("deposit") ? "deposit" :
      item.title.toLowerCase().includes("withdrawal") ? "withdrawal" : "earnings"
    )) === type);
    if (!filtered.length) {
      list.innerHTML = `<div class="me-empty">No ${type} history yet.</div>`;
      return;
    }
    list.innerHTML = filtered.map(item => `
      <div class="transaction-row">
        <span>${item.positive ? "↗" : "↘"}</span>
        <div><strong>${item.title}</strong><small>${item.date}</small></div>
        <strong style="color:${item.positive ? "var(--green)" : "var(--ink)"}">${item.positive ? "+" : "-"}${money(Math.abs(item.amount))}</strong>
      </div>
    `).join("");
  }

  $$(".me-history-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      $$(".me-history-tab").forEach(item => {
        const active = item === tab;
        item.classList.toggle("active", active);
        item.setAttribute("aria-selected", String(active));
      });
      renderMeHistory(tab.dataset.history);
    });
  });

  renderMeHistory("deposit");

  function renderSavedBankAccount() {
    const container = $("#savedBankAccount");
    const account = JSON.parse(localStorage.getItem(savedBankKey) || "null");
    if (!account) {
      container.innerHTML = `<div class="me-empty">No bank account added.</div>`;
      $("#toggleBankForm").textContent = "Add account";
      return;
    }
    container.innerHTML = `
      <div class="saved-bank-row">
        <span class="bank-icon">▦</span>
        <div><strong>${account.name}</strong><small>${account.bank} • ${account.number}</small></div>
        <button type="button" id="removeBankAccount">Remove</button>
      </div>`;
    $("#toggleBankForm").textContent = "Edit account";
    $("#removeBankAccount").addEventListener("click", () => {
      localStorage.removeItem(savedBankKey);
      renderSavedBankAccount();
      toast("Bank account removed", "The demo withdrawal account was removed.");
    });
  }

  $("#toggleBankForm").addEventListener("click", () => {
    const form = $("#bankAccountForm");
    form.classList.toggle("hidden");
    if (!form.classList.contains("hidden")) {
      const account = JSON.parse(localStorage.getItem(savedBankKey) || "null");
      if (account) {
        $("#bankAccountName").value = account.name;
        $("#bankName").value = account.bank;
        $("#bankAccountNumber").value = account.number;
      }
      $("#bankAccountName").focus();
    }
  });

  $("#bankAccountForm").addEventListener("submit", event => {
    event.preventDefault();
    const account = {
      name: $("#bankAccountName").value.trim(),
      bank: $("#bankName").value,
      number: $("#bankAccountNumber").value.trim()
    };
    if (!account.name || !account.bank || !/^\d{10}$/.test(account.number)) return;
    localStorage.setItem(savedBankKey, JSON.stringify(account));
    renderSavedBankAccount();
    $("#bankAccountForm").classList.add("hidden");
    toast("Bank account saved", "Your demo withdrawal account was updated.");
  });

  $("#openMeBankAccount").addEventListener("click", () => {
    closeModal();
    showView("home");
    $$(".category-tab").forEach(tab => tab.classList.toggle("active", tab.dataset.bottomCategory === "me"));
    $$(".category-pane").forEach(pane => pane.classList.toggle("active", pane.dataset.bottomPane === "me"));
    $("#bankAccountForm").classList.remove("hidden");
    const account = JSON.parse(localStorage.getItem(savedBankKey) || "null");
    if (account) {
      $("#bankAccountName").value = account.name;
      $("#bankName").value = account.bank;
      $("#bankAccountNumber").value = account.number;
    }
    setTimeout(() => $("#bankAccountName").focus(), 100);
  });

  renderSavedBankAccount();
});

$("#copyBottomReferral").addEventListener("click", async () => {
  const code = $("#bottomReferralCode").textContent;
  try {
    await navigator.clipboard.writeText(code);
    toast("Referral code copied", "Share this code with friends.");
  } catch {
    toast("Referral code", code);
  }
});

function openTelegram() {
  window.open("https://telegram.org/", "_blank", "noopener,noreferrer");
}

$("#telegramNav").addEventListener("click", openTelegram);
$("#homeJoinTelegram").addEventListener("click", openTelegram);

function filterAvailableTasks(category) {
  $$(".task-category").forEach(button => {
    const active = button.dataset.category === category;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  $$("[data-category-task]").forEach(task => {
    task.classList.toggle("hidden", task.dataset.categoryTask !== category);
  });
}

$$(".task-category").forEach(button => {
  button.addEventListener("click", () => filterAvailableTasks(button.dataset.category));
});

filterAvailableTasks("home");