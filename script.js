if (localStorage.getItem("iotUserLoggedIn") !== "true") {
  window.location.href = "login.html";
}

const savedTheme = localStorage.getItem("iotTheme") || "dark";
document.documentElement.setAttribute("data-theme", savedTheme);

const splashScreen = document.getElementById("splashScreen");
window.addEventListener("load", function () {
  setTimeout(() => {
    splashScreen.classList.add("hide");
  }, 1200);
});

const temperatureValue = document.getElementById("temperatureValue");
const humidityValue = document.getElementById("humidityValue");
const smokeValue = document.getElementById("smokeValue");
const motionValue = document.getElementById("motionValue");

const temperatureStatus = document.getElementById("temperatureStatus");
const humidityStatus = document.getElementById("humidityStatus");
const smokeStatus = document.getElementById("smokeStatus");
const motionStatus = document.getElementById("motionStatus");

const fanState = document.getElementById("fanState");
const lightState = document.getElementById("lightState");
const alarmState = document.getElementById("alarmState");

const fanIndicator = document.getElementById("fanIndicator");
const lightIndicator = document.getElementById("lightIndicator");
const alarmIndicator = document.getElementById("alarmIndicator");

const alertsList = document.getElementById("alertsList");
const lastUpdated = document.getElementById("lastUpdated");
const roomSummary = document.getElementById("roomSummary");

const toggleFanBtn = document.getElementById("toggleFanBtn");
const toggleLightBtn = document.getElementById("toggleLightBtn");
const toggleAlarmBtn = document.getElementById("toggleAlarmBtn");
const clearAlertsBtn = document.getElementById("clearAlertsBtn");
const exportAlertsBtn = document.getElementById("exportAlertsBtn");
const logoutBtn = document.getElementById("logoutBtn");
const themeToggleBtn = document.getElementById("themeToggleBtn");

const tempChartCanvas = document.getElementById("tempChart");
const humidityChartCanvas = document.getElementById("humidityChart");

let fanOn = false;
let lightOn = false;
let alarmOn = false;

let tempHistory = [];
let humidityHistory = [];
let currentAlerts = [];

const maxHistoryPoints = 10;

function getRandomNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getRandomMotion() {
  return Math.random() > 0.5 ? "Detected" : "Not Detected";
}

function getTimestamp() {
  return new Date().toLocaleTimeString();
}

function setStatus(element, message, type) {
  element.textContent = message;
  element.className = `sensor-pill ${type}`;
}

function setIndicatorState(indicator, stateType) {
  indicator.classList.remove("off", "on", "alert-on");
  indicator.classList.add(stateType);
}

function updateDeviceDisplay() {
  fanState.textContent = fanOn ? "ON" : "OFF";
  lightState.textContent = lightOn ? "ON" : "OFF";
  alarmState.textContent = alarmOn ? "ON" : "OFF";

  setIndicatorState(fanIndicator, fanOn ? "on" : "off");
  setIndicatorState(lightIndicator, lightOn ? "on" : "off");
  setIndicatorState(alarmIndicator, alarmOn ? "alert-on" : "off");
}

function addHistoryValue(historyArray, value) {
  historyArray.push(value);
  if (historyArray.length > maxHistoryPoints) {
    historyArray.shift();
  }
}

