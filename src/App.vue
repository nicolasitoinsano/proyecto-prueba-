<template>
  <div class="app">

    <!-- MATRIX RAIN -->
    <canvas ref="matrixCanvas" class="matrix-bg"></canvas>

    <!-- LOGIN / REGISTER -->
    <div class="auth" v-if="!sesion">
      <div class="card" :class="{ shake: shaking }">
        <div class="corner tl"></div>
        <div class="corner tr"></div>
        <div class="corner bl"></div>
        <div class="corner br"></div>

        <div class="glitch-title" :data-text="modo === 'login' ? 'ACCESO AL SISTEMA' : 'NUEVO USUARIO'">
          {{ modo === 'login' ? 'ACCESO AL SISTEMA' : 'NUEVO USUARIO' }}
        </div>

        <div class="typing-sub">{{ typedText }}<span class="cursor">█</span></div>

        <div class="divider"></div>

        <div class="field" v-if="modo === 'register'">
          <label>▸ IDENTIFICACIÓN</label>
          <input v-model="formNombre" placeholder="Nombre completo" @focus="playBeep" />
        </div>

        <div class="field">
          <label>▸ CORREO</label>
          <input v-model="formEmail" placeholder="usuario@sistema.com" type="email"
            @focus="playBeep" @keyup.enter="modo === 'login' ? login() : register()" />
        </div>

        <div class="field">
          <label>▸ CLAVE DE ACCESO</label>
          <input v-model="formPassword" placeholder="••••••••••" type="password"
            @focus="playBeep" @keyup.enter="modo === 'login' ? login() : register()" />
        </div>

        <!-- Barra de fuerza de contraseña -->
        <div class="strength-wrap" v-if="formPassword.length > 0">
          <span class="strength-label">FUERZA: {{ strengthLabel }}</span>
          <div class="strength-bar">
            <div class="strength-fill" :style="{ width: strengthPct + '%', background: strengthColor }"></div>
          </div>
        </div>

        <div class="msg error" v-if="validationMsg">⚠ {{ validationMsg }}</div>

        <button class="btn-main" @click="modo === 'login' ? login() : register()" :disabled="loading">
          <span v-if="!loading">{{ modo === 'login' ? '[ INICIAR SESIÓN ]' : '[ REGISTRARSE ]' }}</span>
          <span v-else class="loading-dots">PROCESANDO<span>.</span><span>.</span><span>.</span></span>
        </button>

        <button class="btn-switch" @click="cambiarModo">
          {{ modo === 'login' ? '→ ¿No tienes cuenta? Crear una' : '→ ¿Ya tienes cuenta? Inicia sesión' }}
        </button>

        <div class="msg error"   v-if="errorMsg && !errorMsg.includes('✅')">⚠ {{ errorMsg }}</div>
        <div class="msg success" v-if="errorMsg && errorMsg.includes('✅')">✔ {{ errorMsg }}</div>
      </div>
    </div>

    <!-- DASHBOARD -->
    <div v-else class="dashboard">

      <nav class="navbar">
        <div class="nav-left">
          <span class="status-dot"></span>
          <span class="nav-title">SISTEMA ACTIVO</span>
        </div>
        <div class="nav-right">
          <span class="nav-user">USR: <strong>{{ sesion.nombre.toUpperCase() }}</strong></span>
          <button class="btn-logout" @click="logout">[ SALIR ]</button>
        </div>
      </nav>

      <div class="main">

        <div class="welcome-banner">
          BIENVENIDO AL PANEL, <span class="highlight">{{ sesion.nombre.toUpperCase() }}</span>
          <span class="blink-tag"> █</span>
        </div>

        <!-- Stats animadas -->
        <div class="stats">
          <div class="stat" v-for="s in statsData" :key="s.label">
            <div class="stat-icon">{{ s.icon }}</div>
            <div class="stat-label">{{ s.label }}</div>
            <div class="stat-val">{{ s.val }}</div>
          </div>
        </div>

        <div class="toolbar">
          <div class="search-wrap">
            <span>⌕</span>
            <input class="search" v-model="busqueda" placeholder="Buscar usuario..." @input="playBeep" />
          </div>
          <div class="result-count">{{ filtrados.length }} / {{ usuarios.length }} registros</div>
        </div>

        <div class="table-wrap">
          <div class="table-top-bar">
            <span>▸ BASE DE DATOS: <strong>authdb.usuarios</strong></span>
            <span class="live-tag">● LIVE</span>
          </div>

          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>NOMBRE</th>
                <th>EMAIL</th>
                <th>REGISTRO</th>
                <th>ESTADO</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(u, i) in filtrados" :key="u.id"
                  :style="{ animationDelay: i * 0.05 + 's' }"
                  class="row-enter">
                <td class="id-cell">#{{ String(u.id).padStart(3,'0') }}</td>
                <td>
                  <span class="avatar">{{ u.nombre[0].toUpperCase() }}</span>
                  {{ u.nombre }}
                </td>
                <td class="email-cell">{{ u.email }}</td>
                <td>{{ new Date(u.created_at).toLocaleDateString() }}</td>
                <td><span class="badge-on">● ACTIVO</span></td>
              </tr>
              <tr v-if="filtrados.length === 0">
                <td colspan="5" class="empty">— SIN RESULTADOS PARA "{{ busqueda }}" —</td>
              </tr>
            </tbody>
          </table>
        </div>

      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'

