import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:3006/api";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);

  const [isRegister, setIsRegister] = useState(false);
  const [authForm, setAuthForm] = useState({
    username: "",
    email: "",
    password: "",
  });

  const [users, setUsers] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);

  const [messageText, setMessageText] = useState("");
  const [activeTab, setActiveTab] = useState("chats");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [profile, setProfile] = useState({
    username: "",
    bio: "",
    profileImage: "",
  });

  // API helper
  async function apiRequest(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong");
    }

    return data;
  }

  // Load account information after login
  async function loadAccount() {
    try {
      const [profileData, usersData, conversationsData] =
        await Promise.all([
          apiRequest("/users/profile"),
          apiRequest("/users"),
          apiRequest("/conversations"),
        ]);

      setUser(profileData);
      setUsers(usersData);
      setConversations(conversationsData);

      setProfile({
        username: profileData.username || "",
        bio: profileData.bio || "",
        profileImage: profileData.profileImage || "",
      });
    } catch (err) {
      setError(err.message);
      if (
        err.message.includes("token") ||
        err.message.includes("Authentication")
      ) {
        logout();
      }
    }
  }

  useEffect(() => {
    if (token) {
      loadAccount();
    }
  }, [token]);

  // Register or login
  async function handleAuth(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";

      const body = isRegister
        ? authForm
        : {
            email: authForm.email,
            password: authForm.password,
          };

      const response = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed");
      }

      if (isRegister) {
        setIsRegister(false);
        setAuthForm({
          username: "",
          email: authForm.email,
          password: "",
        });
        setError("Registration successful! Please log in.");
      } else {
        localStorage.setItem("token", data.token);
        setToken(data.token);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Logout
  function logout() {
    localStorage.removeItem("token");
    setToken("");
    setUser(null);
    setUsers([]);
    setConversations([]);
    setMessages([]);
    setSelectedConversation(null);
    setActiveTab("chats");
    setError("");
  }

  // Start or open a conversation
  async function startConversation(userId) {
    try {
      setError("");

      const conversation = await apiRequest(
        `/conversations/${userId}`,
        { method: "POST" }
      );

      const updatedConversations = await apiRequest("/conversations");

      setConversations(updatedConversations);
      setSelectedConversation(conversation.id);
      setActiveTab("chats");
    } catch (err) {
      setError(err.message);
    }
  }

  // Load messages when conversation changes
  async function loadMessages() {
    if (!selectedConversation) return;

    try {
      const data = await apiRequest(
        `/conversations/${selectedConversation}/messages`
      );
      setMessages(data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (selectedConversation) {
      loadMessages();
    } else {
      setMessages([]);
    }
  }, [selectedConversation]);

  // Send a message
  async function sendMessage(event) {
    event.preventDefault();

    if (!messageText.trim() || !selectedConversation) return;

    try {
      const message = await apiRequest(
        `/conversations/${selectedConversation}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ content: messageText }),
        }
      );

      setMessages((previous) => [...previous, message]);
      setMessageText("");

      const updatedConversations = await apiRequest("/conversations");
      setConversations(updatedConversations);
    } catch (err) {
      setError(err.message);
    }
  }

  // Update profile
  async function updateProfile(event) {
    event.preventDefault();

    try {
      const data = await apiRequest("/users/profile", {
        method: "PUT",
        body: JSON.stringify(profile),
      });

      setUser(data.user);
      setError("Profile updated successfully!");
    } catch (err) {
      setError(err.message);
    }
  }

  // Get the other participant's details
  function getOtherUser(conversation) {
    if (!conversation?.participants) return null;

    const other = conversation.participants.find(
      (participant) => participant.userId !== user?.id
    );

    return other?.user || null;
  }

  const currentConversation = conversations.find(
    (conversation) => conversation.id === selectedConversation
  );

  // Login and registration screen
  if (!token) {
    return (
      <main className="auth-page">
        <form className="auth-card" onSubmit={handleAuth}>
          <div className="brand">Connect<span>.</span></div>
          <h1>{isRegister ? "Create an account" : "Welcome back"}</h1>
          <p className="muted">
            {isRegister
              ? "Join the conversation."
              : "Log in to continue chatting."}
          </p>

          {isRegister && (
            <input
              placeholder="Username"
              value={authForm.username}
              onChange={(e) =>
                setAuthForm({ ...authForm, username: e.target.value })
              }
              required
            />
          )}

          <input
            type="email"
            placeholder="Email"
            value={authForm.email}
            onChange={(e) =>
              setAuthForm({ ...authForm, email: e.target.value })
            }
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={authForm.password}
            onChange={(e) =>
              setAuthForm({ ...authForm, password: e.target.value })
            }
            required
          />

          {error && <p className="notice">{error}</p>}

          <button className="primary-button" disabled={loading}>
            {loading
              ? "Please wait..."
              : isRegister
                ? "Create account"
                : "Log in"}
          </button>

          <p className="switch-auth">
            {isRegister ? "Already have an account?" : "New here?"}
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
              }}
            >
              {isRegister ? "Log in" : "Create account"}
            </button>
          </p>
        </form>
      </main>
    );
  }

  // Main messaging application
  return (
    <main className="app-layout">
      <aside className="sidebar">
        <div className="brand">Connect<span>.</span></div>

        <div className="sidebar-user">
          <div className="avatar">
            {user?.username?.[0]?.toUpperCase()}
          </div>
          <div>
            <strong>{user?.username}</strong>
            <p className="muted">Online</p>
          </div>
        </div>

        <div className="tabs">
          <button
            className={activeTab === "chats" ? "active" : ""}
            onClick={() => setActiveTab("chats")}
          >
            Chats
          </button>

          <button
            className={activeTab === "users" ? "active" : ""}
            onClick={() => setActiveTab("users")}
          >
            Find people
          </button>

          <button
            className={activeTab === "profile" ? "active" : ""}
            onClick={() => setActiveTab("profile")}
          >
            Profile
          </button>
        </div>

        {activeTab === "chats" && (
          <section className="sidebar-list">
            <h3>Your conversations</h3>

            {conversations.length === 0 && (
              <p className="muted">No conversations yet.</p>
            )}

            {conversations.map((conversation) => {
              const other = getOtherUser(conversation);

              return (
                <button
                  className={`conversation-item ${
                    selectedConversation === conversation.id ? "selected" : ""
                  }`}
                  key={conversation.id}
                  onClick={() =>
                    setSelectedConversation(conversation.id)
                  }
                >
                  <div className="avatar">
                    {other?.username?.[0]?.toUpperCase() || "?"}
                  </div>

                  <div className="conversation-info">
                    <strong>{other?.username || "Conversation"}</strong>
                    <p className="muted">
                      {conversation.messages?.[0]?.content ||
                        "Start chatting"}
                    </p>
                  </div>
                </button>
              );
            })}
          </section>
        )}

        {activeTab === "users" && (
          <section className="sidebar-list">
            <h3>People</h3>

            {users.length === 0 && (
              <p className="muted">No other users registered yet.</p>
            )}

            {users.map((person) => (
              <button
                className="conversation-item"
                key={person.id}
                onClick={() => startConversation(person.id)}
              >
                <div className="avatar">
                  {person.username[0].toUpperCase()}
                </div>
                <div className="conversation-info">
                  <strong>{person.username}</strong>
                  <p className="muted">Start a conversation</p>
                </div>
              </button>
            ))}
          </section>
        )}

        <button className="logout-button" onClick={logout}>
          Log out
        </button>
      </aside>

      <section className="main-panel">
        {error && (
          <div className="app-notice">
            {error}
            <button onClick={() => setError("")}>×</button>
          </div>
        )}

        {activeTab === "profile" ? (
          <div className="profile-panel">
            <h1>Your profile</h1>
            <p className="muted">Update your personal information.</p>

            <form onSubmit={updateProfile} className="profile-form">
              <label>Username</label>
              <input
                value={profile.username}
                onChange={(e) =>
                  setProfile({ ...profile, username: e.target.value })
                }
                required
              />

              <label>Bio</label>
              <textarea
                value={profile.bio}
                onChange={(e) =>
                  setProfile({ ...profile, bio: e.target.value })
                }
                placeholder="Tell people about yourself"
              />

              <label>Profile image URL</label>
              <input
                value={profile.profileImage}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    profileImage: e.target.value,
                  })
                }
                placeholder="https://example.com/image.jpg"
              />

              <button className="primary-button">Save profile</button>
            </form>
          </div>
        ) : activeTab === "users" ? (
          <div className="empty-state">
            <div className="empty-icon">👋</div>
            <h1>Find people</h1>
            <p>Select a person from the sidebar to start a conversation.</p>
          </div>
        ) : selectedConversation && currentConversation ? (
          <>
            <header className="chat-header">
              <div className="avatar">
                {getOtherUser(currentConversation)?.username?.[0]?.toUpperCase() || "?"}
              </div>
              <div>
                <strong>
                  {getOtherUser(currentConversation)?.username || "Chat"}
                </strong>
                <p className="muted">Conversation</p>
              </div>

              <button className="refresh-button" onClick={loadMessages}>
                Refresh
              </button>
            </header>

            <div className="messages-area">
              {messages.length === 0 ? (
                <div className="empty-state">
                  <h2>No messages yet</h2>
                  <p>Send the first message!</p>
                </div>
              ) : (
                messages.map((message) => {
                  const isMine = message.senderId === user?.id;

                  return (
                    <div
                      className={`message-row ${isMine ? "mine" : "theirs"}`}
                      key={message.id}
                    >
                      <div className="message-bubble">
                        {!isMine && (
                          <small>{message.sender.username}</small>
                        )}
                        <p>{message.content}</p>
                        <time>
                          {new Date(message.createdAt).toLocaleTimeString(
                            [],
                            { hour: "2-digit", minute: "2-digit" }
                          )}
                        </time>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form className="message-form" onSubmit={sendMessage}>
              <input
                placeholder="Write a message..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
              />
              <button className="primary-button">Send</button>
            </form>
          </>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">💬</div>
            <h1>Your messages</h1>
            <p>Select a conversation or find someone to chat with.</p>
          </div>
        )}
      </section>
    </main>
  );
}

export default App;