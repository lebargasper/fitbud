import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function Register() {
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const navigate = useNavigate();

    const handleRegister = async (e) => {
        e.preventDefault();
        try {
            const response = await fetch("http://localhost:3000/user/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, email, password }),
            });

            const data = await response.json();
            if (response.ok) {
                alert("Registracija uspešna!");
                navigate("/login");
            } else {
                alert(data.message || "Napaka pri registraciji");
            }
        } catch (error) {
            alert("Napaka pri povezavi");
        }
    };

    return (
        <div className="auth-box">
            <h2>Registracija</h2>
            <form onSubmit={handleRegister}>
                <input type="text" placeholder="Uporabniško ime" onChange={(e) => setUsername(e.target.value)} required />
                <input type="email" placeholder="Email" onChange={(e) => setEmail(e.target.value)} required />
                <input type="password" placeholder="Geslo" onChange={(e) => setPassword(e.target.value)} required />
                <button type="submit">Ustvari račun</button>
            </form>
            <p className="link">
                Že imaš račun? <Link to="/login">Prijava</Link>
            </p>
        </div>
    );
}