// ─── ESTADO ───
const usuarios     = ref([])
const sesion       = ref(JSON.parse(localStorage.getItem('sesion') || 'null'))
const formNombre   = ref('')
const formEmail    = ref('')
const formPassword = ref('')
const errorMsg      = ref('')
const validationMsg = ref('')
const busqueda      = ref('')
const modo          = ref('login')
const loading       = ref(false)
const shaking       = ref(false)
const typedText    = ref('')
const matrixCanvas = ref(null)

// ─── MATRIX RAIN ───
let matrixInterval = null
onMounted(() => {
  const canvas = matrixCanvas.value
  const ctx = canvas.getContext('2d')
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  const cols = Math.floor(canvas.width / 20)
  const drops = Array(cols).fill(1)
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*(){}[]<>/?'

  matrixInterval = setInterval(() => {
    ctx.fillStyle = 'rgba(5,10,14,0.05)'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#00e5ff22'
    ctx.font = '14px monospace'
    drops.forEach((y, i) => {
      const char = chars[Math.floor(Math.random() * chars.length)]
      ctx.fillText(char, i * 20, y * 20)
      if (y * 20 > canvas.height && Math.random() > 0.975) drops[i] = 0
      drops[i]++
    })
  }, 50)

  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
  })

  // Efecto typing
  startTyping()

  if (sesion.value) cargarUsuarios()
})

onUnmounted(() => clearInterval(matrixInterval))

// ─── TYPING EFFECT ───
const messages = ['Ingresa tus credenciales...', 'Sistema seguro v2.0', 'Bienvenido de vuelta...']
let msgIdx = 0, charIdx = 0, typingInterval = null

function startTyping() {
  clearInterval(typingInterval)
  typedText.value = ''
  charIdx = 0
  typingInterval = setInterval(() => {
    const msg = messages[msgIdx % messages.length]
    if (charIdx < msg.length) {
      typedText.value += msg[charIdx++]
    } else {
      clearInterval(typingInterval)
      setTimeout(() => {
        msgIdx++
        startTyping()
      }, 2000)
    }
  }, 60)
}

watch(modo, startTyping)

// ─── SONIDO BEEP (Web Audio) ───
function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.05, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.1)
  } catch(e) {}
}

