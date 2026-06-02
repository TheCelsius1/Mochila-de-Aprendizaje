import { useState, useEffect } from 'react'
import { LogIn, BookOpen, PlusCircle, LogOut } from 'lucide-react'
import { auth, db, googleProvider, signInWithPopup, signOut, collection, addDoc, serverTimestamp, query, where, onSnapshot } from './firebase'
import './App.css'

const CLASSES = ['1º ESO A', '1º ESO B', '2º ESO A', '2º ESO B', '3º ESO A', '3º ESO B', '4º ESO A', '4º ESO B']
const OPTIONS = ['Debate / entrevista', 'Exposición oral / gráfica', 'Gamificación', 'Resolución de problemas', 'Visual thinking']

function App() {
  const [user, setUser] = useState(null)
  const [activeTab, setActiveTab] = useState('add') // 'add' or 'classes'
  const [loadingAuth, setLoadingAuth] = useState(true)

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
      setLoadingAuth(false);
    });
    return unsubscribe;
  }, [])
  
  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      // Opcional: filtro de dominio para más adelante
      // if (!result.user.email.endsWith('@nuestrasenoradegador.es')) {
      //   await signOut(auth);
      //   alert("Correo no permitido. Solo se admite el dominio del instituto.");
      // }
    } catch (error) {
      console.error("Error al iniciar sesión", error);
      alert("Hubo un problema al iniciar sesión. Inténtalo de nuevo.");
    }
  }

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error al cerrar sesión", error);
    }
  }

  if (loadingAuth) {
    return (
      <div className="login-container">
        <div className="glass-panel" style={{padding: '2rem', textAlign: 'center'}}>
          <p>Cargando aplicación...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="login-container animate-fade-in">
        <div className="glass-panel login-box">
          <div className="logo-container">
            <BookOpen size={48} color="var(--accent-primary)" />
          </div>
          <h1>Mochila de Aprendizaje</h1>
          <p>Inicia sesión para continuar</p>
          <button className="btn-primary login-btn" onClick={handleLogin}>
            <LogIn size={20} />
            Continuar con Google
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="app-container">
      <nav className="glass-panel navbar">
        <div className="nav-brand">
          <BookOpen size={24} color="var(--accent-primary)" />
          <span>Mochila Aprendizaje</span>
        </div>
        <div className="nav-user">
          <span title={user.email}>{user.displayName || user.email.split('@')[0]}</span>
          <button className="btn-icon" onClick={handleLogout} title="Cerrar Sesión">
            <LogOut size={20} />
          </button>
        </div>
      </nav>

      <main className="main-content">
        <div className="tabs">
          <button 
            className={`tab-btn ${activeTab === 'add' ? 'active' : ''}`}
            onClick={() => setActiveTab('add')}
          >
            <PlusCircle size={20} /> Añadir
          </button>
          <button 
            className={`tab-btn ${activeTab === 'classes' ? 'active' : ''}`}
            onClick={() => setActiveTab('classes')}
          >
            <BookOpen size={20} /> Clases
          </button>
        </div>

        <div className="tab-content glass-panel animate-fade-in">
          {activeTab === 'add' ? <AddTab user={user} /> : <ClassesTab />}
        </div>
      </main>
    </div>
  )
}

