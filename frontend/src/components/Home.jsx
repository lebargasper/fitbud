import { useNavigate } from 'react-router-dom';

export default function Home() {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem("userToken");
        navigate("/login");
    };

    return (
        <div className="auth-box">
            <h2>Domača stran</h2>
            <p>Uspešno si prijavljen v FitBud!</p>
            <button onClick={handleLogout} style={{ backgroundColor: '#dc3545' }}>
                Odjava
            </button>
        </div>
    );
}