// ─── FUERZA DE CONTRASEÑA ───
const strengthPct = computed(() => {
  const p = formPassword.value
  if (!p) return 0
  let score = 0
  if (p.length >= 6)  score += 25
  if (p.length >= 10) score += 25
  if (/[A-Z]/.test(p)) score += 25
  if (/[0-9!@#$%]/.test(p)) score += 25
  return score
})

const strengthLabel = computed(() => {
  const s = strengthPct.value
  if (s <= 25) return 'DÉBIL'
  if (s <= 50) return 'REGULAR'
  if (s <= 75) return 'BUENA'
  return 'FUERTE'
})

const strengthColor = computed(() => {
  const s = strengthPct.value
  if (s <= 25) return '#ff4466'
  if (s <= 50) return '#ffaa00'
  if (s <= 75) return '#00e5ff'
  return '#00ff88'
})

// ─── STATS ───
const statsData = computed(() => [
  { icon: '👥', label: 'USUARIOS', val: usuarios.value.length },
  { icon: '🟢', label: 'SESIÓN',   val: 'ACTIVA' },
  { icon: '🔒', label: 'SISTEMA',  val: 'SEGURO' },
])

// ─── API ───
async function cargarUsuarios() {
  const res = await fetch('http://localhost:3000/usuarios')
  usuarios.value = await res.json()
}

async function login() {
  validationMsg.value = ''
  errorMsg.value = ''
  if (!formEmail.value || !formPassword.value) {
    validationMsg.value = 'Debes llenar todos los campos antes de continuar'
    shaking.value = true
    setTimeout(() => shaking.value = false, 400)
    return
  }
  loading.value = true
  playBeep()
  try {
    const res = await fetch('http://localhost:3000/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: formEmail.value, password: formPassword.value })
    })
    const data = await res.json()
    if (!res.ok) {
      shaking.value = true
      setTimeout(() => shaking.value = false, 400)
      return errorMsg.value = data.error
    }
    sesion.value = data.usuario
    localStorage.setItem('sesion', JSON.stringify(data.usuario))
    cargarUsuarios()
  } catch (e) {
    errorMsg.value = 'Error al conectar con el servidor'
  } finally {
    loading.value = false
  }
}

async function register() {
  validationMsg.value = ''
  errorMsg.value = ''
  if (!formNombre.value || !formEmail.value || !formPassword.value) {
    validationMsg.value = 'Debes llenar todos los campos antes de continuar'
    shaking.value = true
    setTimeout(() => shaking.value = false, 400)
    return
  }
  loading.value = true
  playBeep()
  try {
    const res = await fetch('http://localhost:3000/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: formNombre.value, email: formEmail.value, password: formPassword.value })
    })
    const data = await res.json()
    if (!res.ok) return errorMsg.value = data.error
    errorMsg.value = '✅ Registrado! Ahora inicia sesión'
    modo.value = 'login'
    formNombre.value = ''
    formEmail.value = ''
    formPassword.value = ''
  } catch (e) {
    errorMsg.value = 'Error al conectar con el servidor'
  } finally {
    loading.value = false
  }
}

function logout() {
  playBeep()
  sesion.value = null
  localStorage.removeItem('sesion')
  usuarios.value = []
}

function cambiarModo() {
  playBeep()
  modo.value = modo.value === 'login' ? 'register' : 'login'
  errorMsg.value = ''
  validationMsg.value = ''
  formNombre.value = ''
  formEmail.value = ''
  formPassword.value = ''
}

const filtrados = computed(() => {
  const q = busqueda.value.toLowerCase()
  if (!q) return usuarios.value
  return usuarios.value.filter(u =>
    u.nombre.toLowerCase().includes(q) ||
    u.email.toLowerCase().includes(q)
  )
})
</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Orbitron:wght@400;700;900&display=swap');

* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  font-family: 'Share Tech Mono', monospace;
  background: #050a0e;
  color: #00e5ff;
  min-height: 100vh;
  overflow-x: hidden;
}

/* Matrix canvas */
.matrix-bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

.app { position: relative; z-index: 1; }

