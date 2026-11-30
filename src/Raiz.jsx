// Escolhe a página pelo endereço depois do "#".
// "#/demo" abre a ferramenta (digitar o nome ou simular banco). "#/prototipos..." abre os protótipos.
// Qualquer outro endereço abre a página inicial para bancos (Landing).
// Usamos "#" para não precisar mudar nada na Vercel.
import { useEffect, useState } from "react";
import App from "./App.jsx";
import Landing from "./landing/Landing.jsx";
import Inicio from "./prototipos/Inicio.jsx";
import Cenario1 from "./prototipos/Cenario1.jsx";
import Cenario2 from "./prototipos/Cenario2.jsx";
import "./prototipos/prototipos.css";

function lerEndereco() {
  return window.location.hash.replace(/^#/, "") || "/";
}

export default function Raiz() {
  const [endereco, setEndereco] = useState(lerEndereco);
  useEffect(() => {
    const mudou = () => {
      const novo = lerEndereco();
      // Links internos da página (ex. "#como-funciona") não trocam de página.
      if (!novo.startsWith("/")) return;
      setEndereco(novo); window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", mudou);
    return () => window.removeEventListener("hashchange", mudou);
  }, []);

  if (endereco === "/prototipos/cenario-1") return <Cenario1 />;
  if (endereco === "/prototipos/cenario-2") return <Cenario2 />;
  if (endereco.startsWith("/prototipos")) return <Inicio />;
  if (endereco === "/demo") return <App key="api" />;
  if (endereco === "/demo/banco") return <App key="banco" modoInicial="banco" />;
  return <Landing />;
}
