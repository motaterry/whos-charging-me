// Escolhe a página pelo endereço depois do "#".
// "#/demo" abre a ferramenta na aba "Testar API". "#/demo/banco" abre na aba "Simular no banco" (o protótipo do app do banco).
// Endereços antigos "#/prototipos..." levam para "#/demo/banco" (Terry, 30/11: os materiais não usam mais o endereço antigo).
// Qualquer outro endereço abre a página inicial para bancos (Landing).
// Usamos "#" para não precisar mudar nada na Vercel.
import { useEffect, useState } from "react";
import App from "./App.jsx";
import Landing from "./landing/Landing.jsx";
import "./prototipos/prototipos.css";

function lerEndereco() {
  const e = window.location.hash.replace(/^#/, "") || "/";
  if (e.startsWith("/prototipos")) {
    window.history.replaceState(null, "", "#/demo/banco");
    return "/demo/banco";
  }
  return e;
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

  if (endereco === "/demo") return <App key="api" />;
  if (endereco === "/demo/banco") return <App key="banco" modoInicial="banco" />;
  return <Landing />;
}
