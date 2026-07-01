// ===========================
// RECOMPENSAS APP - Main Logic
// Supabase Auth + Database
// ===========================

(function () {
    'use strict';

    // ===========================
    // SUPABASE CLIENT
    // ===========================
    let supabase = null;
    let currentUser = null;

    function initSupabase() {
        if (typeof SUPABASE_URL === 'undefined' || typeof SUPABASE_ANON_KEY === 'undefined' ||
            SUPABASE_URL === 'TU_SUPABASE_URL_AQUI' || SUPABASE_ANON_KEY === 'TU_SUPABASE_ANON_KEY_AQUI') {
            showAuthError('⚠️ Configurá tus credenciales de Supabase en config.js');
            return false;
        }
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        return true;
    }

    // ===========================
    // DATA STORE (in-memory cache)
    // ===========================
    let appData = { incomes: [] };

    // ===========================
    // MOTIVATIONAL MESSAGES
    // ===========================
    const motivationalMessages = [
        "¡Cada peso que ganás es una prueba de tu capacidad! 💪",
        "No importa cuánto, importa que no te rendís. 🔥",
        "Las grandes fortunas empezaron con un primer peso. 🌟",
        "Hoy es un día más cerca de donde querés estar. 🚀",
        "Tu valor no lo define un empleo, lo definís vos. ⭐",
        "Cada recompensa es una semilla que plantás para tu futuro. 🌱",
        "Los caminos difíciles llevan a destinos hermosos. 🏔️",
        "No estás empezando de cero, estás empezando con experiencia. 💎",
        "El éxito es la suma de pequeños esfuerzos repetidos. 🎯",
        "Celebrá cada logro, por más pequeño que parezca. 🎉",
        "La reinvención es el superpoder más grande. 🦸",
        "Sos más fuerte de lo que creés y más capaz de lo que imaginás. 💛",
        "Cada día sin rendirte es un día de victoria. 🏆",
        "Los mejores capítulos de tu historia aún están por escribirse. 📖",
        "Tu determinación de hoy es tu éxito de mañana. ⚡",
    ];

    const successMessages = [
        { emoji: "🎉", title: "¡Increíble!", message: "Acabás de sumar una nueva recompensa" },
        { emoji: "🏆", title: "¡Campeón/a!", message: "Otro logro más en tu camino" },
        { emoji: "💰", title: "¡Ka-ching!", message: "Tu esfuerzo está dando frutos" },
        { emoji: "🚀", title: "¡Imparable!", message: "Seguí así, vas por buen camino" },
        { emoji: "⭐", title: "¡Brillás!", message: "Cada ingreso cuenta y mucho" },
        { emoji: "🔥", title: "¡En llamas!", message: "Nada te detiene" },
        { emoji: "💎", title: "¡Valioso!", message: "Tu trabajo vale oro" },
        { emoji: "🌟", title: "¡Espectacular!", message: "Otro paso hacia adelante" },
    ];

    // ===========================
    // CATEGORY CONFIG
    // ===========================
    const categoryConfig = {
        freelance: { icon: "💻", label: "Freelance", color: "#60a5fa" },
        venta: { icon: "🛒", label: "Venta", color: "#4ade80" },
        servicio: { icon: "🔧", label: "Servicio", color: "#fb923c" },
        regalo: { icon: "🎁", label: "Regalo", color: "#f472b6" },
        reembolso: { icon: "💸", label: "Reembolso", color: "#2dd4bf" },
        otro: { icon: "📦", label: "Otro", color: "#c084fc" },
    };

    // ===========================
    // MILESTONES CONFIG
    // ===========================
    const milestones = [
        { id: "first", icon: "🌱", name: "Primera Semilla", desc: "Registrá tu primer ingreso", check: (d) => d.incomes.length >= 1 },
        { id: "five", icon: "✋", name: "Cinco al Hilo", desc: "5 ingresos registrados", check: (d) => d.incomes.length >= 5 },
        { id: "ten", icon: "🔟", name: "Doble Dígito", desc: "10 ingresos registrados", check: (d) => d.incomes.length >= 10 },
        { id: "twentyfive", icon: "🥈", name: "Constancia", desc: "25 ingresos registrados", check: (d) => d.incomes.length >= 25 },
        { id: "fifty", icon: "🥇", name: "Medio Centenar", desc: "50 ingresos registrados", check: (d) => d.incomes.length >= 50 },
        { id: "hundred", icon: "💯", name: "Centenario", desc: "100 ingresos registrados", check: (d) => d.incomes.length >= 100 },
        { id: "money1k", icon: "💵", name: "Primer Mil", desc: "Ganaste $1.000 en total", check: (d) => getTotal(d) >= 1000 },
        { id: "money5k", icon: "💰", name: "Cinco Mil", desc: "Ganaste $5.000 en total", check: (d) => getTotal(d) >= 5000 },
        { id: "money10k", icon: "🤑", name: "Diez Mil", desc: "Ganaste $10.000 en total", check: (d) => getTotal(d) >= 10000 },
        { id: "money50k", icon: "👑", name: "Rey/Reina", desc: "Ganaste $50.000 en total", check: (d) => getTotal(d) >= 50000 },
        { id: "diverse", icon: "🌈", name: "Diversificado", desc: "Ingresos en 3+ categorías", check: (d) => getUniqueCategories(d) >= 3 },
        { id: "streak7", icon: "🔥", name: "Semana de Fuego", desc: "Racha de 7 días", check: (d) => getStreak(d) >= 7 },
    ];

    // ===========================
    // HELPER FUNCTIONS
    // ===========================
    function getTotal(data) {
        return data.incomes.reduce((sum, i) => sum + parseFloat(i.amount), 0);
    }

    function getMonthTotal(data) {
        const now = new Date();
        const month = now.getMonth();
        const year = now.getFullYear();
        return data.incomes
            .filter((i) => {
                const d = new Date(i.date);
                return d.getMonth() === month && d.getFullYear() === year;
            })
            .reduce((sum, i) => sum + parseFloat(i.amount), 0);
    }

    function getBestIncome(data) {
        if (data.incomes.length === 0) return 0;
        return Math.max(...data.incomes.map((i) => parseFloat(i.amount)));
    }

    function getUniqueCategories(data) {
        return new Set(data.incomes.map((i) => i.category)).size;
    }

    function getStreak(data) {
        if (data.incomes.length === 0) return 0;

        const uniqueDates = [...new Set(data.incomes.map((i) => i.date))].sort().reverse();
        if (uniqueDates.length === 0) return 0;

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const latestDate = new Date(uniqueDates[0] + 'T00:00:00');
        latestDate.setHours(0, 0, 0, 0);

        if (latestDate.getTime() !== today.getTime() && latestDate.getTime() !== yesterday.getTime()) {
            return 0;
        }

        let streak = 1;
        for (let i = 1; i < uniqueDates.length; i++) {
            const current = new Date(uniqueDates[i - 1] + 'T00:00:00');
            const prev = new Date(uniqueDates[i] + 'T00:00:00');
            const diffDays = (current - prev) / (1000 * 60 * 60 * 24);
            if (diffDays === 1) {
                streak++;
            } else {
                break;
            }
        }
        return streak;
    }

    function formatCurrency(amount) {
        return '$' + amount.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    }

    function formatDate(dateStr) {
        const d = new Date(dateStr + 'T00:00:00');
        const options = { day: 'numeric', month: 'short', year: 'numeric' };
        return d.toLocaleDateString('es-AR', options);
    }

    // ===========================
    // PARTICLES BACKGROUND
    // ===========================
    function createParticles() {
        const container = document.getElementById('particles');
        const colors = ['#f5c342', '#c084fc', '#60a5fa', '#4ade80', '#fb923c'];

        for (let i = 0; i < 25; i++) {
            const particle = document.createElement('div');
            particle.classList.add('particle');
            const size = Math.random() * 4 + 2;
            const color = colors[Math.floor(Math.random() * colors.length)];
            particle.style.width = size + 'px';
            particle.style.height = size + 'px';
            particle.style.background = color;
            particle.style.boxShadow = `0 0 ${size * 3}px ${color}`;
            particle.style.left = Math.random() * 100 + '%';
            particle.style.animationDuration = Math.random() * 15 + 15 + 's';
            particle.style.animationDelay = Math.random() * 20 + 's';
            container.appendChild(particle);
        }
    }

    // ===========================
    // MOTIVATION ROTATION
    // ===========================
    function rotateMotivation() {
        const el = document.getElementById('motivationText');
        const msg = motivationalMessages[Math.floor(Math.random() * motivationalMessages.length)];
        el.style.opacity = '0';
        setTimeout(() => {
            el.textContent = msg;
            el.style.opacity = '1';
        }, 400);
    }

    // ===========================
    // UPDATE UI
    // ===========================
    function updateStats() {
        const total = getTotal(appData);
        const monthTotal = getMonthTotal(appData);
        const best = getBestIncome(appData);
        const streak = getStreak(appData);

        animateValue('totalEarned', formatCurrency(total));
        animateValue('monthEarned', formatCurrency(monthTotal));
        animateValue('totalCount', appData.incomes.length.toString());
        animateValue('bestIncome', formatCurrency(best));
        document.getElementById('streakCount').textContent = streak;
    }

    function animateValue(elementId, newValue) {
        const el = document.getElementById(elementId);
        if (el.textContent !== newValue) {
            el.textContent = newValue;
            el.classList.add('pulse-once');
            setTimeout(() => el.classList.remove('pulse-once'), 500);
        }
    }

    function updateMilestones() {
        const grid = document.getElementById('milestonesGrid');
        grid.innerHTML = '';

        milestones.forEach((m) => {
            const unlocked = m.check(appData);
            const div = document.createElement('div');
            div.className = `milestone ${unlocked ? 'unlocked' : 'locked'}`;
            div.innerHTML = `
                <span class="milestone-icon">${m.icon}</span>
                <p class="milestone-name">${m.name}</p>
                <p class="milestone-desc">${m.desc}</p>
                ${unlocked ? '<span class="milestone-check">✅</span>' : ''}
            `;
            grid.appendChild(div);
        });
    }

    function updateHistory() {
        const list = document.getElementById('historyList');

        if (appData.incomes.length === 0) {
            list.innerHTML = '';
            list.appendChild(createEmptyState());
            return;
        }

        list.innerHTML = '';
        const sorted = [...appData.incomes].sort((a, b) => {
            if (b.date !== a.date) return b.date.localeCompare(a.date);
            return b.timestamp - a.timestamp;
        });

        sorted.forEach((income) => {
            const cat = categoryConfig[income.category] || categoryConfig.otro;
            const item = document.createElement('div');
            item.className = 'history-item';
            item.innerHTML = `
                <div class="history-cat-icon">${cat.icon}</div>
                <div class="history-info">
                    <p class="history-desc">${escapeHtml(income.description)}</p>
                    <p class="history-meta">
                        <span>${cat.label}</span>
                        <span>•</span>
                        <span>${formatDate(income.date)}</span>
                    </p>
                </div>
                <span class="history-amount">+${formatCurrency(parseFloat(income.amount))}</span>
                <button class="history-delete" data-id="${income.id}" title="Eliminar">🗑️</button>
            `;
            list.appendChild(item);
        });

        list.querySelectorAll('.history-delete').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                deleteIncome(id);
            });
        });
    }

    function createEmptyState() {
        const div = document.createElement('div');
        div.className = 'empty-state';
        div.id = 'emptyState';
        div.innerHTML = `
            <div class="empty-icon">🌱</div>
            <p class="empty-text">Aún no hay recompensas registradas</p>
            <p class="empty-sub">¡Registrá tu primer ingreso y empezá tu camino!</p>
        `;
        return div;
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // ===========================
    // CHARTS
    // ===========================
    let progressChart = null;
    let categoryChart = null;

    function updateCharts() {
        updateProgressChart();
        updateCategoryChart();
    }

    function updateProgressChart() {
        const ctx = document.getElementById('progressChart').getContext('2d');

        if (appData.incomes.length === 0) {
            if (progressChart) progressChart.destroy();
            progressChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: ['Empezá hoy'],
                    datasets: [{
                        label: 'Ingresos',
                        data: [0],
                        borderColor: '#f5c342',
                        backgroundColor: 'rgba(245, 195, 66, 0.1)',
                        fill: true,
                    }],
                },
                options: getLineChartOptions(),
            });
            return;
        }

        const sorted = [...appData.incomes].sort((a, b) => a.date.localeCompare(b.date));
        const dailyMap = {};
        sorted.forEach((inc) => {
            if (!dailyMap[inc.date]) dailyMap[inc.date] = 0;
            dailyMap[inc.date] += parseFloat(inc.amount);
        });

        const dates = Object.keys(dailyMap).sort();
        let accumulated = 0;
        const accumulatedData = dates.map((d) => {
            accumulated += dailyMap[d];
            return accumulated;
        });

        const dailyData = dates.map((d) => dailyMap[d]);

        const labels = dates.map((d) => {
            const date = new Date(d + 'T00:00:00');
            return date.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
        });

        if (progressChart) progressChart.destroy();

        progressChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Acumulado',
                        data: accumulatedData,
                        borderColor: '#f5c342',
                        backgroundColor: createGoldGradient(ctx),
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: '#f5c342',
                        pointBorderColor: '#0a0a0f',
                        pointBorderWidth: 2,
                        pointRadius: 5,
                        pointHoverRadius: 8,
                        borderWidth: 3,
                    },
                    {
                        label: 'Por día',
                        data: dailyData,
                        borderColor: '#60a5fa',
                        backgroundColor: 'rgba(96, 165, 250, 0.08)',
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: '#60a5fa',
                        pointBorderColor: '#0a0a0f',
                        pointBorderWidth: 2,
                        pointRadius: 4,
                        pointHoverRadius: 7,
                        borderWidth: 2,
                        borderDash: [5, 5],
                    },
                ],
            },
            options: getLineChartOptions(),
        });
    }

    function createGoldGradient(ctx) {
        const gradient = ctx.createLinearGradient(0, 0, 0, 280);
        gradient.addColorStop(0, 'rgba(245, 195, 66, 0.25)');
        gradient.addColorStop(0.5, 'rgba(245, 195, 66, 0.08)');
        gradient.addColorStop(1, 'rgba(245, 195, 66, 0)');
        return gradient;
    }

    function getLineChartOptions() {
        return {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { intersect: false, mode: 'index' },
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        color: '#9999b3',
                        font: { family: 'Outfit', size: 12 },
                        usePointStyle: true,
                        pointStyle: 'circle',
                        padding: 20,
                    },
                },
                tooltip: {
                    backgroundColor: 'rgba(13, 13, 26, 0.95)',
                    titleColor: '#f0f0f5',
                    bodyColor: '#9999b3',
                    borderColor: 'rgba(245, 195, 66, 0.2)',
                    borderWidth: 1,
                    cornerRadius: 12,
                    padding: 14,
                    titleFont: { family: 'Outfit', weight: '600' },
                    bodyFont: { family: 'Outfit' },
                    callbacks: {
                        label: (ctx) => ` ${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`,
                    },
                },
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.04)', drawBorder: false },
                    ticks: { color: '#5a5a77', font: { family: 'Outfit', size: 11 } },
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.04)', drawBorder: false },
                    ticks: {
                        color: '#5a5a77',
                        font: { family: 'Outfit', size: 11 },
                        callback: (v) => formatCurrency(v),
                    },
                    beginAtZero: true,
                },
            },
        };
    }

    function updateCategoryChart() {
        const ctx = document.getElementById('categoryChart').getContext('2d');

        if (appData.incomes.length === 0) {
            if (categoryChart) categoryChart.destroy();
            categoryChart = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: ['Sin datos'],
                    datasets: [{
                        data: [1],
                        backgroundColor: ['rgba(255,255,255,0.05)'],
                        borderWidth: 0,
                    }],
                },
                options: getDoughnutOptions(),
            });
            return;
        }

        const catTotals = {};
        appData.incomes.forEach((inc) => {
            if (!catTotals[inc.category]) catTotals[inc.category] = 0;
            catTotals[inc.category] += parseFloat(inc.amount);
        });

        const categories = Object.keys(catTotals);
        const labels = categories.map((c) => (categoryConfig[c] || categoryConfig.otro).label);
        const data = categories.map((c) => catTotals[c]);
        const colors = categories.map((c) => (categoryConfig[c] || categoryConfig.otro).color);

        if (categoryChart) categoryChart.destroy();

        categoryChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors.map((c) => c + '88'),
                    borderColor: colors,
                    borderWidth: 2,
                    hoverOffset: 8,
                }],
            },
            options: getDoughnutOptions(),
        });
    }

    function getDoughnutOptions() {
        return {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#9999b3',
                        font: { family: 'Outfit', size: 12 },
                        usePointStyle: true,
                        pointStyle: 'circle',
                        padding: 16,
                    },
                },
                tooltip: {
                    backgroundColor: 'rgba(13, 13, 26, 0.95)',
                    titleColor: '#f0f0f5',
                    bodyColor: '#9999b3',
                    borderColor: 'rgba(245, 195, 66, 0.2)',
                    borderWidth: 1,
                    cornerRadius: 12,
                    padding: 14,
                    titleFont: { family: 'Outfit', weight: '600' },
                    bodyFont: { family: 'Outfit' },
                    callbacks: {
                        label: (ctx) => ` ${ctx.label}: ${formatCurrency(ctx.parsed)}`,
                    },
                },
            },
        };
    }

    // ===========================
    // CONFETTI CELEBRATION
    // ===========================
    function celebrate() {
        const duration = 2500;
        const end = Date.now() + duration;
        const colors = ['#f5c342', '#ffe082', '#4ade80', '#60a5fa', '#c084fc', '#fb923c'];

        (function frame() {
            confetti({
                particleCount: 3,
                angle: 60,
                spread: 55,
                origin: { x: 0 },
                colors: colors,
            });
            confetti({
                particleCount: 3,
                angle: 120,
                spread: 55,
                origin: { x: 1 },
                colors: colors,
            });

            if (Date.now() < end) {
                requestAnimationFrame(frame);
            }
        })();
    }

    // ===========================
    // MODAL
    // ===========================
    function showSuccessModal(amount) {
        const msg = successMessages[Math.floor(Math.random() * successMessages.length)];
        document.getElementById('modalEmoji').textContent = msg.emoji;
        document.getElementById('modalTitle').textContent = msg.title;
        document.getElementById('modalMessage').textContent = msg.message;
        document.getElementById('modalAmount').textContent = '+' + formatCurrency(amount);

        const modal = document.getElementById('successModal');
        modal.classList.add('active');
        celebrate();
    }

    function hideModal() {
        document.getElementById('successModal').classList.remove('active');
    }

    // ===========================
    // SUPABASE CRUD
    // ===========================
    async function loadIncomes() {
        if (!supabase || !currentUser) return;

        const { data, error } = await supabase
            .from('incomes')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('date', { ascending: false });

        if (error) {
            console.error('Error loading incomes:', error);
            return;
        }

        appData.incomes = data || [];
        refreshAll();
    }

    async function addIncome(amount, category, description, date) {
        if (!supabase || !currentUser) return;

        const income = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
            user_id: currentUser.id,
            amount: parseFloat(amount),
            category: category,
            description: description,
            date: date,
            timestamp: Date.now(),
        };

        // Optimistic update
        appData.incomes.push(income);
        refreshAll();
        showSuccessModal(income.amount);

        const { error } = await supabase.from('incomes').insert(income);

        if (error) {
            console.error('Error adding income:', error);
            // Rollback on error
            appData.incomes = appData.incomes.filter((i) => i.id !== income.id);
            refreshAll();
        }
    }

    async function deleteIncome(id) {
        if (!supabase || !currentUser) return;

        // Optimistic update
        const backup = [...appData.incomes];
        appData.incomes = appData.incomes.filter((i) => i.id !== id);
        refreshAll();

        const { error } = await supabase
            .from('incomes')
            .delete()
            .eq('id', id)
            .eq('user_id', currentUser.id);

        if (error) {
            console.error('Error deleting income:', error);
            appData.incomes = backup;
            refreshAll();
        }
    }

    function refreshAll() {
        updateStats();
        updateMilestones();
        updateHistory();
        updateCharts();
    }

    // ===========================
    // AUTH - UI MANAGEMENT
    // ===========================
    function showLoginScreen() {
        document.getElementById('loginScreen').style.display = 'flex';
        document.getElementById('appContainer').style.display = 'none';
    }

    function showApp() {
        document.getElementById('loginScreen').style.display = 'none';
        document.getElementById('appContainer').style.display = 'block';

        // Update user info in header
        if (currentUser) {
            const email = currentUser.email || '';
            document.getElementById('userEmail').textContent = email;
            const initials = email.charAt(0).toUpperCase();
            document.getElementById('userAvatar').textContent = initials;
        }
    }

    function showAuthError(message) {
        const errorDiv = document.getElementById('authError');
        const errorText = document.getElementById('authErrorText');
        errorText.textContent = message;
        errorDiv.style.display = 'block';
    }

    function hideAuthError() {
        document.getElementById('authError').style.display = 'none';
    }

    function setAuthLoading(loading) {
        const btnLogin = document.getElementById('btnLogin');
        const btnRegister = document.getElementById('btnRegister');
        btnLogin.disabled = loading;
        btnRegister.disabled = loading;
        btnLogin.querySelector('span').textContent = loading ? 'Entrando...' : 'Entrar 🚀';
        btnRegister.querySelector('span').textContent = loading ? 'Creando...' : 'Crear Cuenta ✨';
    }

    // ===========================
    // AUTH - SUPABASE
    // ===========================
    async function handleLogin(email, password) {
        hideAuthError();
        setAuthLoading(true);

        const { data, error } = await supabase.auth.signInWithPassword({
            email: email,
            password: password,
        });

        setAuthLoading(false);

        if (error) {
            const msg = error.message === 'Invalid login credentials'
                ? 'Email o contraseña incorrectos'
                : error.message;
            showAuthError(msg);
            return;
        }

        // Auth state change listener will handle the rest
    }

    async function handleRegister(email, password) {
        hideAuthError();
        setAuthLoading(true);

        const { data, error } = await supabase.auth.signUp({
            email: email,
            password: password,
        });

        setAuthLoading(false);

        if (error) {
            showAuthError(error.message);
            return;
        }

        // Check if email confirmation is required
        if (data.user && data.user.identities && data.user.identities.length === 0) {
            showAuthError('Este email ya está registrado. Intentá iniciar sesión.');
            return;
        }

        if (data.session) {
            // Auto-logged in (email confirmation disabled)
            // Auth state change listener will handle the rest
        } else {
            // Email confirmation required
            showAuthError('✉️ Te enviamos un email de confirmación. Revisá tu bandeja de entrada.');
        }
    }

    async function handleLogout() {
        await supabase.auth.signOut();
        currentUser = null;
        appData = { incomes: [] };
        showLoginScreen();
    }

    // ===========================
    // AUTH TABS
    // ===========================
    function initAuthTabs() {
        const tabLogin = document.getElementById('tabLogin');
        const tabRegister = document.getElementById('tabRegister');
        const loginForm = document.getElementById('loginForm');
        const registerForm = document.getElementById('registerForm');

        tabLogin.addEventListener('click', () => {
            tabLogin.classList.add('active');
            tabRegister.classList.remove('active');
            loginForm.style.display = 'flex';
            registerForm.style.display = 'none';
            hideAuthError();
        });

        tabRegister.addEventListener('click', () => {
            tabRegister.classList.add('active');
            tabLogin.classList.remove('active');
            registerForm.style.display = 'flex';
            loginForm.style.display = 'none';
            hideAuthError();
        });
    }

    // ===========================
    // FORM HANDLING
    // ===========================
    function initForms() {
        // Login form
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value.trim();
            const password = document.getElementById('loginPassword').value;
            if (email && password) handleLogin(email, password);
        });

        // Register form
        document.getElementById('registerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('registerEmail').value.trim();
            const password = document.getElementById('registerPassword').value;
            const confirm = document.getElementById('registerPasswordConfirm').value;

            if (password !== confirm) {
                showAuthError('Las contraseñas no coinciden');
                return;
            }
            if (password.length < 6) {
                showAuthError('La contraseña debe tener al menos 6 caracteres');
                return;
            }
            if (email && password) handleRegister(email, password);
        });

        // Income form
        const incomeForm = document.getElementById('incomeForm');
        const dateInput = document.getElementById('incomeDate');
        const today = new Date();
        dateInput.value = today.toISOString().split('T')[0];

        incomeForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const amount = document.getElementById('incomeAmount').value;
            const category = document.getElementById('incomeCategory').value;
            const description = document.getElementById('incomeDescription').value;
            const date = document.getElementById('incomeDate').value;

            if (!amount || !category || !description || !date) return;

            addIncome(amount, category, description, date);

            document.getElementById('incomeAmount').value = '';
            document.getElementById('incomeCategory').value = '';
            document.getElementById('incomeDescription').value = '';
            dateInput.value = today.toISOString().split('T')[0];
            document.getElementById('incomeAmount').focus();
        });

        // Logout
        document.getElementById('btnLogout').addEventListener('click', handleLogout);
    }

    // ===========================
    // MODAL CLOSE
    // ===========================
    function initModal() {
        document.getElementById('btnModalClose').addEventListener('click', hideModal);
        document.getElementById('successModal').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) hideModal();
        });
    }

    // ===========================
    // INIT
    // ===========================
    async function init() {
        createParticles();

        const supabaseReady = initSupabase();
        if (!supabaseReady) return;

        initAuthTabs();
        initForms();
        initModal();

        // Listen for auth state changes
        supabase.auth.onAuthStateChange(async (event, session) => {
            if (session && session.user) {
                currentUser = session.user;
                showApp();
                await loadIncomes();
                rotateMotivation();
            } else {
                currentUser = null;
                showLoginScreen();
            }
        });

        // Check existing session
        const { data: { session } } = await supabase.auth.getSession();
        if (session && session.user) {
            currentUser = session.user;
            showApp();
            await loadIncomes();
        } else {
            showLoginScreen();
        }

        // Rotate motivational message
        rotateMotivation();
        setInterval(rotateMotivation, 10000);
    }

    // Start
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
