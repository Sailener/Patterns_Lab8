import { useState, useEffect } from 'react'
import './index.css'

const API_URL = '/api/users'

function UsersTable({ users, onWarn, onDelete, showDelete }) {
  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            <th>Позивний</th>
            <th>Рівень (Role)</th>
            <th>Warns</th>
            <th>Дії</th>
          </tr>
        </thead>
        <tbody>
          {users.map(u => (
            <tr key={u.id}>
              <td>{u.name}</td>
              <td>{u.role}</td>
              <td style={{ color: u.warnings > 0 ? '#ff5252' : 'inherit', fontWeight: 'bold' }}>{u.warnings}</td>
              <td>
                <div className="action-buttons">
                  <button className="action-btn warn" onClick={() => onWarn(u.name)}>Warn</button>
                  {showDelete && <button className="action-btn del" onClick={() => onDelete(u.name)}>Del</button>}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function UserPage() {
  const [myName, setMyName] = useState('')
  const [info, setInfo] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')

  const checkStatus = async () => {
    if (!myName) return setErrorMsg("Помилка: Введіть позивний.")
    const res = await fetch(`${API_URL}/${myName}`)
    const data = await res.json()
    if (data.length > 0) {
      setInfo(data[0])
      setErrorMsg('')
    } else {
      setInfo(null)
      setErrorMsg("Суб'єкта не знайдено в базі даних.")
    }
  }

  return (
    <div className="module-card">
      <h2>Термінал Оператора</h2>
      <div className="control-row">
        <input type="text" placeholder="Введіть свій позивний..." value={myName} onChange={e => setMyName(e.target.value)} />
        <button className="cmd-btn" onClick={checkStatus}>Сканувати доступ</button>
      </div>
      {errorMsg && <p className="error-text">{errorMsg}</p>}
      {info && (
        <div className="monitor-box">
          <p> ID: {info.name}</p>
          <p> Role: {info.role}</p>
          <p> Порушення: {info.warnings}</p>
        </div>
      )}
    </div>
  )
}

function AdminPage({ setLog }) {
  const [users, setUsers] = useState([])

  const loadUsers = async () => {
    const res = await fetch(API_URL)
    const data = await res.json()
    setUsers(data)
  }

  useEffect(() => { loadUsers() }, [])

  const giveWarning = async (name) => {
    await fetch(`${API_URL}/warn`, { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ name }) })
    setLog(`[УВАГА] Зафіксовано порушення для суб'єкта: ${name}`)
    loadUsers()
  }

  return (
    <div className="module-card">
      <h2>Модуль Модерації</h2>
      <UsersTable users={users} onWarn={giveWarning} showDelete={false} />
    </div>
  )
}

function SuperAdminPage({ setLog }) {
  const [users, setUsers] = useState([])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('USER')

  const loadUsers = async () => {
    const res = await fetch(API_URL)
    const data = await res.json()
    setUsers(data)
  }

  useEffect(() => { loadUsers() }, [])

  const addUser = async () => {
    if (!name || !email) return setLog("[ПОМИЛКА] Заповніть усі поля.")
    await fetch(API_URL, { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ name, email, role }) })
    setLog(`[СИСТЕМА] Профіль ${name} активовано.`)
    setName(''); setEmail(''); loadUsers()
  }

  const deleteUser = async (userName) => {
    await fetch(`${API_URL}/${userName}`, { method: 'DELETE' })
    setLog(`[СИСТЕМА] Доступ для ${userName} анульовано.`)
    loadUsers()
  }

  const giveWarning = async (userName) => {
    await fetch(`${API_URL}/warn`, { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ name: userName }) })
    setLog(`[УВАГА] Попередження для: ${userName}`)
    loadUsers()
  }

  return (
    <div className="module-card">
      <h2>Root: Керування системою</h2>
      <div className="control-row">
        <input type="text" placeholder="Позивний" value={name} onChange={e => setName(e.target.value)} />
        <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
        <select value={role} onChange={e => setRole(e.target.value)}>
          <option value="USER">ОПЕРАТОР (USER)</option>
          <option value="ADMIN">АДМІНІСТРАТОР (ADMIN)</option>
          <option value="SUPER_ADMIN">ГОЛОВНИЙ АДМІН (SUPER_ADMIN)</option>
        </select>
        <button className="cmd-btn" onClick={addUser}>Створити суб'єкта</button>
      </div>
      <UsersTable users={users} onWarn={giveWarning} onDelete={deleteUser} showDelete={true} />
    </div>
  )
}

export default function App() {
  const [currentRole, setCurrentRole] = useState('USER')
  const [log, setLog] = useState('Очікування вказівок...')

  return (
    <div className="app-shell">
      <h1>Система Контролю Доступу</h1>
      <p className="subtitle"> Практична 8 | Ростислав</p>

      <div className="role-selector">
        <button className={currentRole === 'USER' ? 'active' : ''} onClick={() => setCurrentRole('USER')}>USER</button>
        <button className={currentRole === 'ADMIN' ? 'active' : ''} onClick={() => setCurrentRole('ADMIN')}>ADMIN</button>
        <button className={currentRole === 'SUPER_ADMIN' ? 'active' : ''} onClick={() => setCurrentRole('SUPER_ADMIN')}>SUPER_ADMIN</button>
      </div>

      <div className="view-container">
        {currentRole === 'USER' && <UserPage />}
        {currentRole === 'ADMIN' && <AdminPage setLog={setLog} />}
        {currentRole === 'SUPER_ADMIN' && <SuperAdminPage setLog={setLog} />}
      </div>

      {currentRole !== 'USER' && (
        <div className="module-card log-section">
          <h3>Термінал:</h3>
          <div className="monitor-box">{log}</div>
        </div>
      )}
    </div>
  )
}