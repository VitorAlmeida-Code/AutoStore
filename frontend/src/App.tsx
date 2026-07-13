import { Routes, Route, NavLink } from "react-router-dom";
import Catalog from "./pages/Catalog";
import CarDetail from "./pages/CarDetail";
import Admin from "./pages/Admin";
import ChatWidget from "./components/ChatWidget";
import Logo from "./components/Logo";

function Nav() {
  return (
    <nav className="nav">
      <div className="container nav-inner">
        <NavLink to="/" className="brand">
          <Logo size={40} />
          <span>Auto<b>Store</b></span>
        </NavLink>
        <div className="nav-links">
          <NavLink to="/" end>Vitrine</NavLink>
          <NavLink to="/admin">Área da loja</NavLink>
        </div>
      </div>
    </nav>
  );
}

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Routes>
          <Route path="/" element={<Catalog />} />
          <Route path="/carro/:slug" element={<CarDetail />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="container">
          AutoStore · Loja de carros online com assistente de IA. Dados de referência
          (linha 2026, mercado BR). Fotos: Wikimedia Commons (ver créditos no pacote).
        </div>
      </footer>
      <ChatWidget />
    </>
  );
}
