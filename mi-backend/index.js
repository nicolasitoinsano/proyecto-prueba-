const express = require('express')
const mysql   = require('mysql2')
const bcrypt  = require('bcryptjs')
const cors    = require('cors')

const app = express()
app.use(cors())
app.use(express.json())


const db = mysql.createConnection({
  host:     'localhost',
  user:     'root',       
  password: '',          
  database: 'proyectop'
})

db.connect(err => {
  if (err) console.log('Error DB:', err)
  else console.log('✅ Conectado a MySQL')
})


app.post('/register', async (req, res) => {
  const { nombre, email, password } = req.body
  const hash = await bcrypt.hash(password, 10)
  db.query(
    'INSERT INTO usuarios (nombre, email, password) VALUES (?, ?, ?)',
    [nombre, email, hash],
    (err, result) => {
      if (err) return res.status(400).json({ error: 'Email ya existe' })
      res.json({ mensaje: 'Usuario creado', id: result.insertId })
    }
  )
})


app.post('/login', (req, res) => {
  const { email, password } = req.body
  db.query('SELECT * FROM usuarios WHERE email = ?', [email], async (err, rows) => {
    if (err || rows.length === 0)
      return res.status(401).json({ error: 'Usuario no encontrado' })
    const valido = await bcrypt.compare(password, rows[0].password)
    if (!valido) return res.status(401).json({ error: 'Contraseña incorrecta' })
    res.json({ mensaje: 'Login exitoso', usuario: rows[0] })
  })
})


app.get('/usuarios', (req, res) => {
  db.query('SELECT id, nombre, email, created_at FROM usuarios', (err, rows) => {
    if (err) return res.status(500).json({ error: err })
    res.json(rows)
  })
})

app.listen(3000, () => console.log('🚀 Servidor en http://localhost:3000'))