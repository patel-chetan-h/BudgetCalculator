(() => {
    const $ = (id) => document.getElementById(id);

    const els = {
        type: $("type"),
        title: $("title"),
        category: $("category"),
        amount: $("amount"),
        addBtn: $("addBtn"),
        tbody: $("tbody"),
        clearBtn: $("clearBtn"),
        exportBtn: $("exportBtn"),
        importBtn: $("importBtn"),
        fileInput: $("fileInput"),
        currency: $("currency"),
        month: $("month"),
        monthLabel: $("monthLabel"),
        resetMonthBtn: $("resetMonthBtn"),
        incomeTotal: $("incomeTotal"),
        expenseTotal: $("expenseTotal"),
        balance: $("balance"),
        spentPct: $("spentPct"),
        barFill: $("barFill"),
        incomeCount: $("incomeCount"),
        expenseCount: $("expenseCount"),
        balanceHint: $("balanceHint"),
        breakdown: $("breakdown"),
        toast: $("toast")
    };

    const STORAGE_KEY = "budget_calculator_v1";

    let state = {
        currency: "INR",
        monthLabel: "",
        items: [] // {id, type, title, category, amount}
    };

    function uid() {
        return Math.random().toString(16).slice(2) + Date.now().toString(16);
    }

    function toast(msg) {
        els.toast.textContent = msg;
        els.toast.classList.add("show");
        clearTimeout(toast._t);
        toast._t = setTimeout(() => els.toast.classList.remove("show"), 1800);
    }

    function formatMoney(value) {
        const cur = state.currency || "INR";
        try {
            return new Intl.NumberFormat(undefined, { style: "currency", currency: cur, maximumFractionDigits: 2 }).format(value);
        } catch (e) {
            // fallback if currency code unsupported
            return value.toFixed(2) + " " + cur;
        }
    }

    function save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    function load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === "object") {
                    state = {
                        currency: parsed.currency || "INR",
                        monthLabel: parsed.monthLabel || "",
                        items: Array.isArray(parsed.items) ? parsed.items : []
                    };
                }
            }
        } catch (_) { }
    }

    function setMonthLabel(text) {
        state.monthLabel = text || "";
        els.month.value = state.monthLabel;
        els.monthLabel.textContent = state.monthLabel ? `• ${state.monthLabel}` : "";
        save();
    }

    function addItem() {
        const type = els.type.value;
        const title = els.title.value.trim();
        const category = els.category.value;
        const amount = Number(els.amount.value);

        if (!title) {
            toast("Please enter a title.");
            els.title.focus();
            return;
        }
        if (!Number.isFinite(amount) || amount <= 0) {
            toast("Please enter a valid amount.");
            els.amount.focus();
            return;
        }

        state.items.unshift({ id: uid(), type, title, category, amount });
        els.title.value = "";
        els.amount.value = "";
        save();
        render();
    }

    function removeItem(id) {
        state.items = state.items.filter(x => x.id !== id);
        save();
        render();
    }

    function startEdit(id) {
        const tr = document.querySelector(`tr[data-id="${id}"]`);
        const item = state.items.find(x => x.id === id);
        if (!tr || !item) return;

        tr.innerHTML = `
      <td><span class="pill ${item.type}">${item.type}</span></td>
      <td><input data-edit="title" value="${escapeHtml(item.title)}"></td>
      <td>
        <select data-edit="category">
          ${categoryOptions(item.category)}
        </select>
      </td>
      <td><input data-edit="amount" type="number" min="0" step="0.01" value="${item.amount}"></td>
      <td style="text-align:right">
        <div class="actions">
          <button class="btn primary small" data-save="${id}">Save</button>
          <button class="btn ghost small" data-cancel="${id}">Cancel</button>
        </div>
      </td>
    `;
    }

    function categoryOptions(selected) {
        const options = Array.from(els.category.options).map(o => o.value);
        return options.map(v => `<option ${v === selected ? "selected" : ""}>${v}</option>`).join("");
    }

    function saveEdit(id) {
        const tr = document.querySelector(`tr[data-id="${id}"]`);
        const item = state.items.find(x => x.id === id);
        if (!tr || !item) return;

        const title = tr.querySelector('[data-edit="title"]').value.trim();
        const category = tr.querySelector('[data-edit="category"]').value;
        const amount = Number(tr.querySelector('[data-edit="amount"]').value);

        if (!title || !Number.isFinite(amount) || amount <= 0) {
            toast("Enter a valid title and amount.");
            return;
        }
        item.title = title;
        item.category = category;
        item.amount = amount;

        save();
        render();
        toast("Updated.");
    }

    function escapeHtml(str) {
        return str.replace(/[&<>"']/g, (m) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
        }[m]));
    }

    function totals() {
        const income = state.items.filter(i => i.type === "income").reduce((s, i) => s + i.amount, 0);
        const expense = state.items.filter(i => i.type === "expense").reduce((s, i) => s + i.amount, 0);
        return { income, expense, balance: income - expense };
    }

    function render() {
        // table
        els.tbody.innerHTML = state.items.map(item => `
      <tr data-id="${item.id}">
        <td><span class="pill ${item.type}">${item.type}</span></td>
        <td>${escapeHtml(item.title)}</td>
        <td>${escapeHtml(item.category)}</td>
        <td>${formatMoney(item.amount)}</td>
        <td style="text-align:right">
          <div class="actions">
            <button class="btn ghost small" data-edit="${item.id}">Edit</button>
            <button class="btn danger small" data-del="${item.id}">Delete</button>
          </div>
        </td>
      </tr>
    `).join("") || `
      <tr><td colspan="5" class="muted" style="text-align:center;padding:16px">
        No entries yet. Add income and expenses above.
      </td></tr>
    `;

        // summary
        const t = totals();
        const incomeCount = state.items.filter(i => i.type === "income").length;
        const expenseCount = state.items.filter(i => i.type === "expense").length;

        els.incomeTotal.textContent = formatMoney(t.income);
        els.expenseTotal.textContent = formatMoney(t.expense);
        els.balance.textContent = formatMoney(t.balance);

        els.incomeCount.textContent = `${incomeCount} item${incomeCount !== 1 ? "s" : ""}`;
        els.expenseCount.textContent = `${expenseCount} item${expenseCount !== 1 ? "s" : ""}`;

        const pct = (t.income > 0) ? (t.expense / t.income) * 100 : 0;
        const pctClamped = Math.min(200, Math.max(0, pct));
        els.spentPct.textContent = (t.income > 0) ? `${pct.toFixed(1)}%` : "—";
        els.barFill.style.width = `${Math.min(100, pctClamped)}%`;

        // color shift if overspending
        if (t.income > 0 && pct > 100) {
            els.barFill.style.background = "linear-gradient(90deg, var(--bad), #f59e0b)";
            els.balanceHint.textContent = "You are overspending vs income.";
            els.balanceHint.style.color = "#ffd0d8";
        } else {
            els.barFill.style.background = "linear-gradient(90deg, var(--good), #60a5fa)";
            els.balanceHint.textContent = t.balance >= 0 ? "Within budget." : "Negative balance.";
            els.balanceHint.style.color = t.balance >= 0 ? "#bff7ee" : "#ffd0d8";
        }

        // breakdown: expenses by category
        const byCat = {};
        state.items.filter(i => i.type === "expense").forEach(i => {
            byCat[i.category] = (byCat[i.category] || 0) + i.amount;
        });
        const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);

        els.breakdown.innerHTML = entries.length ? entries.map(([cat, val]) => {
            const share = t.expense > 0 ? (val / t.expense) * 100 : 0;
            return `
        <div class="kpi" style="padding:10px 12px">
          <div style="display:flex;justify-content:space-between;gap:10px;align-items:center">
            <div>
              <div style="font-weight:750">${escapeHtml(cat)}</div>
              <div class="muted" style="font-size:12px">${share.toFixed(1)}% of expenses</div>
            </div>
            <div style="font-weight:800">${formatMoney(val)}</div>
          </div>
          <div class="bar" style="margin-top:8px">
            <div style="width:${Math.min(100, share)}%;background: linear-gradient(90deg, #fb7185, #60a5fa)"></div>
          </div>
        </div>
      `;
        }).join("") : `<div class="muted">No expenses yet.</div>`;
    }

    // Export / Import
    function exportJSON() {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `budget-${(state.monthLabel || "data").replace(/\s+/g, "-").toLowerCase()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        toast("Exported.");
    }

    function importJSON(file) {
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const obj = JSON.parse(reader.result);
                if (!obj || typeof obj !== "object" || !Array.isArray(obj.items)) {
                    toast("Invalid file.");
                    return;
                }
                state.currency = obj.currency || "INR";
                state.monthLabel = obj.monthLabel || "";
                state.items = obj.items
                    .filter(x => x && (x.type === "income" || x.type === "expense"))
                    .map(x => ({ id: x.id || uid(), type: x.type, title: String(x.title || ""), category: String(x.category || "General"), amount: Number(x.amount || 0) }))
                    .filter(x => x.title.trim() && Number.isFinite(x.amount) && x.amount > 0);

                save();
                applyStateToUI();
                render();
                toast("Imported.");
            } catch (e) {
                toast("Could not import JSON.");
            }
        };
        reader.readAsText(file);
    }

    function applyStateToUI() {
        els.currency.value = state.currency;
        els.month.value = state.monthLabel;
        els.monthLabel.textContent = state.monthLabel ? `• ${state.monthLabel}` : "";
    }

    // Events
    els.addBtn.addEventListener("click", addItem);
    els.amount.addEventListener("keydown", (e) => {
        if (e.key === "Enter") addItem();
    });
    els.title.addEventListener("keydown", (e) => {
        if (e.key === "Enter") addItem();
    });

    els.tbody.addEventListener("click", (e) => {
        const del = e.target.closest("[data-del]");
        const edit = e.target.closest("[data-edit]");
        const saveBtn = e.target.closest("[data-save]");
        const cancel = e.target.closest("[data-cancel]");

        if (del) removeItem(del.getAttribute("data-del"));
        else if (edit) startEdit(edit.getAttribute("data-edit"));
        else if (saveBtn) saveEdit(saveBtn.getAttribute("data-save"));
        else if (cancel) render();
    });

    els.clearBtn.addEventListener("click", () => {
        state.items = [];
        save();
        render();
        toast("Cleared.");
    });

    els.currency.addEventListener("change", () => {
        state.currency = els.currency.value;
        save();
        render();
    });

    els.month.addEventListener("input", () => {
        setMonthLabel(els.month.value);
    });

    els.resetMonthBtn.addEventListener("click", () => {
        const now = new Date();
        const label = now.toLocaleString(undefined, { month: "short", year: "numeric" });
        setMonthLabel(label);
        toast("Month label set.");
    });

    els.exportBtn.addEventListener("click", exportJSON);
    els.importBtn.addEventListener("click", () => els.fileInput.click());
    els.fileInput.addEventListener("change", (e) => {
        if (e.target.files && e.target.files[0]) importJSON(e.target.files[0]);
        e.target.value = "";
    });

    // Init
    load();
    applyStateToUI();
    if (!state.monthLabel) {
        const now = new Date();
        setMonthLabel(now.toLocaleString(undefined, { month: "short", year: "numeric" }));
    }
    render();
})();