import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import client from "../api/client.js";
import { authStyles as s } from "./authStyles.js";

export default function Register() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await client.post("/auth/register", { username, email, password });
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed");
    }
  }

  return (
    <div style={s.wrap}>
      <form style={s.card} onSubmit={handleSubmit}>
        <h1 style={s.title}>Join ChatSphere</h1>
        <p style={s.subtitle}>Create your account</p>
        <label style={s.label}>Username</label>
        <input style={s.input} value={username} onChange={(e) => setUsername(e.target.value)} required />
        <label style={s.label}>Email</label>
        <input style={s.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label style={s.label}>Password</label>
        <input
          style={s.input}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p style={s.error}>{error}</p>}
        <button style={s.button} type="submit">
          Create account
        </button>
        <p style={s.footer}>
          Already have an account? <Link to="/login" style={{ color: "var(--accent)" }}>Log in</Link>
        </p>
      </form>
    </div>
  );
}
