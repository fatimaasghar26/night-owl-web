// Chat.jsx — chat with my walking partner, with the same quick replies as the mobile app.
// Checks for new messages every 3 seconds (asking only for messages newer than the last one).
import { useState, useEffect, useRef, useCallback } from 'react'
import { getMessages, sendMessage } from '../../services/dataService'
import { formatTime } from '../../utils/format'
import Icon from '../../components/Icon'

const REFRESH_MS = 3000
const MAX_LENGTH = 500
const QUICK_REPLIES = ['On my way', "I'm at the main gate", 'Running 5 min late', 'I can see you', "Let's meet at the bus stop"]

function Chat({ sessionId, myUid, partnerName }) {
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [error, setError] = useState('') // loading messages (cleared by the next refresh)
  const [sendError, setSendError] = useState('') // a message that didn't send: stays until the next try
  const [sending, setSending] = useState(false)
  const boxRef = useRef(null)
  const lastTime = useRef(null) // createdAt of the newest message we have

  const addMessages = useCallback((incoming) => {
    if (!incoming.length) return
    lastTime.current = incoming.at(-1).createdAt
    setMessages((prev) => {
      const known = new Set(prev.map((m) => m.id))
      return [...prev, ...incoming.filter((m) => !known.has(m.id))]
    })
  }, [])

  useEffect(() => {
    let stopped = false
    async function load() {
      try {
        const fresh = await getMessages(sessionId, lastTime.current)
        if (!stopped) {
          addMessages(fresh)
          setError('')
        }
      } catch (err) {
        if (!stopped) setError(err.message)
      }
    }
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => {
      stopped = true
      clearInterval(timer)
    }
  }, [sessionId, addMessages])

  // Keep the newest message in view
  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight
  }, [messages.length])

  async function send(value) {
    const clean = value.trim()
    if (!clean || sending) return
    setSending(true)
    setSendError('')
    try {
      addMessages([await sendMessage(sessionId, clean)])
      setText('')
    } catch (err) {
      setSendError(err.message)
    }
    setSending(false)
  }

  return (
    <section className="card shadow-sm mt-4" aria-labelledby="chat-title">
      <div className="card-body">
        <h2 id="chat-title" className="h5 d-flex align-items-center gap-2">
          <Icon name="chat" size={20} /> Chat with {partnerName}
        </h2>
        <p className="small text-muted-owl">Agree on a safe, public meeting point. Never share your home address.</p>

        <div ref={boxRef} className="chat-box mb-2" role="log" aria-live="polite" aria-label={`Messages with ${partnerName}`}>
          {messages.length === 0 ? (
            <p className="small text-muted-owl text-center my-3">No messages yet — say hello!</p>
          ) : (
            messages.map((m) => {
              const mine = m.senderId === myUid
              return (
                <div key={m.id} className={`chat-bubble ${mine ? 'chat-bubble-mine' : ''}`}>
                  <span className="visually-hidden">{mine ? 'You' : m.senderName}: </span>
                  {m.text}
                  <small>{formatTime(m.createdAt)}</small>
                </div>
              )
            })
          )}
        </div>

        {(sendError || error) && <p className="small text-danger mb-2" role="alert">{sendError || error}</p>}

        <div className="quick-replies mb-2" aria-label="Quick replies">
          {QUICK_REPLIES.map((reply) => (
            <button key={reply} type="button" className="btn btn-sm btn-outline-primary" disabled={sending} onClick={() => send(reply)}>
              {reply}
            </button>
          ))}
        </div>

        <form
          className="d-flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            send(text)
          }}
        >
          <label htmlFor="chat-input" className="visually-hidden">Message</label>
          <input
            id="chat-input"
            className="form-control"
            value={text}
            maxLength={MAX_LENGTH}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a message…"
            autoComplete="off"
          />
          <button type="submit" className="btn btn-primary" disabled={sending || !text.trim()}>
            Send
          </button>
        </form>
      </div>
    </section>
  )
}

export default Chat
