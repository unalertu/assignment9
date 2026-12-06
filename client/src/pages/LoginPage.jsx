import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";

export default function LoginPage() {
  const { token, login, register, restoring, notice } = useAuth();
  const location = useLocation();
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");

  if (restoring) return <p role="status">Checking your session...</p>;
  if (token) return <Navigate to={location.state?.from ?? "/books"} replace />;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage("");

    try {
      if (registering) {
        await register(email, password);
        setRegistering(false);
        setPassword("");
        setMessage("Account created. You can log in now.");
      } else {
        await login(email, password);
      }
    } catch (error) {
      setError(error);
    } finally {
      setBusy(false);
    }
  }

  function switchMode() {
    setRegistering(current => !current);
    setPassword("");
    setError(null);
    setMessage("");
  }

  return (
    <main style={{ maxWidth: "400px", margin: "40px auto", padding: "20px", fontFamily: "sans-serif" }}>
      <h1>Reading List</h1>
      <h2>{registering ? "Create an account" : "Log in"}</h2>
      {notice && <p role="status">{notice}</p>}
      {message && <p role="status">{message}</p>}
      <ErrorMessage error={error} />
      <form onSubmit={submit} noValidate>
        <p>
          <label>
            Email{" "}
            <input type="email" autoComplete="email" value={email}
              onChange={event => setEmail(event.target.value)} required disabled={busy} />
          </label>
        </p>
        <p>
          <label>
            Password{" "}
            <input type="password" autoComplete={registering ? "new-password" : "current-password"}
              value={password} onChange={event => setPassword(event.target.value)} required disabled={busy} />
          </label>
        </p>
        <button type="submit" disabled={busy}>
          {busy ? "Please wait..." : registering ? "Register" : "Log in"}
        </button>
      </form>
      <p>
        <button type="button" disabled={busy} onClick={switchMode}>
          {registering ? "Back to login" : "Create an account"}
        </button>
      </p>
    </main>
  );
}
