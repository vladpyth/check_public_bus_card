import { useEffect, useMemo, useState } from 'react'
import { addCard, deleteCard, formatCardInput, getCards, refreshCard } from '../api'
import { useAuth } from '../AuthContext'
import ExpiryCalendar from '../components/ExpiryCalendar'
import ThemeToggle from '../components/ThemeToggle'
import { getExpiryStatus, parseExpiryDate, sortCardsByExpiry } from '../utils/cardExpiry'

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString('ru-RU')
}

function CardBlock({ card, onRefresh, onDelete, refreshing }) {
  const expiryDate = parseExpiryDate(card.info?.details)
  const expiryStatus = getExpiryStatus(expiryDate)

  return (
    <article className={`card-item ${expiryStatus?.level || ''}`}>
      <div className="card-head">
        <div>
          <h3>{card.label || 'Проездной'}</h3>
          <p className="masked">{card.masked_number}</p>
        </div>
        <div className="card-actions">
          <button
            type="button"
            className="secondary"
            onClick={() => onRefresh(card.id)}
            disabled={refreshing}
          >
            {refreshing ? 'Обновление...' : 'Обновить'}
          </button>
          <button type="button" className="danger" onClick={() => onDelete(card.id)}>
            Удалить
          </button>
        </div>
      </div>

      {card.info ? (
        <div className="card-info">
          {expiryStatus && (
            <p className={`expiry-banner ${expiryStatus.level}`}>{expiryStatus.message}</p>
          )}
          {card.info.as_of_text && <p className="as-of">{card.info.as_of_text}</p>}
          {card.info.details && <p className="details">{card.info.details}</p>}
          <ExpiryCalendar details={card.info.details} />
          <p className="fetched">Обновлено: {formatDate(card.info.fetched_at)}</p>
        </div>
      ) : (
        <p className="empty">Нет сохранённых данных</p>
      )}
    </article>
  )
}

export default function Dashboard() {
  const { user, logout } = useAuth()
  const [cards, setCards] = useState([])
  const [loading, setLoading] = useState(true)
  const [cardNumber, setCardNumber] = useState('')
  const [label, setLabel] = useState('')
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const [refreshingId, setRefreshingId] = useState(null)

  const sortedCards = useMemo(() => sortCardsByExpiry(cards), [cards])

  async function loadCards() {
    setLoading(true)
    try {
      const data = await getCards()
      setCards(data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Не удалось загрузить карты')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCards()
  }, [])

  async function handleAddCard(event) {
    event.preventDefault()
    setError('')
    const digits = cardNumber.replace(/\D/g, '')
    if (digits.length !== 16) {
      setError('Введите 16 цифр номера карты')
      return
    }
    setAdding(true)
    try {
      const created = await addCard(digits, label)
      setCards((prev) => [created, ...prev])
      setCardNumber('')
      setLabel('')
    } catch (err) {
      setError(err.response?.data?.detail || 'Не удалось привязать карту')
    } finally {
      setAdding(false)
    }
  }

  async function handleRefresh(cardId) {
    setRefreshingId(cardId)
    setError('')
    try {
      const updated = await refreshCard(cardId)
      setCards((prev) => prev.map((card) => (card.id === cardId ? updated : card)))
    } catch (err) {
      setError(err.response?.data?.detail || 'Не удалось обновить данные')
    } finally {
      setRefreshingId(null)
    }
  }

  async function handleDelete(cardId) {
    if (!window.confirm('Удалить привязанную карту?')) return
    setError('')
    try {
      await deleteCard(cardId)
      setCards((prev) => prev.filter((card) => card.id !== cardId))
    } catch (err) {
      setError(err.response?.data?.detail || 'Не удалось удалить карту')
    }
  }

  return (
    <div className="dashboard">
      <header className="topbar">
        <div>
          <h1>BusCart</h1>
          <p>{user?.email}</p>
        </div>
        <div className="topbar-actions">
          <ThemeToggle />
          <button type="button" className="secondary" onClick={logout}>
            Выйти
          </button>
        </div>
      </header>

      <main className="content">
        <section className="panel">
          <h2>Мои карты</h2>
          {loading ? (
            <p>Загрузка...</p>
          ) : sortedCards.length === 0 ? (
            <p className="empty">Пока нет привязанных карт</p>
          ) : (
            <div className="cards-grid">
              {sortedCards.map((card) => (
                <CardBlock
                  key={card.id}
                  card={card}
                  onRefresh={handleRefresh}
                  onDelete={handleDelete}
                  refreshing={refreshingId === card.id}
                />
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <h2>Привязать проездной</h2>
          <p className="hint">Данные загружаются с официального сайта metropoliten.by</p>
          <form className="add-form" onSubmit={handleAddCard}>
            <label>
              Номер карты
              <input
                type="text"
                inputMode="numeric"
                placeholder="9112 4000 2502 6236"
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                required
              />
            </label>
            <label>
              Название (необязательно)
              <input
                type="text"
                placeholder="Мой проездной"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </label>
            <button type="submit" disabled={adding}>
              {adding ? 'Проверка...' : 'Привязать и проверить'}
            </button>
          </form>
          {error && <p className="error">{error}</p>}
        </section>
      </main>
    </div>
  )
}