function AddTab({ user }) {
  const [selectedClass, setSelectedClass] = useState(CLASSES[0])
  const [selectedOption, setSelectedOption] = useState(OPTIONS[0])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    
    try {
      await addDoc(collection(db, "registros"), {
        clase: selectedClass,
        aprendizaje: selectedOption,
        persona: user.email,
        fecha: serverTimestamp()
      });
      // Pequeña confirmación visual sin alert bloqueante si prefieres
      alert(`✅ ¡Registrado ${selectedOption} en ${selectedClass} correctamente!`);
    } catch (error) {
      console.error("Error añadiendo documento: ", error);
      alert("Error al guardar. Comprueba que Firestore en modo de prueba está activo.");
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="add-form-container">
      <h2>Registrar Aprendizaje</h2>
      <form onSubmit={handleSubmit} className="add-form">
        <div className="form-group">
          <label>Clase</label>
          <select value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
            {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Aprendizaje</label>
          <select value={selectedOption} onChange={e => setSelectedOption(e.target.value)}>
            {OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <button type="submit" className="btn-primary submit-btn" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando...' : 'Guardar Registro'}
        </button>
      </form>
    </div>
  )
}

function ClassesTab() {
  const [selectedClass, setSelectedClass] = useState(null)
  
  if (selectedClass) {
    return <ClassDetail className={selectedClass} onBack={() => setSelectedClass(null)} />
  }

  return (
    <div className="classes-grid">
      <h2>Selecciona una clase</h2>
      <div className="grid">
        {CLASSES.map(c => (
          <button key={c} className="class-card glass-panel" onClick={() => setSelectedClass(c)}>
            <h3>{c}</h3>
          </button>
        ))}
      </div>
    </div>
  )
}

function ClassDetail({ className, onBack }) {
  const [selectedRow, setSelectedRow] = useState(null)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  
  useEffect(() => {
    // Escuchar la base de datos en tiempo real (Firestore onSnapshot)
    const q = query(collection(db, "registros"), where("clase", "==", className));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() });
      });
      // Ordenar manualmente por fecha (las más recientes primero)
      data.sort((a, b) => {
        const timeA = a.fecha?.toMillis() || 0;
        const timeB = b.fecha?.toMillis() || 0;
        return timeB - timeA; 
      });
      setRecords(data);
      setLoading(false);
    }, (error) => {
      console.error("Error al obtener datos:", error);
      setLoading(false);
    });

    // Desuscribirse cuando el componente se desmonte o cambie de clase
    return () => unsubscribe();
  }, [className]);

  // Agrupar datos para la tabla resumen de 2 columnas
  const aggregation = OPTIONS.map(option => ({
    option,
    count: records.filter(r => r.aprendizaje === option).length
  }));

  // Filtrar los detalles específicos para el modal de 3 columnas
  const detailData = records.filter(r => r.aprendizaje === selectedRow).map(r => ({
    person: r.persona,
    date: r.fecha ? new Date(r.fecha.toDate()).toLocaleString('es-ES') : 'Guardando ahora mismo...'
  }));

  return (
    <div className="class-detail animate-fade-in">
      <div className="detail-header">
        <button className="btn-secondary" onClick={onBack}>← Volver</button>
        <h2>Clase: {className}</h2>
      </div>

      {loading ? (
        <div style={{textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)'}}>
          Conectando en tiempo real...
        </div>
      ) : (
        <div className="table-container">
          <table className="modern-table">
            <thead>
              <tr>
                <th>Aprendizaje</th>
                <th>Cantidad</th>
              </tr>
            </thead>
            <tbody>
              {aggregation.map((row) => (
                <tr key={row.option} onClick={() => setSelectedRow(row.option)} className="clickable-row">
                  <td>{row.option}</td>
                  <td><span className="badge">{row.count}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedRow && (
        <div className="modal-overlay" onClick={() => setSelectedRow(null)}>
          <div className="modal-content glass-panel" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Historial: {selectedRow} en {className}</h3>
              <button className="btn-icon" onClick={() => setSelectedRow(null)}>✕</button>
            </div>
            <div className="table-container mt-4">
              <table className="modern-table small">
                <thead>
                  <tr>
                    <th>Persona</th>
                    <th>Fecha y Hora</th>
                  </tr>
                </thead>
                <tbody>
                  {detailData.length === 0 ? (
                    <tr><td colSpan="2" style={{textAlign: 'center', padding: '2rem'}}>No hay registros aún para esta opción.</td></tr>
                  ) : (
                    detailData.map((d, i) => (
                      <tr key={i}>
                        <td>{d.person}</td>
                        <td>{d.date}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
