/* ============================================================
   ChatNow – Complete React Chat Application
   All features: public/private chat, typing indicators,
   read receipts, presence, file sharing, message deletion
   ============================================================ */

"use strict";

const { useState, useEffect, useRef, useCallback, useReducer, useMemo } = React;

// ─── Constants ────────────────────────────────────────────────────────────────

const EMOJIS = [
    '😀','😂','😍','🥰','😎','🤔','😢','😡','🎉','❤️','👍','👎',
    '🙌','🤝','💪','🔥','⭐','🌟','🎶','🎵','🍕','🍔','☕','🎮',
    '💻','📱','🌍','🌈','🦄','💎','🚀','🌙','😴','🤗','😏','🥳',
];

const MAX_MESSAGE_LENGTH = 4000;
const TYPING_TIMEOUT_MS  = 1500;
const RECONNECT_DELAY_MS = 3000;
const PAGE_SIZE          = 50;

// ─── Utilities ────────────────────────────────────────────────────────────────

const now = () => {
    const d = new Date();
    return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const formatTime = (t) => {
    if (!t) return now();
    try {
        const d = new Date(t);
        if (isNaN(d.getTime())) return now();
        return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
    } catch { return now(); }
};

const isEmojiOnly = (s) => {
    if (!s) return false;
    const trimmed = s.trim();
    if (!trimmed) return false;
    try {
        const emojiRegex = /^[\s\p{Emoji}\u200d\uFE0F]+$/u;
        const nonSpace = [...trimmed].filter(c => c.trim() !== '');
        return emojiRegex.test(trimmed) && nonSpace.length <= 6;
    } catch { return false; }
};

const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const chatId = (a, b) => (b ? [a, b].sort().join('_') : 'public');

const apiFetch = (url, options = {}) => {
    const headers = {
        'Content-Type': 'application/json',
        [window.__CSRF_HEADER__]: window.__CSRF_TOKEN__,
        ...(options.headers || {}),
    };
    return fetch(url, { ...options, headers });
};

// ─── SVG Icons ────────────────────────────────────────────────────────────────

const Icons = {
    search:    (<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>),
    newChat:   (<svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/></svg>),
    dots:      (<svg viewBox="0 0 24 24"><path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>),
    send:      (<svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>),
    mic:       (<svg viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.49 6-3.31 6-6.72h-1.7z"/></svg>),
    emoji:     (<svg viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/></svg>),
    attach:    (<svg viewBox="0 0 24 24"><path d="M16.5 6v11.5c0 2.21-1.79 4-4 4s-4-1.79-4-4V5c0-1.38 1.12-2.5 2.5-2.5s2.5 1.12 2.5 2.5v10.5c0 .55-.45 1-1 1s-1-.45-1-1V6H10v9.5c0 1.38 1.12 2.5 2.5 2.5s2.5-1.12 2.5-2.5V5c0-2.21-1.79-4-4-4S7 2.79 7 5v12.5c0 3.04 2.46 5.5 5.5 5.5s5.5-2.46 5.5-5.5V6h-1.5z"/></svg>),
    videoCall: (<svg viewBox="0 0 24 24"><path d="M17 10.5V7a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h12a1 1 0 001-1v-3.5l4 4v-11l-4 4z"/></svg>),
    call:      (<svg viewBox="0 0 24 24"><path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.11-.21c1.21.49 2.53.76 3.88.76a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.36.27 2.67.76 3.88a1 1 0 01-.21 1.11l-2.43 1.8z"/></svg>),
    lock:      (<svg viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/></svg>),
    check:     (<svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>),
    dblCheck:  (<svg viewBox="0 0 24 24"><path d="M18 7l-1.41-1.42-6.34 6.34 1.41 1.41L18 7zm4.24-1.42L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.42zM.41 13.41L6 19l1.41-1.41L1.83 12 .41 13.41z"/></svg>),
    logout:    (<svg viewBox="0 0 24 24"><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5-5-5zm-5 11H5V6h7V4H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h7v-2z"/></svg>),
    image:     (<svg viewBox="0 0 24 24"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>),
    file:      (<svg viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z"/></svg>),
    trash:     (<svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>),
};

// ─── WebSocket Service ─────────────────────────────────────────────────────────

class WsService {
    constructor() {
        this.client = null;
        this.connected = false;
        this.subscriptions = [];
        this.onConnectCallbacks = [];
        this.onDisconnectCallbacks = [];
        this._reconnectTimer = null;
    }

    connect() {
        if (this.client && this.connected) return;

        const socket = new SockJS('/ws');
        this.client = Stomp.over(socket);
        this.client.debug = null; // suppress debug output in production

        this.client.connect(
            {},
            () => {
                this.connected = true;
                clearTimeout(this._reconnectTimer);
                console.log('[WS] Connected');
                this.onConnectCallbacks.forEach(cb => cb());
            },
            (err) => {
                this.connected = false;
                console.warn('[WS] Disconnected, reconnecting...', err);
                this.onDisconnectCallbacks.forEach(cb => cb());
                this._reconnectTimer = setTimeout(() => this.connect(), RECONNECT_DELAY_MS);
            }
        );
    }

    onConnect(cb)    { this.onConnectCallbacks.push(cb); }
    onDisconnect(cb) { this.onDisconnectCallbacks.push(cb); }

    subscribe(dest, handler) {
        if (!this.connected || !this.client) return null;
        const sub = this.client.subscribe(dest, msg => {
            try { handler(JSON.parse(msg.body)); } catch (e) { console.error('[WS] Parse error', e); }
        });
        this.subscriptions.push(sub);
        return sub;
    }

    send(dest, payload) {
        if (!this.connected || !this.client) {
            console.warn('[WS] Cannot send — not connected');
            return false;
        }
        try {
            this.client.send(dest, {}, JSON.stringify(payload));
            return true;
        } catch (e) {
            console.error('[WS] Send error', e);
            return false;
        }
    }

    disconnect() {
        this.subscriptions.forEach(s => { try { s.unsubscribe(); } catch {} });
        this.subscriptions = [];
        if (this.client) {
            try { this.client.disconnect(); } catch {}
        }
        this.connected = false;
    }
}

const ws = new WsService();

// ─── State / Reducer ───────────────────────────────────────────────────────────

const initState = {
    messages:     [],
    chats:        [],
    activeChat:   null,
    typingUsers:  {}, // { username: boolean }
    onlineUsers:  {}, // { username: boolean }
    unread:       {}, // { chatId: number }
    wsConnected:  false,
    wsError:      false,
    lightboxUrl:  null,
};

function reducer(state, action) {
    switch (action.type) {

        case 'WS_CONNECTED':
            return { ...state, wsConnected: true, wsError: false };

        case 'WS_DISCONNECTED':
            return { ...state, wsConnected: false, wsError: true };

        case 'SET_ACTIVE': {
            const cid = action.chat.id;
            return {
                ...state,
                activeChat: action.chat,
                unread: { ...state.unread, [cid]: 0 },
            };
        }

        case 'ADD_MESSAGE': {
            const msg = action.msg;
            // Deduplicate by id
            if (state.messages.some(m => m.id === msg.id)) return state;
            const cid = chatId(msg.sender, msg.receiver);
            const isActive = state.activeChat && state.activeChat.id === cid;
            return {
                ...state,
                messages: [...state.messages, msg],
                unread: {
                    ...state.unread,
                    [cid]: (state.unread[cid] || 0) + (isActive ? 0 : 1),
                },
            };
        }

        case 'SET_MESSAGES':
            // Merge: keep messages from other chats, replace this chat's messages
            return { ...state, messages: action.msgs };

        case 'MERGE_MESSAGES': {
            // Add history without replacing live messages
            const existing = new Set(state.messages.map(m => m.id));
            const newMsgs  = action.msgs.filter(m => !existing.has(m.id));
            return { ...state, messages: [...newMsgs, ...state.messages] };
        }

        case 'UPDATE_MSG_STATUS':
            return {
                ...state,
                messages: state.messages.map(m =>
                    m.id === action.id ? { ...m, status: action.status } : m
                ),
            };

        case 'DELETE_MESSAGE':
            return {
                ...state,
                messages: state.messages.map(m =>
                    m.id === action.id ? { ...m, deleted: true } : m
                ),
            };

        case 'SET_TYPING':
            return { ...state, typingUsers: { ...state.typingUsers, [action.user]: action.val } };

        case 'SET_PRESENCE':
            return { ...state, onlineUsers: { ...state.onlineUsers, [action.user]: action.online } };

        case 'INIT_CHATS':
            return { ...state, chats: action.chats };

        case 'ADD_CHAT': {
            // Add a chat if not already in the list
            const exists = state.chats.some(c => c.id === action.chat.id);
            if (exists) return state;
            return { ...state, chats: [...state.chats, action.chat] };
        }

        case 'OPEN_LIGHTBOX':
            return { ...state, lightboxUrl: action.url };

        case 'CLOSE_LIGHTBOX':
            return { ...state, lightboxUrl: null };

        default:
            return state;
    }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusTick({ status, isOut }) {
    if (!isOut) return null;
    const s = (status || 'sent').toLowerCase();
    return (
        <span className={`msg-status ${s}`}>
      {s === 'read' || s === 'delivered' ? Icons.dblCheck : Icons.check}
    </span>
    );
}

function MessageBubble({ msg, isOut, showName, currentUser, onDelete, onImageClick }) {
    const emojiOnly = !msg.deleted && isEmojiOnly(msg.content);
    const isImage   = msg.type === 'IMAGE' && msg.fileUrl && !msg.deleted;
    const isFile    = (msg.type === 'FILE' || msg.type === 'VOICE') && msg.fileUrl && !msg.deleted;

    return (
        <div className={`msg-row ${isOut ? 'out' : 'in'}`}>
            <div className={`msg-bubble ${emojiOnly ? 'msg-emoji-only' : ''}`}>
                {isOut ? <div className="msg-tail-out"/> : <div className="msg-tail-in"/>}
                {showName && <div className="msg-sender-name">{msg.sender}</div>}

                {msg.deleted ? (
                    <div className="msg-deleted">This message was deleted</div>
                ) : isImage ? (
                    <>
                        <img
                            src={msg.fileUrl}
                            alt={msg.fileName || 'image'}
                            className="msg-image"
                            loading="lazy"
                            onClick={() => onImageClick(msg.fileUrl)}
                        />
                        {msg.content && msg.content !== msg.fileName && (
                            <div className="msg-text">{msg.content}</div>
                        )}
                    </>
                ) : isFile ? (
                    <a href={msg.fileUrl} className="msg-file" target="_blank" rel="noopener noreferrer" download>
                        <span className="msg-file-icon">📎</span>
                        <div className="msg-file-info">
                            <div className="msg-file-name">{msg.fileName || 'File'}</div>
                            <div className="msg-file-size">{formatFileSize(msg.fileSizeBytes)}</div>
                        </div>
                    </a>
                ) : (
                    <div className="msg-text">{msg.content}</div>
                )}

                <div className="msg-meta">
                    <span className="msg-time">{formatTime(msg.createdAt)}</span>
                    <StatusTick status={msg.status} isOut={isOut}/>
                    {isOut && !msg.deleted && (
                        <span
                            title="Delete message"
                            style={{ cursor: 'pointer', opacity: 0.4, marginLeft: 2 }}
                            onClick={() => onDelete(msg.id)}
                        >
              <svg viewBox="0 0 24 24" style={{ width: 14, height: 14, fill: 'currentColor' }}>
                <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
              </svg>
            </span>
                    )}
                </div>
            </div>
        </div>
    );
}

function ChatItem({ chat, active, onClick, currentUser }) {
    return (
        <div className={`chat-item ${active ? 'active' : ''}`} onClick={onClick}>
            <div className="chat-item-avatar">
                {chat.avatar || '👤'}
                {chat.isOnline && <div className="online-badge"/>}
            </div>
            <div className="chat-item-body">
                <div className="chat-item-top">
                    <span className="chat-item-name">{chat.name}</span>
                    <span className={`chat-item-time ${chat.unread > 0 ? 'has-unread' : ''}`}>
            {chat.time}
          </span>
                </div>
                <div className="chat-item-bottom">
          <span className="chat-item-preview">
            {chat.preview}
          </span>
                    {chat.unread > 0 && (
                        <span className="unread-badge">{chat.unread > 99 ? '99+' : chat.unread}</span>
                    )}
                </div>
            </div>
        </div>
    );
}

function Lightbox({ url, onClose }) {
    useEffect(() => {
        const handler = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [onClose]);

    return (
        <div className="lightbox" onClick={onClose}>
            <div className="lightbox-close" onClick={onClose}>✕</div>
            <img src={url} alt="Full size" onClick={e => e.stopPropagation()}/>
        </div>
    );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

function App() {
    const currentUser = window.__CURRENT_USER__ || 'User';
    const [state, dispatch]    = useReducer(reducer, initState);
    const [searchQ, setSearchQ] = useState('');
    const [input, setInput]     = useState('');
    const [showEmoji, setShowEmoji] = useState(false);
    const [toast, setToast]     = useState(null);
    const [tab, setTab]         = useState('all');
    const [isUploading, setIsUploading] = useState(false);
    const [mobileView, setMobileView] = useState('sidebar'); // 'sidebar' | 'chat'

    const messagesEndRef = useRef(null);
    const inputRef       = useRef(null);
    const typingTimerRef = useRef(null);
    const subscriptionsRef = useRef([]);

    // ── Toast helper ────────────────────────────────────────
    const showToast = useCallback((msg, dur = 2800) => {
        setToast(msg);
        setTimeout(() => setToast(null), dur);
    }, []);

    // ── Logout ──────────────────────────────────────────────
    const handleLogout = useCallback(() => {
        ws.disconnect();
        document.getElementById('logoutForm').submit();
    }, []);

    // ── WebSocket setup ──────────────────────────────────────
    const setupSubscriptions = useCallback(() => {
        // Public channel
        subscriptionsRef.current.push(
            ws.subscribe('/topic/public', msg => dispatch({ type: 'ADD_MESSAGE', msg }))
        );

        // Private queue
        subscriptionsRef.current.push(
            ws.subscribe('/user/queue/private', msg => dispatch({ type: 'ADD_MESSAGE', msg }))
        );

        // Public typing
        subscriptionsRef.current.push(
            ws.subscribe('/topic/typing', evt => {
                if (evt.sender !== currentUser)
                    dispatch({ type: 'SET_TYPING', user: evt.sender, val: evt.typing });
            })
        );

        // Private typing
        subscriptionsRef.current.push(
            ws.subscribe('/user/queue/typing', evt => {
                if (evt.sender !== currentUser)
                    dispatch({ type: 'SET_TYPING', user: evt.sender, val: evt.typing });
            })
        );

        // Presence
        subscriptionsRef.current.push(
            ws.subscribe('/topic/presence', evt =>
                dispatch({ type: 'SET_PRESENCE', user: evt.username, online: evt.online })
            )
        );

        // Read receipts
        subscriptionsRef.current.push(
            ws.subscribe('/user/queue/read', evt =>
                dispatch({ type: 'UPDATE_MSG_STATUS', id: evt.messageId, status: 'READ' })
            )
        );

        // Message deletions
        subscriptionsRef.current.push(
            ws.subscribe('/topic/deleted', evt =>
                dispatch({ type: 'DELETE_MESSAGE', id: evt.messageId })
            )
        );
        subscriptionsRef.current.push(
            ws.subscribe('/user/queue/deleted', evt =>
                dispatch({ type: 'DELETE_MESSAGE', id: evt.messageId })
            )
        );
    }, [currentUser]);

    const loadInitialData = useCallback(async () => {
        try {
            // Load all users (not just online) to build contacts list
            const [publicRes, usersRes] = await Promise.all([
                fetch('/api/messages/public'),
                fetch('/api/users/all'),
            ]);

            if (publicRes.ok) {
                const msgs = await publicRes.json();
                dispatch({ type: 'SET_MESSAGES', msgs });
            }

            if (usersRes.ok) {
                const users = await usersRes.json();

                // Mark online users
                users.forEach(u => {
                    if (u.online) dispatch({ type: 'SET_PRESENCE', user: u.username, online: true });
                });

                const publicChat = {
                    id: 'public', name: '🌐 Public Room', avatar: '🌐',
                    isPublic: true, preview: 'Say hello to everyone!', time: '', isOnline: true,
                };

                const userChats = users.map(u => ({
                    id: chatId(u.username, currentUser),
                    name: u.username,
                    avatar: u.avatarEmoji || '👤',
                    isPublic: false,
                    receiver: u.username,
                    preview: 'Tap to start chatting',
                    time: '',
                    isOnline: u.online,
                }));

                dispatch({ type: 'INIT_CHATS', chats: [publicChat, ...userChats] });
            }
        } catch (e) {
            console.error('[App] Failed to load initial data:', e);
            // Fallback: at least show public room
            dispatch({
                type: 'INIT_CHATS',
                chats: [{
                    id: 'public', name: '🌐 Public Room', avatar: '🌐',
                    isPublic: true, preview: 'Public group chat', time: '', isOnline: true,
                }],
            });
        }
    }, [currentUser]);

    useEffect(() => {
        ws.onConnect(() => {
            dispatch({ type: 'WS_CONNECTED' });
            setupSubscriptions();
            loadInitialData();
        });
        ws.onDisconnect(() => {
            dispatch({ type: 'WS_DISCONNECTED' });
        });
        ws.connect();

        return () => ws.disconnect();
    }, [setupSubscriptions, loadInitialData]);

    // ── Auto-scroll ─────────────────────────────────────────
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [state.messages, state.activeChat]);

    // ── Active chat messages ─────────────────────────────────
    const activeMsgs = useMemo(() => {
        if (!state.activeChat) return [];
        return state.messages.filter(m => {
            const cid = chatId(m.sender, m.receiver);
            return cid === state.activeChat.id;
        });
    }, [state.messages, state.activeChat]);

    // ── Typing text ──────────────────────────────────────────
    const typingText = useMemo(() => {
        return Object.entries(state.typingUsers)
            .filter(([u, v]) => v && u !== currentUser)
            .map(([u]) => u)
            .join(', ');
    }, [state.typingUsers, currentUser]);

    // ── Filtered + enriched chats ────────────────────────────
    const enrichedChats = useMemo(() => {
        return state.chats
            .filter(c => tab === 'all' ||
                (tab === 'unread' && (state.unread[c.id] || 0) > 0) ||
                (tab === 'groups' && c.isPublic))
            .filter(c => c.name.toLowerCase().includes(searchQ.toLowerCase()))
            .map(chat => {
                const chatMsgs = state.messages.filter(m => chatId(m.sender, m.receiver) === chat.id);
                const last     = chatMsgs[chatMsgs.length - 1];
                const isOnline = chat.isPublic
                    ? true
                    : (state.onlineUsers[chat.receiver] ?? chat.isOnline);
                return {
                    ...chat,
                    preview: last
                        ? (last.deleted ? 'Message deleted'
                            : last.type !== 'TEXT' ? `📎 ${last.fileName || 'File'}`
                                : last.content?.substring(0, 40) || chat.preview)
                        : chat.preview,
                    time:    last ? formatTime(last.createdAt) : chat.time,
                    unread:  state.unread[chat.id] || 0,
                    isOnline,
                };
            });
    }, [state.chats, state.messages, state.unread, state.onlineUsers, searchQ, tab]);

    // ── Send typing ─────────────────────────────────────────
    const sendTyping = useCallback((typing) => {
        if (!state.activeChat || !state.wsConnected) return;
        ws.send('/app/typing', {
            sender: currentUser,
            receiver: state.activeChat.isPublic ? null : state.activeChat.receiver,
            typing,
        });
    }, [state.activeChat, state.wsConnected, currentUser]);

    // ── Input change ─────────────────────────────────────────
    const handleInputChange = (e) => {
        const val = e.target.value;
        if (val.length > MAX_MESSAGE_LENGTH) return; // hard cap
        setInput(val);

        sendTyping(true);
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = setTimeout(() => sendTyping(false), TYPING_TIMEOUT_MS);

        // Auto-resize textarea
        const ta = e.target;
        ta.style.height = 'auto';
        ta.style.height = Math.min(ta.scrollHeight, 130) + 'px';
    };

    // ── Send message ─────────────────────────────────────────
    const sendMessage = useCallback(() => {
        const content = input.trim();
        if (!content || !state.activeChat || !state.wsConnected) return;

        const msg = {
            id: `tmp-${Date.now()}`,
            sender: currentUser,
            content,
            createdAt: new Date().toISOString(),
            status: 'SENT',
            type: 'TEXT',
        };

        if (state.activeChat.isPublic) {
            ws.send('/app/sendMessage', msg);
        } else {
            msg.receiver = state.activeChat.receiver;
            ws.send('/app/private-message', msg);
            dispatch({ type: 'ADD_MESSAGE', msg }); // optimistic
        }

        setInput('');
        setShowEmoji(false);
        sendTyping(false);
        clearTimeout(typingTimerRef.current);
        if (inputRef.current) {
            inputRef.current.style.height = 'auto';
            inputRef.current.focus();
        }
    }, [input, state.activeChat, state.wsConnected, currentUser, sendTyping]);

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    // ── Select chat ──────────────────────────────────────────
    const selectChat = useCallback(async (chat) => {
        dispatch({ type: 'SET_ACTIVE', chat });
        setShowEmoji(false);
        setInput('');
        setMobileView('chat'); // ← ADD THIS LINE

        if (!chat.isPublic && chat.receiver) {
            try {
                const res = await fetch(`/api/messages/private/${encodeURIComponent(chat.receiver)}`);
                if (res.ok) {
                    const msgs = await res.json();
                    // Merge without losing other chats' messages
                    dispatch({
                        type: 'SET_MESSAGES',
                        msgs: [
                            ...state.messages.filter(m => chatId(m.sender, m.receiver) !== chat.id),
                            ...msgs,
                        ],
                    });
                }
            } catch (e) {
                console.error('[App] Failed to load history:', e);
            }
        }
    }, [state.messages]);

    // ── Delete message ───────────────────────────────────────
    const handleDelete = useCallback((messageId) => {
        if (!state.activeChat || !state.wsConnected) return;
        ws.send('/app/delete-message', {
            messageId,
            receiver: state.activeChat.isPublic ? null : state.activeChat.receiver,
        });
        dispatch({ type: 'DELETE_MESSAGE', id: messageId });
    }, [state.activeChat, state.wsConnected]);

    // ── File upload ──────────────────────────────────────────
    const handleFileSelect = useCallback(async (e) => {
        const file = e.target.files?.[0];
        if (!file || !state.activeChat) return;
        e.target.value = '';

        setIsUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', file);

            const res = await fetch('/api/upload', {
                method: 'POST',
                headers: { [window.__CSRF_HEADER__]: window.__CSRF_TOKEN__ },
                body: formData,
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                showToast('❌ Upload failed: ' + (err.message || 'Unknown error'));
                return;
            }

            const data = await res.json();
            const isImage = data.mimeType?.startsWith('image/');
            const isAudio = data.mimeType?.startsWith('audio/');

            const msg = {
                id: `tmp-${Date.now()}`,
                sender: currentUser,
                content: data.fileName,
                fileUrl: data.fileUrl,
                fileName: data.fileName,
                mimeType: data.mimeType,
                fileSizeBytes: data.sizeBytes,
                type: isImage ? 'IMAGE' : isAudio ? 'VOICE' : 'FILE',
                createdAt: new Date().toISOString(),
                status: 'SENT',
            };

            if (state.activeChat.isPublic) {
                ws.send('/app/sendMessage', msg);
            } else {
                msg.receiver = state.activeChat.receiver;
                ws.send('/app/private-message', msg);
                dispatch({ type: 'ADD_MESSAGE', msg });
            }
        } catch (err) {
            showToast('❌ Upload failed. Please try again.');
            console.error('[App] Upload error:', err);
        } finally {
            setIsUploading(false);
        }
    }, [state.activeChat, state.wsConnected, currentUser, showToast]);

    const triggerFileInput = () => {
        document.getElementById('globalFileInput').click();
    };

    document.getElementById('globalFileInput').onchange = handleFileSelect;

    // ── Render ───────────────────────────────────────────────

    const connectionBanner = !state.wsConnected ? (
        <div className="connection-banner">
            ⚠️ Reconnecting to server…
        </div>
    ) : null;

    return (
        <div className="wa-app">
            {/* ── Sidebar ─────────────────────── */}
            <div className={`sidebar${mobileView === 'chat' ? ' hide' : ''}`}>
                <div className="sidebar-header">
                    <div className="sidebar-header-left">
                        <div className="my-avatar" title={currentUser}>
                            {currentUser[0]?.toUpperCase()}
                        </div>
                        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
              {currentUser}
            </span>
                    </div>
                    <div className="sidebar-header-right">
                        <button className="icon-btn" title="New Chat">{Icons.newChat}</button>
                        <button className="icon-btn" title="Menu">{Icons.dots}</button>
                        <button className="logout-btn" title="Sign out" onClick={handleLogout}>
                            {Icons.logout}
                        </button>
                    </div>
                </div>

                {/* Connection status */}
                <div className="status-bar">
                    <div className={`status-dot ${state.wsConnected ? 'online' : state.wsError ? 'offline' : 'connecting'}`}/>
                    <span>{state.wsConnected ? 'Connected' : 'Reconnecting…'}</span>
                </div>

                {/* Search */}
                <div className="sidebar-search">
                    <div className="search-wrap">
                        {Icons.search}
                        <input
                            placeholder="Search chats…"
                            value={searchQ}
                            onChange={e => setSearchQ(e.target.value)}
                        />
                    </div>
                </div>

                {/* Tabs */}
                <div className="sidebar-tabs">
                    {['all', 'unread', 'groups'].map(t => (
                        <button
                            key={t}
                            className={`tab-btn ${tab === t ? 'active' : ''}`}
                            onClick={() => setTab(t)}
                        >
                            {t.charAt(0).toUpperCase() + t.slice(1)}
                        </button>
                    ))}
                </div>

                {/* Chat list */}
                <div className="chat-list">
                    {!state.wsConnected && (
                        <div style={{ padding: 16, textAlign: 'center', fontSize: 13, color: 'var(--text-secondary)' }}>
                            ⏳ Connecting…
                        </div>
                    )}
                    {enrichedChats.map(chat => (
                        <ChatItem
                            key={chat.id}
                            chat={chat}
                            active={state.activeChat?.id === chat.id}
                            onClick={() => selectChat(chat)}
                            currentUser={currentUser}
                        />
                    ))}
                    {enrichedChats.length === 0 && state.wsConnected && (
                        <div style={{ padding: 24, textAlign: 'center', fontSize: 13, color: 'var(--text-secondary)' }}>
                            {searchQ ? 'No chats match your search.' : 'No contacts yet.'}
                        </div>
                    )}
                </div>
            </div>

            {/* ── Chat Panel ───────────────────── */}
            <div className="chat-panel" style={mobileView === 'sidebar' && window.innerWidth <= 768 ? {display:'none'} : {}}>
                <div className="chat-bg"/>

                {!state.activeChat ? (
                    /* Empty state */
                    <div className="chat-empty">
                        <div className="chat-empty-icon">💬</div>
                        <h2>ChatNow</h2>
                        <p>Select a chat to start messaging.<br/>Send messages, share files, and chat in real time.</p>
                        <div className="enc-note">{Icons.lock} End-to-end encrypted</div>
                    </div>
                ) : (
                    <>
                        {connectionBanner}

                        {/* Chat header */}
                        <div className="chat-header">
                            <div className="chat-header-avatar" onClick={() => setMobileView('sidebar')} style={{cursor:'pointer'}} title="Back">
                                {state.activeChat.avatar || state.activeChat.name[0]}
                            </div>
                            <div className="chat-header-info">
                                <div className="chat-header-name">{state.activeChat.name}</div>
                                <div className={`chat-header-status ${
                                    !typingText && (state.activeChat.isPublic || state.onlineUsers[state.activeChat.receiver])
                                        ? 'online' : ''
                                }`}>
                                    {typingText
                                        ? `${typingText} is typing…`
                                        : state.activeChat.isPublic
                                            ? 'Public group · everyone can see these messages'
                                            : state.onlineUsers[state.activeChat.receiver]
                                                ? 'Online'
                                                : 'Last seen recently'}
                                </div>
                            </div>
                            <div className="chat-header-actions">
                                <button className="icon-btn" title="Video call" onClick={() => showToast('📹 Video calls coming soon!')}>
                                    {Icons.videoCall}
                                </button>
                                <button className="icon-btn" title="Voice call" onClick={() => showToast('📞 Voice calls coming soon!')}>
                                    {Icons.call}
                                </button>
                                <button className="icon-btn" title="Search">{Icons.search}</button>
                                <button className="icon-btn" title="More options">{Icons.dots}</button>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="messages-wrap">
                            {activeMsgs.length > 0 && (
                                <div className="date-pill">TODAY</div>
                            )}

                            {activeMsgs.map((msg, i) => {
                                const isOut     = msg.sender === currentUser;
                                const prevMsg   = i > 0 ? activeMsgs[i - 1] : null;
                                const showName  = !isOut && state.activeChat.isPublic &&
                                    (!prevMsg || prevMsg.sender !== msg.sender);
                                return (
                                    <MessageBubble
                                        key={msg.id || i}
                                        msg={msg}
                                        isOut={isOut}
                                        showName={showName}
                                        currentUser={currentUser}
                                        onDelete={handleDelete}
                                        onImageClick={url => dispatch({ type: 'OPEN_LIGHTBOX', url })}
                                    />
                                );
                            })}

                            {typingText && (
                                <div className="msg-row in">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <div className="typing-bubble">
                                            <div className="t-dot"/><div className="t-dot"/><div className="t-dot"/>
                                        </div>
                                        <span className="typing-label">{typingText}</span>
                                    </div>
                                </div>
                            )}

                            <div ref={messagesEndRef}/>
                        </div>

                        {/* Emoji picker */}
                        {showEmoji && (
                            <div className="emoji-picker">
                                {EMOJIS.map(e => (
                                    <button
                                        key={e}
                                        className="e-btn"
                                        onClick={() => {
                                            setInput(p => p + e);
                                            inputRef.current?.focus();
                                        }}
                                    >
                                        {e}
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Input bar */}
                        <div className="input-bar">
                            <div className="input-inner">
                                <button
                                    className="emoji-btn"
                                    onClick={() => setShowEmoji(p => !p)}
                                    title="Emoji"
                                >
                                    {Icons.emoji}
                                </button>
                                <button
                                    className="attach-btn"
                                    onClick={triggerFileInput}
                                    title="Attach file"
                                    disabled={isUploading}
                                >
                                    {isUploading
                                        ? <span style={{ fontSize: 12 }}>⏳</span>
                                        : Icons.attach}
                                </button>
                                <textarea
                                    ref={inputRef}
                                    value={input}
                                    onChange={handleInputChange}
                                    onKeyDown={handleKeyDown}
                                    placeholder="Type a message"
                                    rows={1}
                                    disabled={!state.wsConnected}
                                />
                                {input.length > 0 && (
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>
                    {input.length}/{MAX_MESSAGE_LENGTH}
                  </span>
                                )}
                            </div>

                            {input.trim() ? (
                                <button
                                    className="send-btn"
                                    onClick={sendMessage}
                                    disabled={!state.wsConnected}
                                    title="Send"
                                >
                                    {Icons.send}
                                </button>
                            ) : (
                                <button
                                    className="mic-btn"
                                    onClick={() => showToast('🎤 Voice messages coming soon!')}
                                    title="Voice message"
                                >
                                    {Icons.mic}
                                </button>
                            )}
                        </div>
                    </>
                )}
            </div>

            {/* ── Toast notification ───────── */}
            {toast && <div className="toast">{toast}</div>}

            {/* ── Image Lightbox ───────────── */}
            {state.lightboxUrl && (
                <Lightbox
                    url={state.lightboxUrl}
                    onClose={() => dispatch({ type: 'CLOSE_LIGHTBOX' })}
                />
            )}
        </div>
    );
}

// ─── Bootstrap ────────────────────────────────────────────────────────────────
ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
console.log('[ChatNow] App initialized for user:', window.__CURRENT_USER__);
