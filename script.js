const dateSelect =
  document.getElementById("trainingDate");

const trainorInput =
  document.getElementById("trainor");

const attendancePanel =
  document.getElementById("attendancePanel");

const agentRows =
  document.getElementById("agentRows");

const statusText =
  document.getElementById("status");

const loadBtn =
  document.getElementById("loadBtn");

const saveBtn =
  document.getElementById("saveBtn");

let currentReport = null;


// ==========================================
// API REQUEST
// ==========================================

async function api(action, extra = {}) {
  const response = await fetch("/api/attendance", {
    method: "POST",

    headers: {
      "Content-Type": "application/json"
    },

    body: JSON.stringify({
      action,
      ...extra
    })
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || "Request failed."
    );
  }

  return result.data;
}


// ==========================================
// LOAD TRAINING DATES
// ==========================================

async function loadDates() {
  try {
    const dates = await api("getDates");

    dateSelect.replaceChildren();

    const placeholder = document.createElement("option");

    placeholder.value = "";
    placeholder.textContent = "Select training date";

    dateSelect.appendChild(placeholder);

    dates.forEach(date => {
      const option = document.createElement("option");

      option.value = date;
      option.textContent = formatDate(date);

      dateSelect.appendChild(option);
    });

    if (!dates.length) {
      statusText.textContent =
        "No approved training dates found.";
    }

    if (dates.length === 1) {
      dateSelect.value = dates[0];
    }

  } catch (error) {
    statusText.textContent = error.message;
  }
}


// ==========================================
// FORMAT DATE
// ==========================================

function formatDate(value) {
  const parts = value.split("-").map(Number);

  return new Date(
    parts[0],
    parts[1] - 1,
    parts[2]
  ).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric"
  });
}


// ==========================================
// LOAD ATTENDANCE
// ==========================================

loadBtn.addEventListener("click", async () => {
  if (!dateSelect.value) {
    statusText.textContent =
      "Please select a training date.";

    return;
  }

  loadBtn.disabled = true;

  statusText.textContent = "Loading attendance...";

  try {
    const report = await api("getAttendance", {
      trainingDate: dateSelect.value
    });

    currentReport = report;

    trainorInput.value = report.trainor || "";

    renderAgents(report.agents);

    document.getElementById("agentCount").textContent =
      "Total Registered Agents: " + report.totalAgents;

    attendancePanel.hidden = false;

    statusText.textContent = "";

  } catch (error) {
    statusText.textContent = error.message;

  } finally {
    loadBtn.disabled = false;
  }
});


// ==========================================
// RENDER AGENTS
// ==========================================

function renderAgents(agents) {
  agentRows.replaceChildren();

  agents.forEach((agent, index) => {
    const row = document.createElement("tr");

    row.dataset.key = agent.key;

    addTextCell(row, String(index + 1));
    addTextCell(row, agent.fullName);
    addTextCell(row, agent.unitManager);

    addInputCell(
      row,
      "time",
      "timeIn",
      agent.timeIn
    );

    addInputCell(
      row,
      "time",
      "timeOut",
      agent.timeOut
    );

    addInputCell(
      row,
      "text",
      "remarks",
      agent.remarks
    );

    agentRows.appendChild(row);
  });
}


// ==========================================
// TABLE HELPERS
// ==========================================

function addTextCell(row, value) {
  const cell = document.createElement("td");

  cell.textContent = value || "";

  row.appendChild(cell);
}


function addInputCell(row, type, field, value) {
  const cell = document.createElement("td");
  const input = document.createElement("input");

  input.type = type;
  input.dataset.field = field;
  input.value = value || "";

  cell.appendChild(input);
  row.appendChild(cell);
}


// ==========================================
// SAVE AND EMAIL MASTER PDF
// ==========================================

saveBtn.addEventListener("click", async () => {
  if (!currentReport) return;

  const trainor = trainorInput.value.trim();

  if (!trainor) {
    statusText.textContent =
      "Please enter the trainor's name.";

    return;
  }

  const agents = Array.from(
    agentRows.querySelectorAll("tr")
  ).map(row => {
    const get = field =>
      row.querySelector(
        `[data-field="${field}"]`
      ).value.trim();

    return {
      key: row.dataset.key,
      timeIn: get("timeIn"),
      timeOut: get("timeOut"),
      remarks: get("remarks")
    };
  });

  saveBtn.disabled = true;
  loadBtn.disabled = true;
  dateSelect.disabled = true;
  trainorInput.disabled = true;

  statusText.textContent =
    "Saving attendance, generating PDF and sending email...";

  try {
    const result = await api("saveAttendance", {
      payload: {
        trainingDate: currentReport.trainingDate,
        trainor,
        agents
      }
    });

    statusText.textContent = result.message;

  } catch (error) {
    statusText.textContent =
      "Unable to complete submission: " + error.message;

  } finally {
    saveBtn.disabled = false;
    loadBtn.disabled = false;
    dateSelect.disabled = false;
    trainorInput.disabled = false;
  }
});


// ==========================================
// RESET WHEN CHANGING TRAINING DATE
// ==========================================

dateSelect.addEventListener("change", () => {
  currentReport = null;

  attendancePanel.hidden = true;

  agentRows.replaceChildren();

  trainorInput.value = "";

  statusText.textContent = "";
});


// ==========================================
// INITIALIZE
// ==========================================

loadDates();