function drawLineChart(canvas, data, lineColor, fillColor, minValue, maxValue) {
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const padding = 28;

  ctx.clearRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(120, 140, 170, 0.18)";
  ctx.lineWidth = 1;

  for (let i = 0; i < 4; i++) {
    const y = padding + ((height - padding * 2) / 3) * i;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();
  }

  if (data.length < 2) return;

  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const stepX = chartWidth / (data.length - 1);

  ctx.beginPath();

  data.forEach((value, index) => {
    const normalized = (value - minValue) / (maxValue - minValue || 1);
    const x = padding + index * stepX;
    const y = height - padding - normalized * chartHeight;

    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.lineTo(width - padding, height - padding);
  ctx.lineTo(padding, height - padding);
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();

  data.forEach((value, index) => {
    const normalized = (value - minValue) / (maxValue - minValue || 1);
    const x = padding + index * stepX;
    const y = height - padding - normalized * chartHeight;

    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fillStyle = lineColor;
    ctx.fill();
  });
}

function renderCharts() {
  drawLineChart(
    tempChartCanvas,
    tempHistory,
    "#60a5fa",
    "rgba(96, 165, 250, 0.12)",
    15,
    45
  );

  drawLineChart(
    humidityChartCanvas,
    humidityHistory,
    "#22d3ee",
    "rgba(34, 211, 238, 0.12)",
    10,
    100
  );
}

function renderAlerts(alerts) {
  alertsList.innerHTML = "";
  currentAlerts = alerts;

  if (alerts.length === 0) {
    alertsList.innerHTML = `<li class="empty-alert">No active alerts</li>`;
    roomSummary.textContent = "Stable";
    return;
  }

  alerts.forEach(alert => {
    const li = document.createElement("li");
    li.className = `alert-item ${alert.level}`;
    li.innerHTML = `
      <strong>${alert.message}</strong>
      <span>${alert.time}</span>
    `;
    alertsList.appendChild(li);
  });

  const hasDanger = alerts.some(alert => alert.level === "alert-danger");
  roomSummary.textContent = hasDanger ? "Critical" : "Attention Needed";
}

function simulateSensors() {
  const temperature = getRandomNumber(18, 40);
  const humidity = getRandomNumber(20, 85);
  const smoke = getRandomNumber(0, 100);
  const motion = getRandomMotion();

  temperatureValue.textContent = temperature;
  humidityValue.textContent = humidity;
  smokeValue.textContent = smoke;
  motionValue.textContent = motion;

  addHistoryValue(tempHistory, temperature);
  addHistoryValue(humidityHistory, humidity);
  renderCharts();

  const alerts = [];
  const currentTime = getTimestamp();

  fanOn = false;
  lightOn = false;
  alarmOn = false;

  if (temperature > 30) {
    setStatus(temperatureStatus, "High Temperature", "warning");
    fanOn = true;
    alerts.push({
      message: "High temperature detected. Fan activated automatically.",
      time: currentTime,
      level: "alert-warning"
    });
  } else {
    setStatus(temperatureStatus, "Normal", "safe");
  }

  if (humidity < 35) {
    setStatus(humidityStatus, "Low Humidity", "warning");
    alerts.push({
      message: "Humidity is below the safe threshold.",
      time: currentTime,
      level: "alert-warning"
    });
  } else if (humidity > 75) {
    setStatus(humidityStatus, "High Humidity", "warning");
    alerts.push({
      message: "Humidity level is higher than normal.",
      time: currentTime,
      level: "alert-info"
    });
  } else {
    setStatus(humidityStatus, "Normal", "safe");
  }

  if (smoke > 70) {
    setStatus(smokeStatus, "Danger", "danger");
    alarmOn = true;
    alerts.push({
      message: "Dangerous smoke level detected. Alarm activated.",
      time: currentTime,
      level: "alert-danger"
    });
  } else if (smoke > 40) {
    setStatus(smokeStatus, "Caution", "warning");
    alerts.push({
      message: "Smoke level is elevated.",
      time: currentTime,
      level: "alert-warning"
    });
  } else {
    setStatus(smokeStatus, "Safe", "safe");
  }

  if (motion === "Detected") {
    setStatus(motionStatus, "Movement Detected", "warning");
    lightOn = true;
    alerts.push({
      message: "Motion detected in the room. Light activated.",
      time: currentTime,
      level: "alert-info"
    });
  } else {
    setStatus(motionStatus, "No Movement", "safe");
  }

  updateDeviceDisplay();
  renderAlerts(alerts);
  lastUpdated.textContent = currentTime;
}

function exportAlertsReport() {
  let reportText = "SMART ROOM MONITORING DASHBOARD - ALERT REPORT\n";
  reportText += "=============================================\n";
  reportText += `Generated: ${new Date().toLocaleString()}\n\n`;

  if (currentAlerts.length === 0) {
    reportText += "No active alerts at the time of export.\n";
  } else {
    currentAlerts.forEach((alert, index) => {
      reportText += `${index + 1}. ${alert.message}\n`;
      reportText += `   Time: ${alert.time}\n`;
      reportText += `   Severity: ${alert.level.replace("alert-", "")}\n\n`;
    });
  }

  const blob = new Blob([reportText], { type: "text/plain" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "smart-room-alert-report.txt";
  link.click();

  URL.revokeObjectURL(url);
}

themeToggleBtn.addEventListener("click", function () {
  const currentTheme = document.documentElement.getAttribute("data-theme");
  const newTheme = currentTheme === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", newTheme);
  localStorage.setItem("iotTheme", newTheme);
  renderCharts();
});

toggleFanBtn.addEventListener("click", function () {
  fanOn = !fanOn;
  updateDeviceDisplay();
});

toggleLightBtn.addEventListener("click", function () {
  lightOn = !lightOn;
  updateDeviceDisplay();
});

toggleAlarmBtn.addEventListener("click", function () {
  alarmOn = !alarmOn;
  updateDeviceDisplay();
});

clearAlertsBtn.addEventListener("click", function () {
  currentAlerts = [];
  alertsList.innerHTML = `<li class="empty-alert">No active alerts</li>`;
  roomSummary.textContent = "Stable";
});

exportAlertsBtn.addEventListener("click", exportAlertsReport);

logoutBtn.addEventListener("click", function () {
  localStorage.removeItem("iotUserLoggedIn");
  window.location.href = "login.html";
});

simulateSensors();
setInterval(simulateSensors, 60000);
window.addEventListener("resize", renderCharts);