/* ─── AUTH ─── */
.auth {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.card {
  position: relative;
  background: rgba(5,10,14,.92);
  border: 1px solid #00e5ff44;
  padding: 44px 38px;
  width: 100%;
  max-width: 420px;
  backdrop-filter: blur(12px);
  transition: transform .1s;
}

.card.shake {
  animation: shake .4s ease;
}

@keyframes shake {
  0%,100% { transform: translateX(0); }
  20%      { transform: translateX(-10px); }
  40%      { transform: translateX(10px); }
  60%      { transform: translateX(-6px); }
  80%      { transform: translateX(6px); }
}

/* Esquinas */
.corner {
  position: absolute;
  width: 16px; height: 16px;
  border-color: #00e5ff;
  border-style: solid;
}
.tl { top: 0; left: 0;  border-width: 2px 0 0 2px; }
.tr { top: 0; right: 0; border-width: 2px 2px 0 0; }
.bl { bottom: 0; left: 0;  border-width: 0 0 2px 2px; }
.br { bottom: 0; right: 0; border-width: 0 2px 2px 0; }

/* Glitch title */
.glitch-title {
  font-family: 'Orbitron', monospace;
  font-size: 18px;
  font-weight: 900;
  letter-spacing: 3px;
  color: #00e5ff;
  position: relative;
  margin-bottom: 8px;
  animation: glitch 4s infinite;
}

.glitch-title::before,
.glitch-title::after {
  content: attr(data-text);
  position: absolute;
  top: 0; left: 0;
  width: 100%;
}

.glitch-title::before {
  color: #ff4466;
  clip-path: polygon(0 0, 100% 0, 100% 40%, 0 40%);
  animation: glitch-top 4s infinite;
}

.glitch-title::after {
  color: #00ff88;
  clip-path: polygon(0 60%, 100% 60%, 100% 100%, 0 100%);
  animation: glitch-bot 4s infinite;
}

@keyframes glitch {
  0%,90%,100% { transform: none; }
  92% { transform: skew(-1deg); }
  94% { transform: skew(1deg); }
}

@keyframes glitch-top {
  0%,90%,100% { transform: none; opacity: 0; }
  92% { transform: translateX(-3px); opacity: 1; }
  94% { transform: translateX(3px); opacity: 1; }
}

@keyframes glitch-bot {
  0%,90%,100% { transform: none; opacity: 0; }
  93% { transform: translateX(3px); opacity: 1; }
  95% { transform: translateX(-3px); opacity: 1; }
}

.typing-sub {
  font-size: 12px;
  color: #00e5ff88;
  margin-bottom: 20px;
  min-height: 18px;
}

.cursor {
  animation: blink-cursor .7s step-end infinite;
  color: #00e5ff;
}

@keyframes blink-cursor {
  0%,100% { opacity: 1; } 50% { opacity: 0; }
}

.divider {
  height: 1px;
  background: linear-gradient(90deg, #00e5ff55, transparent);
  margin-bottom: 22px;
}

.field { margin-bottom: 14px; }

.field label {
  display: block;
  font-size: 11px;
  color: #00e5ff88;
  letter-spacing: 2px;
  margin-bottom: 5px;
}

.field input {
  width: 100%;
  background: rgba(0,229,255,.03);
  border: 1px solid #00e5ff22;
  border-left: 2px solid #00e5ff;
  padding: 11px 14px;
  color: #00e5ff;
  font-family: 'Share Tech Mono', monospace;
  font-size: 14px;
  outline: none;
  transition: all .2s;
}

.field input::placeholder { color: #00e5ff33; }

.field input:focus {
  background: rgba(0,229,255,.07);
  border-color: #00e5ff;
  box-shadow: 0 0 16px rgba(0,229,255,.2), inset 0 0 8px rgba(0,229,255,.05);
}

/* Fuerza contraseña */
.strength-wrap { margin-bottom: 14px; }
.strength-label { font-size: 11px; color: #00e5ff88; letter-spacing: 2px; display: block; margin-bottom: 5px; }
.strength-bar { height: 4px; background: #00e5ff11; border-radius: 2px; overflow: hidden; }
.strength-fill { height: 100%; transition: width .4s, background .4s; border-radius: 2px; }

/* Botón principal */
.btn-main {
  width: 100%;
  margin-top: 6px;
  padding: 14px;
  background: transparent;
  border: 1px solid #00e5ff;
  color: #00e5ff;
  font-family: 'Orbitron', monospace;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 2px;
  cursor: pointer;
  transition: all .2s;
  position: relative;
  overflow: hidden;
}

.btn-main::before {
  content: '';
  position: absolute;
  inset: 0;
  background: #00e5ff;
  transform: translateX(-100%);
  transition: transform .3s;
  z-index: 0;
}

.btn-main:hover::before { transform: translateX(0); }
.btn-main:hover { color: #050a0e; box-shadow: 0 0 20px rgba(0,229,255,.4); }
.btn-main span { position: relative; z-index: 1; }
.btn-main:disabled { opacity: .6; cursor: not-allowed; }

/* Loading dots */
.loading-dots span {
  animation: dot-blink 1.2s infinite;
  opacity: 0;
}
.loading-dots span:nth-child(2) { animation-delay: .2s; }
.loading-dots span:nth-child(3) { animation-delay: .4s; }

@keyframes dot-blink {
  0%,80%,100% { opacity: 0; } 40% { opacity: 1; }
}

.btn-switch {
  width: 100%;
  margin-top: 10px;
  background: transparent;
  border: 1px solid #00e5ff55;
  color: #00e5ffcc;
  font-family: 'Share Tech Mono', monospace;
  font-size: 12px;
  padding: 10px;
  cursor: pointer;
  transition: all .2s;
  letter-spacing: 1px;
}

.btn-switch:hover { border-color: #00e5ff; color: #00e5ff; background: rgba(0,229,255,.08); }

.msg {
  margin-top: 12px;
  padding: 10px 14px;
  font-size: 12px;
  letter-spacing: 1px;
  border-left: 2px solid;
}
.error   { color: #ff4466; border-color: #ff4466; background: rgba(255,68,102,.08); }
.success { color: #00ff88; border-color: #00ff88; background: rgba(0,255,136,.08); }

/* ─── DASHBOARD ─── */
.dashboard { min-height: 100vh; animation: fadeIn .5s ease forwards; }

@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

.navbar {
  background: #050a0e;
  border-bottom: 1px solid #00e5ff22;
  padding: 0 32px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  backdrop-filter: blur(10px);
  position: sticky;
  top: 0;
  z-index: 10;
}

.nav-left { display: flex; align-items: center; gap: 10px; }

.status-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  background: #00ff88;
  box-shadow: 0 0 10px #00ff88;
  animation: pulse-dot 2s infinite;
}

@keyframes pulse-dot {
  0%,100% { box-shadow: 0 0 4px #00ff88; }
  50%      { box-shadow: 0 0 16px #00ff88; }
}

.nav-title {
  font-family: 'Orbitron', monospace;
  font-size: 11px;
  letter-spacing: 3px;
}

.nav-right { display: flex; align-items: center; gap: 16px; }

.nav-user { font-size: 12px; color: #00e5ff88; letter-spacing: 1px; }
.nav-user strong { color: #00e5ff; }

.btn-logout {
  background: transparent;
  border: 1px solid #ff4466;
  color: #ff4466;
  background: rgba(255,68,102,.1);
  font-family: 'Share Tech Mono', monospace;
  font-size: 12px;
  padding: 6px 14px;
  cursor: pointer;
  letter-spacing: 1px;
  transition: all .2s;
}

.btn-logout:hover { background: rgba(255,68,102,.15); border-color: #ff4466; box-shadow: 0 0 10px rgba(255,68,102,.3); }

.main { max-width: 1000px; margin: 0 auto; padding: 32px 28px; background: #050a0e; min-height: calc(100vh - 56px); }

/* Banner bienvenida */
.welcome-banner {
  font-family: 'Orbitron', monospace;
  font-size: 13px;
  letter-spacing: 2px;
  color: #00e5ff;
  margin-bottom: 24px;
  padding: 12px 18px;
  border-left: 3px solid #00e5ff;
  background: #0a2030;
}

.highlight { color: #00e5ff; }

.blink-tag {
  animation: blink-cursor .7s step-end infinite;
  color: #00e5ff;
}

/* Stats */
.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  margin-bottom: 24px;
}

.stat {
  background: #0a2030;
  border: 1px solid #00e5ff;
  border-top: 2px solid #00e5ff;
  padding: 18px 20px;
  transition: all .2s;
  cursor: default;
}

.stat:hover {
  background: rgba(0,229,255,.08);
  box-shadow: 0 0 20px rgba(0,229,255,.1);
  transform: translateY(-2px);
}

.stat-icon { font-size: 22px; margin-bottom: 6px; }
.stat-label { font-size: 10px; color: #00e5ffbb; letter-spacing: 3px; margin-bottom: 6px; }
.stat-val { font-family: 'Orbitron', monospace; font-size: 20px; font-weight: 700; }

/* Toolbar */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
}

.search-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  border: 1px solid #00e5ff33;
  border-left: 2px solid #00e5ff;
  padding: 0 14px;
  transition: all .2s;
}

.search-wrap:focus-within {
  box-shadow: 0 0 14px rgba(0,229,255,.15);
  background: rgba(0,229,255,.04);
}

.search {
  background: transparent;
  border: none;
  padding: 10px 0;
  color: #00e5ff;
  font-family: 'Share Tech Mono', monospace;
  font-size: 14px;
  outline: none;
  width: 240px;
}

.search::placeholder { color: #00e5ff33; }

.result-count { font-size: 11px; color: #00e5ff55; letter-spacing: 2px; }

/* Tabla */
.table-wrap {
  border: 2px solid #00e5ff;
  overflow: hidden;
}

.table-top-bar {
  background: #0a2030;
  border-bottom: 1px solid #00e5ff44;
  padding: 10px 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #00e5ff;
  letter-spacing: 1px;
}

.live-tag { color: #00ff88; animation: pulse-dot 1.5s infinite; font-size: 11px; }

table { width: 100%; border-collapse: collapse; }

thead th {
  padding: 12px 18px;
  text-align: left;
  font-size: 10px;
  letter-spacing: 3px;
  color: #00e5ffcc;
  font-family: 'Orbitron', monospace;
  border-bottom: 1px solid #00e5ff44;
  background: rgba(0,40,60,.6);
}

.row-enter {
  animation: row-in .4s ease both;
}

@keyframes row-in {
  from { opacity: 0; transform: translateX(-10px); }
  to   { opacity: 1; transform: translateX(0); }
}
.row-enter { opacity: 1 !important; }

tbody tr {
  background: #050f18;
  border-bottom: 1px solid #00e5ff44;
  transition: background .15s;
}

tbody tr:last-child { border-bottom: none; }
tbody tr:hover { background: rgba(0,229,255,.06); }

tbody td { padding: 13px 18px; font-size: 13px; color: #e0f7ff; }

.id-cell { color: #00e5ffaa; font-size: 12px; }
.email-cell { color: #00e5ffaa; }

.avatar {
  display: inline-flex;
  width: 26px; height: 26px;
  border-radius: 4px;
  background: rgba(0,229,255,.15);
  border: 1px solid #00e5ff44;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  color: #00e5ff;
  margin-right: 8px;
  vertical-align: middle;
}

.badge-on {
  font-size: 11px;
  color: #00ff88;
  letter-spacing: 1px;
}

.empty {
  text-align: center;
  padding: 36px;
  color: #00e5ff22;
  letter-spacing: 3px;
  font-size: 13px;
}
</style>
