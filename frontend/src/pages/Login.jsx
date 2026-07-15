import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import client from "../api/client.js";
import { authStyles as s } from "./authStyles.js";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const { data } = await client.post("/auth/login", { email, password });
      localStorage.setItem("cs_token", data.token);
      localStorage.setItem("cs_user", JSON.stringify(data.user));
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.error || "Login failed");
    }
  }

  return (
    <div style={s.wrap}>
      <form style={s.card} onSubmit={handleSubmit}>
        <h1 style={s.title}>Welcome back</h1>
        <p style={s.subtitle}>Log in to ChatSphere</p>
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
          Log in
        </button>
        <p style={s.footer}>
          New here? <Link to="/register" style={{ color: "var(--accent)" }}>Create an account</Link>
        </p>
      </form>
    </div>
  );
}
