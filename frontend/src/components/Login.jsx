import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            const response = await fetch("http://localhost:3000/user/loginWeb", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();
            if (response.ok) {
                localStorage.setItem("userToken", data.token);
                navigate("/home");
            } else {
                alert(data.message || "Napaka pri prijavi");
            }
        } catch (error) {
            alert("Napaka pri povezavi z backendom na portu 3000");
        }
    };

    return (
        <div className="auth-box">
            <h2>Prijava</h2>
            <form onSubmit={handleLogin}>
                <input 
                    type="text" 
                    placeholder="Uporabniško ime" 
                    onChange={(e) => setUsername(e.target.value)} 
                    required 
                />
                <input 
                    type="password" 
                    placeholder="Geslo" 
                    onChange={(e) => setPassword(e.target.value)} 
                    required 
                />
                <button type="submit">Prijava</button>
            </form>
            <p className="link">
                Nimaš računa? <Link to="/register">Registracija</Link>
            </p>
        </div>
    );
}