document.addEventListener("DOMContentLoaded", () => {
  let users = JSON.parse(localStorage.getItem("goalstrack_users")) || [];
  let currentUser = null;
  let userGoals = [];
  let userActivities = [];

  const loginScreen = document.getElementById("login-screen");
  const mainApp = document.getElementById("main-app");
  const loginBox = document.getElementById("loginBox");
  const registerBox = document.getElementById("registerBox");
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const editEmail = document.getElementById("editEmail");
  const editPassword = document.getElementById("editPassword");

  const avatarContainer = document.getElementById("avatarContainer");
  const avatarInput = document.getElementById("avatarInput");
  const avatarImage = document.getElementById("avatarImage");
  const avatarDefaultIcon = document.getElementById("avatarDefaultIcon");
  const btnRemovePhoto = document.getElementById("btnRemovePhoto");

  function getUserStorageKey(email) {
    return `goalstrack_data_${email.toLowerCase()}`;
  }

  function loadUserData(email) {
    const raw = localStorage.getItem(getUserStorageKey(email));
    if (raw) {
      const parsed = JSON.parse(raw);
      userGoals = parsed.goals || [];
      userActivities = parsed.activities || [];
    } else {
      userGoals = [];
      userActivities = [];
    }
  }

  function saveUserData() {
    if (!currentUser) return;
    localStorage.setItem(
      getUserStorageKey(currentUser.email),
      JSON.stringify({
        goals: userGoals,
        activities: userActivities
      })
    );
  }

  function updateAvatarUI(photoDataUrl) {
    if (photoDataUrl) {
      avatarImage.src = photoDataUrl;
      avatarImage.classList.remove("hidden");
      avatarDefaultIcon.classList.add("hidden");
      btnRemovePhoto.classList.remove("hidden");
    } else {
      avatarImage.src = "";
      avatarImage.classList.add("hidden");
      avatarDefaultIcon.classList.remove("hidden");
      btnRemovePhoto.classList.add("hidden");
    }
  }

  function triggerPhotoPicker() {
    avatarInput.click();
  }

  avatarContainer.addEventListener("click", triggerPhotoPicker);
  document.getElementById("btnChangePhoto").addEventListener("click", triggerPhotoPicker);
  document.getElementById("btnUploadPhotoText").addEventListener("click", triggerPhotoPicker);

  avatarInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Selecione um arquivo de imagem válido.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 256;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.85);

        if (currentUser) {
          currentUser.avatar = compressedDataUrl;
          persistUserProfile();
          updateAvatarUI(compressedDataUrl);
          showToast("Foto de perfil atualizada.");
        }
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
    avatarInput.value = "";
  });

  btnRemovePhoto.addEventListener("click", () => {
    if (!currentUser) return;
    currentUser.avatar = "";
    persistUserProfile();
    updateAvatarUI("");
    showToast("Foto de perfil removida.");
  });

  document.getElementById("showRegisterLink").addEventListener("click", (e) => {
    e.preventDefault();
    loginBox.classList.add("hidden");
    registerBox.classList.remove("hidden");
  });

  document.getElementById("showLoginLink").addEventListener("click", (e) => {
    e.preventDefault();
    registerBox.classList.add("hidden");
    loginBox.classList.remove("hidden");
  });

  document.getElementById("forgotPasswordLink").addEventListener("click", (e) => {
    e.preventDefault();
    showToast("Link de recuperação enviado para seu e-mail.");
  });

  registerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const password = document.getElementById("regPassword").value.trim();

    if (!name || !email || !password) {
      showToast("Preencha todos os campos do cadastro.");
      return;
    }

    if (users.some((u) => u.email === email)) {
      showToast("Este e-mail já está cadastrado.");
      return;
    }

    const newUser = { name, email, password, weight: "", height: "", avatar: "" };
    users.push(newUser);
    localStorage.setItem("goalstrack_users", JSON.stringify(users));

    userGoals = [];
    userActivities = [];
    currentUser = newUser;
    saveUserData();

    localStorage.setItem("goalstrack_current_user", JSON.stringify(newUser));
    registerForm.reset();
    enterApp(newUser);
    showToast("Conta criada com sucesso.");
  });

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = editEmail.value.trim().toLowerCase();
    const password = editPassword.value.trim();

    if (!email || !password) {
      showToast("Preencha e-mail e senha.");
      return;
    }

    const foundUser = users.find((u) => u.email === email);

    if (!foundUser) {
      showToast("Conta não encontrada. Clique em Cadastre-se.");
      return;
    }

    if (foundUser.password !== password) {
      showToast("Senha incorreta.");
      return;
    }

    localStorage.setItem("goalstrack_current_user", JSON.stringify(foundUser));
    enterApp(foundUser);
  });

  function enterApp(user) {
    currentUser = user;
    loadUserData(user.email);

    const firstName = user.name.split(" ")[0];
    document.getElementById("greetingText").textContent = `Bom dia, ${firstName}!`;
    document.getElementById("profileDisplayName").textContent = user.name;
    document.getElementById("profileDisplayEmail").textContent = user.email;
    document.getElementById("editName").value = user.name;
    document.getElementById("profileEmail").value = user.email;
    document.getElementById("editWeight").value = user.weight || "";
    document.getElementById("editHeight").value = user.height || "";

    updateAvatarUI(user.avatar || "");

    loginScreen.classList.add("hidden");
    mainApp.classList.remove("hidden");

    renderActivities();
    renderGoals();
    calculateBMI();
  }

  document.getElementById("btnLogout").addEventListener("click", () => {
    localStorage.removeItem("goalstrack_current_user");
    currentUser = null;
    editPassword.value = "";
    mainApp.classList.add("hidden");
    loginScreen.classList.remove("hidden");
  });

  const navItems = document.querySelectorAll(".nav-item");
  const tabViews = document.querySelectorAll(".tab-view");

  navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-target");

      navItems.forEach((item) => item.classList.remove("active"));
      tabViews.forEach((view) => view.classList.remove("active"));

      btn.classList.add("active");
      document.getElementById(targetId).classList.add("active");
      window.scrollTo(0, 0);
    });
  });

  function createActivityHTML(act) {
    return `
      <div class="activity-item">
        <div class="icon-badge ${act.badge}">
          <span class="material-symbols-rounded">${act.icon}</span>
        </div>
        <div class="activity-info">
          <div class="activity-title">${act.name}</div>
          <div class="activity-meta">${act.day} - ${act.duration}min</div>
        </div>
        <div class="activity-stats">
          <div class="activity-calories">${act.calories} kcal</div>
          <div class="activity-distance">${act.distance > 0 ? act.distance + "km" : "-"}</div>
        </div>
      </div>
    `;
  }

  function renderActivities() {
    const dashboardContainer = document.getElementById("dashboardActivitiesList");
    const historyContainer = document.getElementById("historyActivitiesList");

    if (userActivities.length === 0) {
      dashboardContainer.innerHTML = `
        <div class="empty-state">
          <span class="material-symbols-rounded">directions_run</span>
          <p>Nenhuma atividade registrada</p>
          <span>Vá até a aba Histórico para adicionar seu primeiro treino.</span>
        </div>
      `;
      historyContainer.innerHTML = `
        <div class="empty-state">
          <span class="material-symbols-rounded">history</span>
          <p>Seu histórico está vazio</p>
          <span>Clique em "+ Nova Atividade" acima para registrar um treino.</span>
        </div>
      `;
    } else {
      dashboardContainer.innerHTML = userActivities.slice(0, 5).map(createActivityHTML).join("");
      historyContainer.innerHTML = userActivities.map(createActivityHTML).join("");
    }

    updateDashboardMetrics();
  }

  function updateDashboardMetrics() {
    const totalWorkouts = userActivities.length;
    const totalDistance = userActivities.reduce((sum, a) => sum + (parseFloat(a.distance) || 0), 0);
    const totalCalories = userActivities.reduce((sum, a) => sum + (parseInt(a.calories, 10) || 0), 0);

    document.getElementById("dashWorkoutsCount").textContent = totalWorkouts;
    document.getElementById("dashWorkoutsTrend").textContent =
      totalWorkouts > 0 ? `${totalWorkouts} treino(s) na semana` : "Comece seu primeiro treino";

    document.getElementById("dashDistanceCount").textContent = totalDistance.toFixed(1);
    document.getElementById("dashDistanceTrend").textContent = `${totalDistance.toFixed(1)} km registrados`;

    document.getElementById("dashCaloriesCount").textContent = totalCalories.toLocaleString("pt-BR");
    document.getElementById("dashCaloriesTrend").textContent = `${totalCalories} kcal acumuladas`;

    document.getElementById("dashTotalActivitiesPill").textContent = `${totalWorkouts} total`;

    const days = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
    const caloriesByDay = { Seg: 0, Ter: 0, Qua: 0, Qui: 0, Sex: 0, Sáb: 0, Dom: 0 };

    userActivities.forEach((act) => {
      if (caloriesByDay[act.day] !== undefined) {
        caloriesByDay[act.day] += parseInt(act.calories, 10) || 0;
      }
    });

    const maxCalories = Math.max(...Object.values(caloriesByDay), 1);

    days.forEach((day) => {
      const bar = document.querySelector(`.bar[data-day="${day}"]`);
      if (!bar) return;
      const kcal = caloriesByDay[day];
      const heightPx = kcal > 0 ? Math.max(16, Math.round((kcal / maxCalories) * 140)) : 6;
      bar.style.height = `${heightPx}px`;
      bar.title = `${day}: ${kcal} kcal`;

      if (kcal > 0 && kcal === maxCalories) {
        bar.classList.add("bar-highlight");
      } else {
        bar.classList.remove("bar-highlight");
      }
    });
  }

  function renderGoals() {
    const container = document.getElementById("goalsList");
    let completedCount = 0;

    if (userGoals.length === 0) {
      container.innerHTML = `
        <div class="card empty-state">
          <span class="material-symbols-rounded">track_changes</span>
          <p>Você ainda não tem metas criadas</p>
          <span>Clique em "+ Nova Meta" no topo para definir seu primeiro objetivo.</span>
        </div>
      `;
    } else {
      container.innerHTML = userGoals
        .map((goal) => {
          const pct = Math.min(100, Math.round((goal.current / goal.target) * 100));
          if (pct >= 100) completedCount++;

          return `
            <div class="card">
              <div class="goal-header">
                <div class="icon-badge ${goal.badge}">
                  <span class="material-symbols-rounded">${goal.icon}</span>
                </div>
                <div class="goal-title-group">
                  <div class="goal-title">${goal.title}</div>
                  <div class="goal-sub">${goal.current} / ${goal.target} ${goal.unit}</div>
                </div>
                <div class="goal-actions">
                  <button class="goal-add-btn" onclick="incrementGoal(${goal.id})">+ Progresso</button>
                  <button class="goal-del-btn" onclick="deleteGoal(${goal.id})" title="Excluir meta">&times;</button>
                </div>
              </div>

              <div class="progress-track">
                <div class="progress-fill ${pct >= 100 ? "completed" : ""}" style="width: ${pct}%"></div>
              </div>

              <div class="goal-footer">
                <span>${goal.current} / ${goal.target}</span>
                <span>${pct}%</span>
              </div>
            </div>
          `;
        })
        .join("");
    }

    document.getElementById("dashGoalsCompleted").textContent = completedCount;
    document.getElementById("dashGoalsTotal").textContent = `de ${userGoals.length}`;
    const totalPct = userGoals.length > 0 ? Math.round((completedCount / userGoals.length) * 100) : 0;
    document.getElementById("dashGoalsPercent").textContent = `+${totalPct}% este mês`;

    saveUserData();
  }

  window.incrementGoal = function (id) {
    const goal = userGoals.find((g) => g.id === id);
    if (!goal) return;

    const step = goal.unit === "kcal" ? 250 : goal.unit === "km" ? 2 : 1;
    goal.current = Number((goal.current + step).toFixed(1));
    renderGoals();
    showToast(`+${step} ${goal.unit} adicionado à meta.`);
  };

  window.deleteGoal = function (id) {
    userGoals = userGoals.filter((g) => g.id !== id);
    renderGoals();
    showToast("Meta removida.");
  };

  const goalModal = document.getElementById("goalModal");
  document.getElementById("btnNewGoal").addEventListener("click", () => {
    goalModal.classList.remove("hidden");
  });

  document.getElementById("closeModalBtn").addEventListener("click", () => {
    goalModal.classList.add("hidden");
  });

  document.getElementById("newGoalForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("goalTitle").value.trim();
    const current = parseFloat(document.getElementById("goalCurrent").value) || 0;
    const target = parseFloat(document.getElementById("goalTarget").value);
    const unit = document.getElementById("goalUnit").value;
    const color = document.getElementById("goalColor").value;

    const iconMap = {
      green: { icon: "directions_run", badge: "badge-green" },
      blue: { icon: "event_available", badge: "badge-blue" },
      orange: { icon: "local_fire_department", badge: "badge-orange" },
      purple: { icon: "directions_bike", badge: "badge-purple" }
    };

    userGoals.push({
      id: Date.now(),
      title,
      current,
      target,
      unit,
      icon: iconMap[color].icon,
      badge: iconMap[color].badge
    });

    renderGoals();
    e.target.reset();
    goalModal.classList.add("hidden");
    showToast("Nova meta criada com sucesso.");
  });

  const activityModal = document.getElementById("activityModal");
  document.getElementById("btnNewActivity").addEventListener("click", () => {
    activityModal.classList.remove("hidden");
  });

  document.getElementById("closeActivityModalBtn").addEventListener("click", () => {
    activityModal.classList.add("hidden");
  });

  document.getElementById("newActivityForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("actType").value;
    const day = document.getElementById("actDay").value;
    const duration = parseInt(document.getElementById("actDuration").value, 10);
    const distance = parseFloat(document.getElementById("actDistance").value) || 0;
    const calories = parseInt(document.getElementById("actCalories").value, 10);

    const typeMap = {
      Corrida: { icon: "directions_run", badge: "badge-blue" },
      Musculação: { icon: "fitness_center", badge: "badge-purple" },
      Ciclismo: { icon: "directions_bike", badge: "badge-green" },
      Natação: { icon: "pool", badge: "badge-indigo" }
    };

    userActivities.unshift({
      id: Date.now(),
      name,
      day,
      duration,
      distance,
      calories,
      icon: typeMap[name].icon,
      badge: typeMap[name].badge
    });

    saveUserData();
    renderActivities();
    e.target.reset();
    activityModal.classList.add("hidden");
    showToast("Atividade registrada.");
  });

  const editWeight = document.getElementById("editWeight");
  const editHeight = document.getElementById("editHeight");
  const editName = document.getElementById("editName");

  function persistUserProfile() {
    if (!currentUser) return;
    users = users.map((u) => (u.email === currentUser.email ? currentUser : u));
    localStorage.setItem("goalstrack_users", JSON.stringify(users));
    localStorage.setItem("goalstrack_current_user", JSON.stringify(currentUser));
  }

  function calculateBMI() {
    const txtBMI = document.getElementById("txtBMI");
    const txtBMICategory = document.getElementById("txtBMICategory");

    const weight = parseFloat(editWeight.value);
    const heightCm = parseFloat(editHeight.value);

    if (currentUser) {
      currentUser.weight = editWeight.value;
      currentUser.height = editHeight.value;
      persistUserProfile();
    }

    if (!weight || !heightCm || heightCm <= 0) {
      txtBMI.textContent = "--";
      txtBMICategory.textContent = "Informe peso e altura";
      txtBMICategory.style.color = "var(--text-secondary)";
      return;
    }

    const heightM = heightCm / 100.0;
    const bmi = weight / (heightM * heightM);

    txtBMI.textContent = bmi.toFixed(1);

    if (bmi < 18.5) {
      txtBMICategory.textContent = "Abaixo do peso";
      txtBMICategory.style.color = "var(--blue-stat)";
    } else if (bmi < 25) {
      txtBMICategory.textContent = "Peso normal";
      txtBMICategory.style.color = "var(--green-primary)";
    } else if (bmi < 30) {
      txtBMICategory.textContent = "Sobrepeso";
      txtBMICategory.style.color = "var(--orange-progress)";
    } else {
      txtBMICategory.textContent = "Obesidade";
      txtBMICategory.style.color = "var(--red-stat)";
    }
  }

  editWeight.addEventListener("input", calculateBMI);
  editHeight.addEventListener("input", calculateBMI);

  editName.addEventListener("input", () => {
    const name = editName.value.trim() || "Usuário";
    const firstName = name.split(" ")[0];
    document.getElementById("profileDisplayName").textContent = name;
    document.getElementById("greetingText").textContent = `Bom dia, ${firstName}!`;

    if (currentUser) {
      currentUser.name = name;
      persistUserProfile();
    }
  });

  let toastTimeout;
  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.remove("hidden");

    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.add("hidden");
    }, 2600);
  }

  const savedUser = JSON.parse(localStorage.getItem("goalstrack_current_user"));
  if (savedUser) {
    enterApp(savedUser);
  }
});